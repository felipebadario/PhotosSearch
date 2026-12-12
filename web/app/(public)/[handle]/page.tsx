import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QrCode } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { PhotographerCard } from "@/components/public/EventLayout";
import { db } from "@/lib/server/db";
import { getCover } from "@/lib/server/repos/covers";
import { getBrand } from "@/lib/server/repos/pages";
import { getPublicOrganization } from "@/lib/server/repos/public";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[handle]">): Promise<Metadata> {
  const { handle } = await params;
  const org = await getPublicOrganization(db, handle);
  if (!org) return { title: "Página não encontrada", robots: { index: false, follow: false } };
  const brand = await getBrand(db, org.id);
  return { title: org.name, description: brand?.tagline ?? `Fotos por ${org.name}.`, robots: { index: false, follow: false } };
}

/**
 * Página da marca do assinante (estudio.nossafoto.app). Não lista eventos: cada
 * evento só abre pelo link ou QR Code que o fotógrafo entregou.
 */
export default async function OrganizationHome({ params }: PageProps<"/[handle]">) {
  const { handle } = await params;
  const org = await getPublicOrganization(db, handle);
  if (!org) notFound();
  const [brand, cover] = await Promise.all([getBrand(db, org.id), getCover(db, org.id, null)]);

  return (
    <div className="flex min-h-screen flex-col">
      <header className={cover ? "relative flex min-h-[320px] flex-col overflow-hidden sm:min-h-[400px]" : "flex min-h-[240px] flex-col bg-nf-accent-soft"}>
        {cover && (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/10" aria-hidden />
          </>
        )}
        <div className="relative mx-auto mt-auto w-full max-w-5xl px-4 pb-10 pt-16 sm:px-6">
          <h1 className={`text-balance text-3xl font-semibold tracking-tight sm:text-5xl ${cover ? "text-white" : "text-nf-text"}`}>{org.name}</h1>
          {brand?.tagline && <p className={`mt-2 text-[15px] sm:text-base ${cover ? "text-white/90" : "text-nf-muted"}`}>{brand.tagline}</p>}
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-10 sm:px-6">
        <div className="mx-auto mt-10 flex max-w-md flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-nf-sunken text-nf-muted"><QrCode size={22} aria-hidden /></span>
          <h2 className="mt-4 text-lg font-semibold text-nf-text">Procurando suas fotos?</h2>
          <p className="mt-1 text-sm text-nf-muted">
            Abra o link ou aponte a câmera para o QR Code do evento. Lá você tira uma selfie e vê só as fotos em que aparece.
          </p>
        </div>
        <PhotographerCard name={org.name} brand={brand} label="Fale com" />
      </main>

      <footer className="flex items-center justify-center gap-2 pb-8 text-xs text-nf-subtle">
        <LogoMark size={18} /> Fotos organizadas com NossaFoto
      </footer>
    </div>
  );
}
