// Supabase Edge Function: publish saved kepler.gl project into a reusable share snapshot
//
// Deploy:
//   supabase functions deploy publish-kepler-gl-share --no-verify-jwt

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { createCorsHeaders } from "../_shared/http.ts";
import { createPublishHandler } from "./publish-handler.ts";
import { normalizeShareOrigin } from "./publish-utils.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
// SUPABASE_SECRET_KEYS is a JSON object keyed by key name. The legacy
// service_role key stops working once legacy API keys are disabled.
function secretKey(): string {
  const keys = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}");
  return keys.default ?? Object.values(keys)[0] ??
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
}

const supabase = createClient(SUPABASE_URL, secretKey(), {
  auth: { persistSession: false },
});

Deno.serve(createPublishHandler({
  fetch,
  supabase,
  datavizApiUrl: Deno.env.get("DATAVIZ_API_URL") || "https://api.dataviz.jp",
  shareOrigin: normalizeShareOrigin(Deno.env.get("KEPLER_SHARE_ORIGIN")),
  corsHeaders: createCorsHeaders(["POST", "OPTIONS"]),
}));
