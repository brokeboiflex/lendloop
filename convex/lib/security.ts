const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function signHmacSha256(
  secret: string,
  timestamp: string,
  rawBody: string
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const message = `${timestamp}.${rawBody}`;
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return toHex(sig);
}

export async function verifySignedRequest(params: {
  secret: string | undefined;
  timestamp: string | null;
  signature: string | null;
  rawBody: string;
  nowMs?: number;
  maxSkewSeconds?: number;
}): Promise<{ ok: true } | { ok: false; reason: string }> {
  const {
    secret,
    timestamp,
    signature,
    rawBody,
    nowMs = Date.now(),
    maxSkewSeconds = 300,
  } = params;

  if (!secret) {
    return { ok: false, reason: "Webhook secret is not configured." };
  }
  if (!timestamp || !signature) {
    return { ok: false, reason: "Missing signature headers." };
  }

  const parsedTs = Number(timestamp);
  if (!Number.isFinite(parsedTs)) {
    return { ok: false, reason: "Invalid timestamp header." };
  }

  const skewSeconds = Math.abs(Math.floor(nowMs / 1000) - parsedTs);
  if (skewSeconds > maxSkewSeconds) {
    return { ok: false, reason: "Timestamp outside replay window." };
  }

  const normalizedSig = signature.startsWith("sha256=")
    ? signature.slice("sha256=".length)
    : signature;

  const expected = await signHmacSha256(secret, timestamp, rawBody);
  if (!constantTimeEqual(expected, normalizedSig)) {
    return { ok: false, reason: "Signature mismatch." };
  }

  return { ok: true };
}
