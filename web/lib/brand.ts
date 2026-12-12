/**
 * Marca do fotógrafo e personalização da página do evento: cores permitidas e
 * normalização dos contatos. Funções puras, usadas no servidor e nos testes.
 */

/** Cores de destaque da página. Paleta curta, para manter a identidade da Fase 1. */
export const ACCENTS = {
  indigo: { label: "Índigo", color: "#4f46e5", soft: "#eeedfd", ink: "#3730a3" },
  grafite: { label: "Grafite", color: "#16171a", soft: "#f1f1ee", ink: "#16171a" },
  verde: { label: "Verde", color: "#17834f", soft: "#e6f4ec", ink: "#11603a" },
  terracota: { label: "Terracota", color: "#b4532a", soft: "#f8ebe4", ink: "#8a3c1c" },
  rosa: { label: "Rosa", color: "#be185d", soft: "#fbe8f0", ink: "#901246" },
  azul: { label: "Azul", color: "#1d4ed8", soft: "#e8eefc", ink: "#1e3a8a" },
} as const;

export type AccentKey = keyof typeof ACCENTS;

export function accentOf(key: string | null | undefined) {
  return ACCENTS[(key && key in ACCENTS ? key : "indigo") as AccentKey];
}

export function isAccent(key: string): key is AccentKey {
  return key in ACCENTS;
}

const clean = (v: string | null | undefined) => (v ?? "").trim();

/** "@estudio", "instagram.com/estudio/" ou "estudio" → "estudio". Vazio → null. Inválido → undefined. */
export function normalizeInstagram(raw: string | null | undefined): string | null | undefined {
  let v = clean(raw);
  if (!v) return null;
  v = v.replace(/^https?:\/\//i, "").replace(/^(www\.)?instagram\.com\//i, "").replace(/^@/, "").split(/[/?#]/)[0];
  return /^[a-zA-Z0-9._]{1,30}$/.test(v) ? v.toLowerCase() : undefined;
}

/** Número com DDD vira só dígitos com DDI. Sem DDI, assume Brasil (55). */
export function normalizeWhatsapp(raw: string | null | undefined): string | null | undefined {
  const v = clean(raw);
  if (!v) return null;
  let digits = v.replace(/\D/g, "");
  if (!v.startsWith("+") && (digits.length === 10 || digits.length === 11)) digits = `55${digits}`;
  return digits.length >= 12 && digits.length <= 15 ? digits : undefined;
}

/** Site do fotógrafo: aceita sem "https://". Só http(s). */
export function normalizeWebsite(raw: string | null | undefined): string | null | undefined {
  const v = clean(raw);
  if (!v) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname.includes(".")) return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

export function normalizeEmail(raw: string | null | undefined): string | null | undefined {
  const v = clean(raw).toLowerCase();
  if (!v) return null;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 200 ? v : undefined;
}

/** Texto curto opcional, com limite de tamanho. */
export function shortText(raw: string | null | undefined, max: number): string | null {
  const v = clean(raw).replace(/\s+\n/g, "\n");
  return v ? v.slice(0, max) : null;
}

export function whatsappLink(digits: string, text?: string) {
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function websiteLabel(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
