// Request handling of publish-kepler-gl-share.
//
// The saved project can be tens of megabytes, more than an Edge Function can
// parse within its memory and CPU limits. So the handler never reads the
// project JSON: it passes the project API's response body to Storage as a
// stream, and takes the owner and the name from the project's row instead.
//
// The handler takes its collaborators as arguments so the tests can drive it
// without a network. index.ts wires in the real ones.

import {
  errorResponse,
  HttpError,
  jsonResponse,
  noContentResponse,
  serializeUnknownError,
} from "../_shared/http.ts";
import {
  buildShareUrl,
  decodeJwtSubject,
  getProjectApiErrorCode,
  getProjectApiPublicMessage,
  getProjectApiPublicStatus,
  isProjectOwner,
  readDatavizAccessToken,
  resolveShareTitle,
} from "./publish-utils.ts";

const PROJECT_TABLE = "projects";
const SHARE_TABLE = "kepler_gl_shares";
const SHARE_BUCKET = "kepler-gl-shares";
const SNAPSHOT_TTL_SECONDS = 60 * 60;
const SNAPSHOT_CONTENT_TYPE = "application/json; charset=utf-8";

export interface PublishDeps {
  fetch: typeof fetch;
  // The Supabase client, created with the secret key.
  // deno-lint-ignore no-explicit-any
  supabase: any;
  datavizApiUrl: string;
  shareOrigin: string;
  corsHeaders: Record<string, string>;
}

