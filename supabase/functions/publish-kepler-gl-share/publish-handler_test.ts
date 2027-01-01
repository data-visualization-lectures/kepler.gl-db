import { createCorsHeaders } from "../_shared/http.ts";
import { createPublishHandler } from "./publish-handler.ts";

const PROJECT_ID = "51728edf-3cfe-4781-9d4e-651bf6e792ca";
const OWNER_ID = "user-123";

function assertEquals(actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`Expected ${String(expected)}, got ${String(actual)}`);
  }
}

function createToken(sub: string) {
  const payload = btoa(JSON.stringify({ sub }))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `header.${payload}.signature`;
}

function publishRequest(token: string, body: unknown = {
  projectId: PROJECT_ID,
  fallbackTitle: "",
}) {
  return new Request("https://example.test/publish-kepler-gl-share", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-dataviz-authorization": `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
}

// A stand-in for the Supabase client: the `projects` row, the share rows and
// the uploaded snapshots are kept in memory.
function createFakeSupabase(
  options: {
    projectRow?: Record<string, unknown> | null;
    shareRow?: Record<string, unknown> | null;
  },
) {
  const state = {
    shareRow: options.shareRow ?? null as Record<string, unknown> | null,
    uploads: [] as {
      path: string;
      body: unknown;
      text: string;
      options: Record<string, unknown>;
    }[],
  };

  function query(table: string) {
    let pending: Record<string, unknown> | null = null;
    const builder = {
      select: () => builder,
      eq: () => builder,
      insert(row: Record<string, unknown>) {
        state.shareRow = { ...row };
        pending = state.shareRow;
        return builder;
      },
      update(row: Record<string, unknown>) {
        state.shareRow = { ...state.shareRow, ...row };
        pending = state.shareRow;
        return builder;
      },
      maybeSingle: () =>
        Promise.resolve({
          data: table === "projects"
            ? options.projectRow ?? null
            : state.shareRow,
          error: null,
        }),
      single: () => Promise.resolve({ data: pending, error: null }),
    };
    return builder;
  }

  return {
    state,
    client: {
      from: query,
      storage: {
        from: () => ({
          async upload(
            path: string,
            body: ReadableStream<Uint8Array>,
            uploadOptions: Record<string, unknown>,
          ) {
            const text = await new Response(body).text();
            state.uploads.push({ path, body, text, options: uploadOptions });
            return { error: null };
          },
          createSignedUrl: (path: string) =>
            Promise.resolve({
              data: { signedUrl: `https://storage.test/${path}?token=t` },
              error: null,
            }),
        }),
      },
    },
  };
}

function createHandler(
  supabase: ReturnType<typeof createFakeSupabase>,
  apiResponse: () => Response,
  requestedUrls: string[] = [],
) {
  return createPublishHandler({
    fetch: ((input: string | URL | Request) => {
      requestedUrls.push(String(input));
      return Promise.resolve(apiResponse());
    }) as typeof fetch,
    supabase: supabase.client,
    datavizApiUrl: "https://api.test",
    shareOrigin: "https://kepler.test",
    corsHeaders: createCorsHeaders(["POST", "OPTIONS"]),
  });
}

Deno.test("publish passes the saved project to Storage as an unread stream", async () => {
  const projectJson = JSON.stringify({
    datasets: [{ data: "x".repeat(1000) }],
  });
  const apiResponse = new Response(projectJson, { status: 200 });
  const supabase = createFakeSupabase({
    projectRow: { id: PROJECT_ID, user_id: OWNER_ID, name: "Project name" },
  });
  const requestedUrls: string[] = [];
  const handler = createHandler(supabase, () => apiResponse, requestedUrls);

  const response = await handler(publishRequest(createToken(OWNER_ID)));
  const payload = await response.json();

  assertEquals(response.status, 200);
  assertEquals(requestedUrls[0], `https://api.test/api/projects/${PROJECT_ID}`);
  assertEquals(supabase.state.uploads.length, 1);
  assertEquals(supabase.state.uploads[0].body, apiResponse.body);
  assertEquals(supabase.state.uploads[0].text, projectJson);
  assertEquals(supabase.state.uploads[0].options.upsert, true);
  assertEquals(supabase.state.uploads[0].options.duplex, "half");
  assertEquals(
    supabase.state.uploads[0].path,
    `${payload.shareId}/project.json`,
  );
  assertEquals(payload.title, "Project name");
  assertEquals(payload.sourceProjectId, PROJECT_ID);
  assertEquals(
    payload.shareUrl,
    `https://kepler.test/shares/${payload.shareId}`,
  );
  assertEquals(
    payload.snapshotUrl,
    `https://storage.test/${payload.shareId}/project.json?token=t`,
  );
});

Deno.test("publish keeps the share id of a project that is already shared", async () => {
  const supabase = createFakeSupabase({
    projectRow: { id: PROJECT_ID, user_id: OWNER_ID, name: "Project name" },
    shareRow: {
      id: "share-1",
      title: "Old title",
      source_project_id: PROJECT_ID,
      snapshot_storage_path: "share-1/project.json",
    },
  });
  const handler = createHandler(supabase, () => new Response("{}"));

  const response = await handler(
    publishRequest(createToken(OWNER_ID), {
      projectId: PROJECT_ID,
      fallbackTitle: "Map title",
    }),
  );
  const payload = await response.json();

  assertEquals(response.status, 200);
  assertEquals(payload.shareId, "share-1");
  assertEquals(payload.title, "Map title");
  assertEquals(supabase.state.uploads[0].path, "share-1/project.json");
});

Deno.test("publish refuses a project the requester does not own", async () => {
  let cancelled = false;
  const apiBody = new ReadableStream<Uint8Array>({
    cancel() {
      cancelled = true;
    },
  });
  const supabase = createFakeSupabase({
    projectRow: { id: PROJECT_ID, user_id: "public-user", name: "Public" },
  });
  const handler = createHandler(supabase, () => new Response(apiBody));

  const response = await handler(publishRequest(createToken(OWNER_ID)));
  const payload = await response.json();

  assertEquals(response.status, 403);
  assertEquals(payload.error.code, "forbidden");
  assertEquals(supabase.state.uploads.length, 0);
  assertEquals(supabase.state.shareRow, null);
  // The unread body is cancelled, which releases the project API connection.
  assertEquals(cancelled, true);
});

Deno.test("publish reports project API failures without touching Storage", async () => {
  const supabase = createFakeSupabase({
    projectRow: { id: PROJECT_ID, user_id: OWNER_ID },
  });
  const handler = createHandler(
    supabase,
    () =>
      new Response(JSON.stringify({ error: "subscription_required" }), {
        status: 403,
      }),
  );

  const response = await handler(publishRequest(createToken(OWNER_ID)));
  const payload = await response.json();

  assertEquals(response.status, 403);
  assertEquals(payload.error.code, "project_access_denied");
  assertEquals(supabase.state.uploads.length, 0);
});

Deno.test("publish requires a token and a project id", async () => {
  const supabase = createFakeSupabase({});
  const handler = createHandler(supabase, () => new Response("{}"));

  const noToken = await handler(
    new Request("https://example.test", { method: "POST", body: "{}" }),
  );
  assertEquals(noToken.status, 401);

  const noProject = await handler(
    publishRequest(createToken(OWNER_ID), { projectId: " " }),
  );
  assertEquals(noProject.status, 400);
  assertEquals((await noProject.json()).error.code, "project_id_required");
});
