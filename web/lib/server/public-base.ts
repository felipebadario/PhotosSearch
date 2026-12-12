import { headers } from "next/headers";

/**
 * Caminho base das páginas públicas de uma organização nesta requisição:
 * "" no subdomínio dela (estudio.nossafoto.app/casamento) e "/estudio" no domínio principal.
 */
export async function publicBase(orgSlug: string) {
  return (await headers()).get("x-nf-org-host") === orgSlug ? "" : `/${orgSlug}`;
}