// Opens the saved project JSON. The project API checks the token and the
// subscription; the body is returned unread.
async function openSavedProject(
  deps: PublishDeps,
  projectId: string,
  accessToken: string,
) {
  const response = await deps.fetch(
    `${deps.datavizApiUrl}/api/projects/${encodeURIComponent(projectId)}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  if (!response.ok) {
    const errorPayload = await response.json().catch(async () => ({
      error: await response.text().catch(() => ""),
    }));
    const message = errorPayload?.error || errorPayload?.detail ||
      `Project API error: ${response.status}`;
    throw new HttpError(
      getProjectApiPublicStatus(response.status),
      getProjectApiErrorCode(response.status),
      getProjectApiPublicMessage(response.status),
      {
        cause: {
          status: response.status,
          message,
        },
      },
    );
  }

  if (!response.body) {
    throw new HttpError(
      502,
      "invalid_project_payload",
      "Project API returned an invalid payload",
    );
  }

  return response.body;
}

// Call it after the project API has accepted the token: the token's subject
// is only trustworthy from then on.
async function loadOwnedProjectRow(
  deps: PublishDeps,
  projectId: string,
  userId: string | null,
) {
  const { data: projectRow, error } = await deps.supabase
    .from(PROJECT_TABLE)
    .select("id, user_id, name")
    .eq("id", projectId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!isProjectOwner(projectRow, userId)) {
    throw new HttpError(
      403,
      "forbidden",
      "Only the project owner can publish a share",
    );
  }

  return projectRow as { id: string; user_id: string; name?: unknown };
}

async function ensureShareRegistry(
  deps: PublishDeps,
  projectId: string,
  title: string,
  createdBy: string | null,
) {
  const { data: existingShare, error: lookupError } = await deps.supabase
    .from(SHARE_TABLE)
    .select("id, snapshot_storage_path, source_project_id")
    .eq("source_project_id", projectId)
    .maybeSingle();

  if (lookupError) {
    throw lookupError;
  }

  if (existingShare?.id && existingShare?.snapshot_storage_path) {
    return existingShare;
  }

  const shareId = crypto.randomUUID();
  const snapshotStoragePath = `${shareId}/project.json`;
  const payload: Record<string, unknown> = {
    id: shareId,
    title,
    source_project_id: projectId,
    snapshot_storage_path: snapshotStoragePath,
    updated_at: new Date().toISOString(),
  };
  if (createdBy) {
    payload.created_by = createdBy;
  }

  const { data, error } = await deps.supabase
    .from(SHARE_TABLE)
    .insert(payload)
    .select("id, snapshot_storage_path, source_project_id")
    .single();

  if (error) {
    throw error;
  }

  return data;
}

async function uploadSnapshot(
  deps: PublishDeps,
  snapshotStoragePath: string,
  projectJson: ReadableStream<Uint8Array>,
) {
  const { error } = await deps.supabase.storage
    .from(SHARE_BUCKET)
    .upload(snapshotStoragePath, projectJson, {
      contentType: SNAPSHOT_CONTENT_TYPE,
      upsert: true,
      // fetch needs this to send a stream as the request body.
      duplex: "half",
    });

  if (error) {
    throw error;
  }
}

async function updateShareMetadata(
  deps: PublishDeps,
  shareId: string,
  title: string,
) {
  const { data, error } = await deps.supabase
    .from(SHARE_TABLE)
    .update({
      title,
      updated_at: new Date().toISOString(),
    })
    .eq("id", shareId)
    .select("id, title, source_project_id, snapshot_storage_path")
    .single();

  if (error) {
    throw error;
  }

  return data;
}

async function createSnapshotUrl(
  deps: PublishDeps,
  snapshotStoragePath: string,
) {
  const { data, error } = await deps.supabase.storage
    .from(SHARE_BUCKET)
    .createSignedUrl(snapshotStoragePath, SNAPSHOT_TTL_SECONDS);

  if (error) {
    throw error;
  }

  if (!data?.signedUrl) {
    throw new HttpError(
      500,
      "snapshot_url_unavailable",
      "Snapshot URL is unavailable",
    );
  }

  return data.signedUrl;
}

export function createPublishHandler(deps: PublishDeps) {
  const { corsHeaders } = deps;

  return async (req: Request): Promise<Response> => {
    if (req.method === "OPTIONS") {
      return noContentResponse(corsHeaders);
    }

    if (req.method !== "POST") {
      return errorResponse(
        new HttpError(405, "method_not_allowed", "Method not allowed"),
        corsHeaders,
      );
    }

    const accessToken = readDatavizAccessToken(req);
    if (!accessToken) {
      return errorResponse(
        new HttpError(401, "login_required", "Login required"),
        corsHeaders,
      );
    }

    const body = await req.json().catch(() => null) as
      | Record<string, unknown>
      | null;
    if (!body || typeof body !== "object") {
      return errorResponse(
        new HttpError(400, "invalid_json", "Request body must be valid JSON"),
        corsHeaders,
      );
    }

    const projectId = String(body?.projectId || "").trim();
    const fallbackTitle = String(body?.fallbackTitle || "").trim();
    if (!projectId) {
      return errorResponse(
        new HttpError(400, "project_id_required", "projectId is required"),
        corsHeaders,
      );
    }

    let projectJson: ReadableStream<Uint8Array> | null = null;
    try {
      projectJson = await openSavedProject(deps, projectId, accessToken);
      const userId = decodeJwtSubject(accessToken);
      const projectRow = await loadOwnedProjectRow(deps, projectId, userId);
      const title = resolveShareTitle(fallbackTitle, projectRow.name);
      const shareRegistry = await ensureShareRegistry(
        deps,
        projectId,
        title,
        userId,
      );

      await uploadSnapshot(
        deps,
        shareRegistry.snapshot_storage_path,
        projectJson,
      );
      const shareRow = await updateShareMetadata(
        deps,
        shareRegistry.id,
        title,
      );
      const snapshotUrl = await createSnapshotUrl(
        deps,
        shareRow.snapshot_storage_path,
      );

      return jsonResponse(
        {
          shareId: shareRow.id,
          title: shareRow.title,
          sourceProjectId: shareRow.source_project_id,
          shareUrl: buildShareUrl(deps.shareOrigin, shareRow.id),
          snapshotUrl,
        },
        200,
        corsHeaders,
      );
    } catch (error) {
      // Release the project API connection when the body was left unread.
      if (projectJson && !projectJson.locked) {
        await projectJson.cancel().catch(() => {});
      }
      const serializedError = serializeUnknownError(error);
      console.error("[publish-kepler-gl-share] failed", {
        projectId,
        serializedError,
      });
      return errorResponse(error, corsHeaders);
    }
  };
}
