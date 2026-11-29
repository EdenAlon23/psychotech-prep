import { createHmac, timingSafeEqual } from "node:crypto";

import { planFromProductName } from "./entitlements.js";

export function verifyLemonSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string,
): boolean {
  if (!signatureHeader) return false;
  const digest = createHmac("sha256", secret).update(rawBody).digest("hex");
  try {
    const a = Buffer.from(digest, "utf8");
    const b = Buffer.from(signatureHeader.trim(), "utf8");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export interface ParsedLemonGrant {
  externalEventId: string;
  eventName: string;
  email: string | null;
  licenseKey: string | null;
  validUntil: string;
  plan: "plus" | "pro" | "org" | "energy";
  examId: string | undefined;
  energy?: number;
  seats?: number;
  productName?: string;
  variantName?: string;
}

const PASS_DAYS = Number(process.env.PASS_DAYS ?? 90);

export function parseLemonWebhook(rawBody: string): ParsedLemonGrant | null {
  const body = JSON.parse(rawBody) as {
    meta?: {
      event_name?: string;
      custom_data?: { user_id?: string };
    };
    data?: {
      id?: string;
      type?: string;
      attributes?: {
        user_email?: string;
        email?: string;
        status?: string;
        created_at?: string;
        expires_at?: string | null;
        renews_at?: string | null;
        key?: string;
        product_name?: string;
        variant_name?: string;
      };
    };
  };

  const eventName = body.meta?.event_name ?? "unknown";
  const externalEventId = body.data?.id;
  if (!externalEventId) return null;

  const attrs = body.data?.attributes ?? {};
  const email = (attrs.user_email ?? attrs.email ?? null)?.toLowerCase() ?? null;
  const created = Date.parse(attrs.created_at ?? "") || Date.now();
  const productName = attrs.product_name;
  const variantName = attrs.variant_name;
  const lifetime = /\blifetime\b|\bpermanent\b|לכל החיים|קבוע/.test(
    `${productName ?? ""} ${variantName ?? ""}`.toLowerCase(),
  );
  const validUntil =
    attrs.expires_at ??
    attrs.renews_at ??
    (lifetime
      ? new Date(created + 100 * 365 * 86_400_000).toISOString()
      : new Date(created + PASS_DAYS * 86_400_000).toISOString());

  const parsed = planFromProductName(productName, variantName);

  return {
    externalEventId,
    eventName,
    email,
    licenseKey: attrs.key ?? null,
    validUntil,
    plan: parsed.plan,
    examId: parsed.examId,
    energy: parsed.energy,
    seats: parsed.seats,
    productName,
    variantName,
  };
}
