import {
  buildShareUrl,
  decodeJwtSubject,
  getProjectApiErrorCode,
  getProjectApiPublicMessage,
  getProjectApiPublicStatus,
  isProjectOwner,
  normalizeShareOrigin,
  readDatavizAccessToken,
  resolveShareTitle,
} from "./publish-utils.ts";

function createJwtPayload(payload: Record<string, unknown>) {
  const encodedPayload = btoa(JSON.stringify(payload))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `header.${encodedPayload}.signature`;
}

Deno.test("readDatavizAccessToken accepts bearer tokens case-insensitively", () => {
  const req = new Request("https://example.test", {
    headers: {
      "x-dataviz-authorization": "bEaReR  token-value  ",
    },
  });

  assertEquals(readDatavizAccessToken(req), "token-value");
});

Deno.test("readDatavizAccessToken rejects missing or malformed authorization", () => {
  assertEquals(
    readDatavizAccessToken(new Request("https://example.test")),
    null,
  );
  assertEquals(
    readDatavizAccessToken(
      new Request("https://example.test", {
        headers: {
          "x-dataviz-authorization": "Basic token-value",
        },
      }),
    ),
    null,
  );
});

function assertEquals(actual: unknown, expected: unknown) {
  if (actual !== expected) {
    throw new Error(`Expected ${String(expected)}, got ${String(actual)}`);
  }
}

Deno.test("decodeJwtSubject extracts sub from url-safe base64 payload", () => {
  const token = createJwtPayload({ sub: "user-123", role: "member" });

  assertEquals(decodeJwtSubject(token), "user-123");
});

Deno.test("decodeJwtSubject returns null for invalid tokens", () => {
  assertEquals(decodeJwtSubject(null), null);
  assertEquals(decodeJwtSubject("not-a-jwt"), null);
  assertEquals(decodeJwtSubject(createJwtPayload({ sub: 123 })), null);
});

Deno.test("isProjectOwner accepts only the owner of the project row", () => {
  const row = { id: "project-1", user_id: "user-123" };

  assertEquals(isProjectOwner(row, "user-123"), true);
  assertEquals(isProjectOwner(row, "other-user"), false);
  assertEquals(isProjectOwner(row, null), false);
  assertEquals(isProjectOwner({ id: "project-1" }, "user-123"), false);
  assertEquals(isProjectOwner(null, "user-123"), false);
});

Deno.test("resolveShareTitle prefers the sent title, the project name, then default", () => {
  assertEquals(resolveShareTitle(" Map title ", "Project name"), "Map title");
  assertEquals(resolveShareTitle("   ", " Project name "), "Project name");
  assertEquals(resolveShareTitle("", null), "kepler.gl");
});

Deno.test("normalizeShareOrigin applies default and removes trailing slashes", () => {
  assertEquals(
    normalizeShareOrigin("https://example.test///"),
    "https://example.test",
  );
  assertEquals(normalizeShareOrigin(null), "https://kepler-gl.dataviz.jp");
});

Deno.test("buildShareUrl encodes share ids", () => {
  assertEquals(
    buildShareUrl("https://example.test", "id/with space"),
    "https://example.test/shares/id%2Fwith%20space",
  );
});

Deno.test("Project API errors keep public status and message policy stable", () => {
  assertEquals(getProjectApiPublicStatus(401), 401);
  assertEquals(getProjectApiErrorCode(401), "project_access_denied");
  assertEquals(getProjectApiPublicMessage(401), "Project access denied");

  assertEquals(getProjectApiPublicStatus(403), 403);
  assertEquals(getProjectApiErrorCode(403), "project_access_denied");
  assertEquals(getProjectApiPublicMessage(403), "Project access denied");

  assertEquals(getProjectApiPublicStatus(404), 404);
  assertEquals(getProjectApiErrorCode(404), "project_not_found");
  assertEquals(getProjectApiPublicMessage(404), "Project not found");

  assertEquals(getProjectApiPublicStatus(500), 502);
  assertEquals(getProjectApiErrorCode(500), "project_api_error");
  assertEquals(getProjectApiPublicMessage(500), "Project API request failed");
});
