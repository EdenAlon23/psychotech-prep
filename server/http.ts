import type { VercelRequest, VercelResponse } from "@vercel/node";

import {
  SESSION_COOKIE,
  parseCookie,
  verifySession,
  type SessionClaims,
} from "./auth.js";
import { isDatabaseConfigured } from "./db.js";

export function readJson<T>(req: VercelRequest): T {
  return req.body as T;
}

export function sendJson(
  res: VercelResponse,
  status: number,
  body: unknown,
  extraHeaders?: Record<string, string>,
) {
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      res.setHeader(k, v);
    }
  }
  res.status(status).json(body);
}

export function methodNotAllowed(res: VercelResponse, allow: string[]) {
  res.setHeader("Allow", allow.join(", "));
  sendJson(res, 405, { error: "Method not allowed" });
}

export async function requireSession(
  req: VercelRequest,
): Promise<SessionClaims | null> {
  const token = parseCookie(req.headers.cookie, SESSION_COOKIE);
  if (!token) return null;
  return verifySession(token);
}

export function requireDb(res: VercelResponse): boolean {
  if (!isDatabaseConfigured()) {
    sendJson(res, 503, { error: "Database not configured" });
    return false;
  }
  return true;
}

/** Collect raw body for webhook signature verification. */
export async function readRawBody(req: VercelRequest): Promise<string> {
  if (typeof req.body === "string") return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");
  if (req.body && typeof req.body === "object") {
    return JSON.stringify(req.body);
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}
