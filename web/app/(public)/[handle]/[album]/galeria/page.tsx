import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarX2, ImageOff } from "lucide-react";
import { EventLayout } from "@/components/public/EventLayout";
import { GalleryLockButton, GalleryUnlock } from "@/components/public/GalleryUnlock";
import { PhotoGrid } from "@/components/photos/PhotoGrid";
import { cn } from "@/lib/cn";
import { formatNumber, plural } from "@/lib/format";
import { db } from "@/lib/server/db";
import { publicBase } from "@/lib/server/public-base";
import { hasGalleryAccess, loadEventPage } from "@/lib/server/event-page";
import { createPhotoToken } from "@/lib/server/public-photo-token";
import { countPublicPhotos, listPublicAlbums, listPublicPhotos } from "@/lib/server/repos/public";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/[handle]/[album]/galeria">): Promise<Metadata> {
  const { handle, album } = await params;
  const data = await loadEventPage(handle, album);
  return { title: data ? `Galeria completa · ${data.c.name}` : "Página não encontrada", robots: { index: false, follow: false } };
}

const STEP = 120;

/**
 * Galeria completa para o contratante do evento. Só existe quando o fotógrafo liga
 * com uma senha; sem o passe (cookie) da senha, mostra só o formulário.
 */
export default async function GalleryPage({ params, searchParams }: PageProps<"/[handle]/[album]/galeria">) {
  const { handle, album } = await params;
  const data = await loadEventPage(handle, album);
  if (!data || !data.page.galleryEnabled) notFound();
  const { c } = data;
  const base = `${await publicBase(c.organizationSlug)}/${c.slug}`;
  const back = (
    <Link href={base} className="mb-6 inline-flex items-center gap-1.5 text-sm text-nf-muted hover:text-nf-text">
      <ArrowLeft size={15} aria-hidden /> Página do evento
    </Link>
  );

  if (c.state === "closed") {
    return (
      <EventLayout data={data} base={base} compactHero>
        {back}
        <div className="flex flex-col items-center py-12 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-nf-sunken text-nf-muted"><CalendarX2 size={22} aria-hidden /></span>
          <h2 className="mt-4 text-lg font-semibold text-nf-text">Este evento foi encerrado</h2>
          <p className="mt-1 max-w-sm text-sm text-nf-muted">Fale com {c.organizationName} se precisar das fotos.</p>
        </div>
      </EventLayout>
    );
  }

  if (!(await hasGalleryAccess(data))) {
    return (
      <EventLayout data={data} base={base} compactHero>
        {back}
        <GalleryUnlock orgSlug={c.organizationSlug} collectionSlug={c.slug} organizationName={c.organizationName} />
      </EventLayout>
    );
  }

  const sp = await searchParams;
  const albumParam = typeof sp.album === "string" ? sp.album : null;
  const shown = Math.min(Math.max(Number(sp.mostrar) || STEP, STEP), 3000);
  const [albums, total] = await Promise.all([listPublicAlbums(db, c), countPublicPhotos(db, c)]);
  const current = albums.find((a) => a.id === albumParam) ?? null;
  const rows = await listPublicPhotos(db, c, { albumId: current?.id ?? null, limit: shown + 1 });
  const hasMore = rows.length > shown;
  const photos = rows.slice(0, shown).map((p) => {
    const url = `/api/publico/${c.organizationSlug}/${c.slug}/fotos/${p.id}?t=${encodeURIComponent(createPhotoToken(c.id, p.id))}`;
    return { id: p.id, url, thumbnailUrl: url, downloadUrl: `${url}&baixar=1`, albumName: p.albumName, source: "upload" as const, takenAt: p.takenAt ? p.takenAt.toISOString() : null };
  });
  const href = (id: string | null, more?: number) => {
    const q = new URLSearchParams();
    if (id) q.set("album", id);
    if (more) q.set("mostrar", String(more));
    const s = q.toString();
    return `${base}/galeria${s ? `?${s}` : ""}`;
  };
  const chips = [{ id: null, label: `Todas · ${formatNumber(total)}` }, ...albums.map((a) => ({ id: a.id, label: `${a.name} · ${formatNumber(a.photoCount)}` }))];

  return (
    <EventLayout data={data} base={base} compactHero>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-nf-text">Galeria completa</h2>
          <p className="text-sm text-nf-muted">{plural(total, "foto", "fotos")}{c.allowDownload ? ". Toque em uma foto para ampliar e baixar." : "."}</p>
        </div>
        <GalleryLockButton collectionId={c.id} />
      </div>

      {albums.length > 1 && (
        <nav aria-label="Álbuns" className="-mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1">
          {chips.map((chip) => {
            const active = (chip.id ?? null) === (current?.id ?? null);
            return (
              <Link
                key={chip.id ?? "todas"}
                href={href(chip.id)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center rounded-full border px-3.5 text-sm transition-colors",
                  active ? "border-[var(--color-nf-accent)] bg-[var(--color-nf-accent)] text-white" : "border-nf-line bg-nf-surface text-nf-text hover:border-nf-line-strong",
                )}
              >
                {chip.label}
              </Link>
            );
          })}
        </nav>
      )}

      <div className="mt-5">
        {photos.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-nf-sunken text-nf-muted"><ImageOff size={22} aria-hidden /></span>
            <h2 className="mt-4 text-lg font-semibold text-nf-text">As fotos ainda não chegaram</h2>
            <p className="mt-1 max-w-sm text-sm text-nf-muted">Volte daqui a pouco.</p>
          </div>
        ) : (
          <PhotoGrid photos={photos} allowDownload={c.allowDownload} />
        )}
      </div>
      {hasMore && (
        <div className="mt-6 flex justify-center">
          <Link
            href={href(current?.id ?? null, shown + STEP)}
            scroll={false}
            className="inline-flex h-11 items-center rounded-nf border border-nf-line bg-nf-surface px-4.5 text-sm font-medium text-nf-text hover:border-nf-line-strong"
          >
            Mostrar mais fotos
          </Link>
        </div>
      )}
    </EventLayout>
  );
}
