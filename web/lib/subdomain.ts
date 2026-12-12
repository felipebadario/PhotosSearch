/**
 * Subdomínio por assinante: estudio.nossafoto.app serve as páginas públicas da
 * organização de identificador "estudio" (estudio.nossafoto.app/casamento →
 * /estudio/casamento). Funções puras, usadas pelo proxy, pelas páginas e nos testes.
 */

/** Identificadores que não podem virar subdomínio nem endereço de organização. */
export const RESERVED_SLUGS = new Set([
  "www", "app", "api", "admin", "manager", "equipe", "painel", "acervos", "assinatura", "assinar", "configuracoes",
  "integracoes", "entrar", "criar-conta", "criar-organizacao", "convite", "instagram", "static", "assets", "cdn",
  "mail", "email", "smtp", "ftp", "blog", "ajuda", "suporte", "status", "docs", "dev", "staging", "preview", "teste",
  "nossafoto", "vercel", "_next", "_acme-challenge",
]);

export function isReservedSlug(slug: string) {
  return RESERVED_SLUGS.has(slug.toLowerCase());
}

/** Domínio raiz dos subdomínios. Em produção, nossafoto.app; em teste local, localhost. */
export function rootDomain() {
  return (process.env.NOSSAFOTO_DOMINIO || "nossafoto.app").toLowerCase();
}

/** Liga os links e QR Codes no formato de subdomínio. Só depois do DNS curinga pronto. */
export function subdomainsEnabled() {
  return process.env.NOSSAFOTO_SUBDOMINIOS === "1";
}

const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/** "estudio.nossafoto.app" → "estudio". Domínio raiz, www, manager e outros hosts → null. */
export function orgFromHost(rawHost: string | null | undefined, root = rootDomain()): string | null {
  const host = (rawHost ?? "").split(":")[0].toLowerCase();
  if (!host.endsWith(`.${root}`)) return null;
  const sub = host.slice(0, -(root.length + 1));
  if (!LABEL.test(sub) || isReservedSlug(sub)) return null;
  return sub;
}

/** Endereço curto para mostrar no Admin: "estudio.nossafoto.app" ou "nossafoto.app/estudio". */
export function publicOrgAddress(orgSlug: string) {
  return subdomainsEnabled() && !isReservedSlug(orgSlug) ? `${orgSlug}.${rootDomain()}` : `${rootDomain()}/${orgSlug}`;
}

/** Endereço público de uma organização (e, se dado, de um acervo dela). */
export function publicOrgUrl(orgSlug: string, collectionSlug?: string, fallbackOrigin = `https://${rootDomain()}`) {
  const tail = collectionSlug ? `/${collectionSlug}` : "";
  if (subdomainsEnabled() && !isReservedSlug(orgSlug)) {
    const proto = rootDomain() === "localhost" ? "http" : "https";
    const port = rootDomain() === "localhost" ? (process.env.PORT ? `:${process.env.PORT}` : ":3000") : "";
    return `${proto}://${orgSlug}.${rootDomain()}${port}${tail || "/"}`;
  }
  return `${fallbackOrigin}/${orgSlug}${tail}`;
}
