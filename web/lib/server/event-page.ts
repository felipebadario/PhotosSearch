import { cookies } from "next/headers";
import { db } from "./db/index.ts";
import { getPublicCollection } from "./repos/public.ts";
import { getCover } from "./repos/covers.ts";
import { getBrand, getCollectionPageRow, pageView } from "./repos/pages.ts";
import { galleryCookieName, verifyGalleryPass } from "./gallery-pass.ts";

/** Tudo o que a página pública de um acervo precisa: acervo, capa, marca e personalização. */
export async function loadEventPage(orgSlug: string, collectionSlug: string) {
  const c = await getPublicCollection(db, orgSlug, collectionSlug);
  if (!c) return null;
  const [brand, row, ownCover] = await Promise.all([
    getBrand(db, c.organizationId),
    getCollectionPageRow(db, c.organizationId, c.id),
    c.state === "open" ? getCover(db, c.organizationId, c.id) : null,
  ]);
  const cover = c.state === "open" ? ownCover ?? (await getCover(db, c.organizationId, null)) : null;
  return { c, brand, page: pageView(row), cover, galleryPassword: row?.galleryPassword ?? null };
}

export type EventPageData = NonNullable<Awaited<ReturnType<typeof loadEventPage>>>;

/** O visitante tem o passe da galeria completa deste acervo? */
export async function hasGalleryAccess(data: EventPageData) {
  if (data.c.state !== "open" || !data.galleryPassword) return false;
  const pass = (await cookies()).get(galleryCookieName(data.c.id))?.value;
  return verifyGalleryPass(pass, data.c.id, data.galleryPassword);
}
