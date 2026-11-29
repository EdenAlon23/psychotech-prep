import type { VercelRequest, VercelResponse } from "@vercel/node";

import { clearSessionCookieHeader } from "../../server/auth.js";
import { methodNotAllowed, sendJson } from "../../server/http.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    methodNotAllowed(res, ["POST"]);
    return;
  }
  sendJson(res, 200, { ok: true }, { "Set-Cookie": clearSessionCookieHeader() });
}
