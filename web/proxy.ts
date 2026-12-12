import { NextResponse, type NextRequest } from "next/server";
import { orgFromHost } from "./lib/subdomain";

/**
 * A área interna da equipe NossaFoto fica em /manager, em qualquer domínio do app.
 * Se um dia o subdomínio manager.* for ligado, cada caminho dele é servido pelas
 * mesmas rotas de /manager (manager.exemplo.com/organizacoes → /manager/organizacoes).
 *
 * Subdomínio por assinante: estudio.nossafoto.app/casamento é servido pela página
 * pública /estudio/casamento, e a raiz estudio.nossafoto.app pela página da marca.
 */

const INTERNAL_HEADERS = ["x-nf-manager-host", "x-nf-org-host"];

export function proxy(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  const { pathname } = req.nextUrl;

  // Ninguém de fora manda estes cabeçalhos: só o proxy os define.
  const headers = new Headers(req.headers);
  for (const h of INTERNAL_HEADERS) headers.delete(h);

  if (host.startsWith("manager.")) {
    if (pathname === "/manager" || pathname.startsWith("/manager/")) {
      return NextResponse.redirect(new URL(pathname.replace(/^\/manager/, "") || "/", req.url));
    }
    const url = req.nextUrl.clone();
    url.pathname = `/manager${pathname === "/" ? "" : pathname}`;
    headers.set("x-nf-manager-host", "1");
    return NextResponse.rewrite(url, { request: { headers } });
  }

  const org = orgFromHost(host);
  if (org) {
    const prefix = `/${org}`;
    const url = req.nextUrl.clone();
    url.pathname = pathname === "/" ? prefix : `${prefix}${pathname}`;
    headers.set("x-nf-org-host", org);
    return NextResponse.rewrite(url, { request: { headers } });
  }

  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/|api/|icon.svg|favicon.ico|instagram/|.*\\.(?:png|jpg|jpeg|svg|webp|ico|txt|xml|zip)$).*)"],
};
