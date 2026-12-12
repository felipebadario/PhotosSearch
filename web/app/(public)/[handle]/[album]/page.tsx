import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarX2, ImageOff, Lock, ScanFace } from "lucide-react";
import { FaceSearch } from "@/components/public/FaceSearch";
import { EventLayout } from "@/components/public/EventLayout";
import { plural } from "@/lib/format";
import { db } from "@/lib/server/db";
import { publicBase } from "@/lib/server/public-base";
import { loadEventPage } from "@/lib/server/event-page";
import { countPublicPhotos, searchReadiness } from "@/lib/server/repos/public";
import { workerConfigured } from "@/lib/server/worker";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[handle]/[album]">): Promise<Metadata> {
  const { handle, album } = await params;
  const data = await loadEventPage(handle, album);
  // Páginas de acervo não entram em buscadores: só chega quem tem o link ou o QR Code.
  if (!data) return { title: "Página não encontrada", robots: { index: false, follow: false } };
  const { c } = data;
  return { title: `${c.name} · ${c.organizationName}`, description: `Encontre suas fotos de ${c.name}, por ${c.organizationName}.`, robots: { index: false, follow: false } };
}

export default async function PublicCollectionPage({ params }: PageProps<"/[handle]/[album]">) {
  const { handle, album } = await params;
  const data = await loadEventPage(handle, album);
  if (!data) notFound();
  const { c } = data;
  const base = `${await publicBase(c.organizationSlug)}/${c.slug}`;

  if (c.state === "closed") {
    return (
      <EventLayout data={data} base={base}>
        <Notice
          icon={<CalendarX2 size={22} aria-hidden />}
          title="Este evento foi encerrado"
          text={`As fotos não estão mais disponíveis por este link. Fale com ${c.organizationName} se precisar delas.`}
        />
      </EventLayout>
    );
  }

  // Quem abre o link não vê a galeria: só as fotos que a própria selfie encontrar.
  const [total, readiness] = await Promise.all([countPublicPhotos(db, c), searchReadiness(db, c)]);
  const canSearch = workerConfigured() && readiness.searchable + readiness.pending > 0;

  return (
    <EventLayout data={data} base={base}>
      <div className="mx-auto max-w-3xl">
        {total > 0 && (
          <p className="mx-auto mb-4 max-w-md text-balance text-center text-sm text-nf-muted">
            <Lock size={14} className="mr-1.5 inline-block align-[-2px]" aria-hidden />{plural(total, "foto", "fotos")} neste {c.kind === "event" ? "evento" : "acervo"}. Cada pessoa vê só as fotos em que aparece.
          </p>
        )}
      </div>
      {total === 0 ? (
        <Notice icon={<ImageOff size={22} aria-hidden />} title="As fotos ainda não chegaram" text="Volte daqui a pouco: a busca abre assim que as fotos forem enviadas." />
      ) : canSearch ? (
        <FaceSearch orgSlug={c.organizationSlug} collectionSlug={c.slug} allowDownload={c.allowDownload} />
      ) : (
        <Notice icon={<ScanFace size={22} aria-hidden />} title="A busca por selfie ainda não está pronta" text="Estamos preparando as fotos. Volte daqui a pouco para se encontrar." />
      )}
    </EventLayout>
  );
}

function Notice({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-nf-sunken text-nf-muted">{icon}</span>
      <h2 className="mt-4 text-lg font-semibold text-nf-text">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-nf-muted">{text}</p>
    </div>
  );
}
