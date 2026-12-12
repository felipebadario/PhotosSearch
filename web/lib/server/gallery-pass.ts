import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/**
 * Galeria completa do evento, para o contratante (ex.: noivos). Fica desligada por
 * padrão; o fotógrafo liga com uma senha. Quem acerta a senha recebe um cookie
 * assinado que vale para aquele acervo e para aquela senha: trocar ou desligar
 * a senha derruba todos os cookies antigos.
 */
export const GALLERY_PASS_TTL_SECONDS = 30 * 24 * 60 * 60;
export const MIN_GALLERY_PASSWORD = 6;

function secret() {
  const s = process.env.BETTER_AUTH_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("BETTER_AUTH_SECRET não configurada.");
  return s || "nossafoto-dev-gallery-pass";
}

export function hashGalleryPassword(password: string) {
  const salt = randomBytes(16).toString("base64url");
  const hash = scryptSync(password, salt, 32).toString("base64url");
  return `scrypt$${salt}$${hash}`;
}

export function checkGalleryPassword(stored: string | null, password: string) {
  if (!stored || !password) return false;
  const [kind, salt, hash] = stored.split("$");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const given = scryptSync(password, salt, 32);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** O sal muda a cada senha nova: entra na assinatura para invalidar passes antigos. */
function saltOf(stored: string) {
  return stored.split("$")[1] ?? "";
}

function sign(collectionId: string, stored: string, exp: number) {
  return createHmac("sha256", secret()).update(`galeria:${collectionId}:${saltOf(stored)}:${exp}`).digest("base64url");
}

export function galleryCookieName(collectionId: string) {
  return `nf_galeria_${collectionId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}

export function createGalleryPass(collectionId: string, stored: string, now = Date.now()) {
  const exp = Math.floor(now / 1000) + GALLERY_PASS_TTL_SECONDS;
  return `${exp}.${sign(collectionId, stored, exp)}`;
}

export function verifyGalleryPass(pass: string | null | undefined, collectionId: string, stored: string | null, now = Date.now()) {
  if (!pass || !stored) return false;
  const [expRaw, sig] = pass.split(".");
  const exp = Number(expRaw);
  if (!Number.isInteger(exp) || !sig || exp < now / 1000) return false;
  const expected = Buffer.from(sign(collectionId, stored, exp));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
