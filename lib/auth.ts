import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "leadforge_session";
export const SESSION_DURATION = 7 * 24 * 60 * 60;

function getSecret(): string {
  const secret = process.env.SITE_SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error("SITE_SESSION_SECRET must contain at least 32 characters.");
  }

  return secret;
}

export function verifyPassword(candidate: string): boolean {
  const configuredPassword = process.env.SITE_PASSWORD;

  if (!configuredPassword || !candidate) return false;

  const candidateBuffer = Buffer.from(candidate);
  const passwordBuffer = Buffer.from(configuredPassword);

  if (candidateBuffer.length !== passwordBuffer.length) return false;

  return timingSafeEqual(candidateBuffer, passwordBuffer);
}

function sign(value: string): string {
  return createHmac("sha256", getSecret())
    .update(value)
    .digest("hex");
}

export function createSessionToken(): string {
  const issuedAt = Date.now().toString();
  return `${issuedAt}.${sign(issuedAt)}`;
}

export function verifySessionToken(token?: string): boolean {
  if (!token) return false;

  try {
    const [issuedAt, signature, extra] = token.split(".");

    if (!issuedAt || !signature || extra !== undefined) return false;
    if (!/^\d+$/.test(issuedAt)) return false;
    if (!/^[a-f0-9]{64}$/i.test(signature)) return false;

    const timestamp = Number(issuedAt);
    const now = Date.now();

    if (!Number.isSafeInteger(timestamp)) return false;
    if (timestamp > now || now - timestamp > SESSION_DURATION * 1000) {
      return false;
    }

    const expected = Buffer.from(sign(issuedAt), "hex");
    const received = Buffer.from(signature, "hex");

    return (
      expected.length === received.length &&
      timingSafeEqual(expected, received)
    );
  } catch {
    return false;
  }
}
