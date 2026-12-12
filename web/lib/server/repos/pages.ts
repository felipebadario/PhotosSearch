import { eq } from "drizzle-orm";
import type { Db } from "../db/index.ts";
import { brandProfiles, collectionPages } from "../db/schema/index.ts";
import { can } from "../permissions.ts";
import { ForbiddenError, type TenantContext } from "../tenant-types.ts";
import { getCollection } from "./collections.ts";
import { hashGalleryPassword, MIN_GALLERY_PASSWORD } from "../gallery-pass.ts";
import { isAccent } from "../../brand.ts";

/**
 * Marca do fotógrafo (uma por organização) e personalização da página de cada acervo.
 * Leitura por organizationId para a página pública; escrita só com TenantContext.
 */

export type BrandInput = {
  logo?: string | null; // undefined = mantém o atual
  tagline: string | null;
  instagram: string | null;
  whatsapp: string | null;
  website: string | null;
  email: string | null;
};

export async function getBrand(db: Db, organizationId: string) {
  const [row] = await db.select().from(brandProfiles).where(eq(brandProfiles.organizationId, organizationId));
  return row ?? null;
}

export async function saveBrand(db: Db, ctx: TenantContext, input: BrandInput) {
  if (!can(ctx.role, { organization: ["update"] })) throw new ForbiddenError();
  const values = {
    tagline: input.tagline,
    instagram: input.instagram,
    whatsapp: input.whatsapp,
    website: input.website,
    email: input.email,
    ...(input.logo !== undefined ? { logo: input.logo } : {}),
    updatedAt: new Date(),
  };
  await db.insert(brandProfiles).values({ organizationId: ctx.organizationId, ...values })
    .onConflictDoUpdate({ target: brandProfiles.organizationId, set: values });
}

export type PageView = { welcome: string | null; location: string | null; accent: string; galleryEnabled: boolean };

/** Personalização da página, sem expor o hash da senha. */
export function pageView(row: { welcome: string | null; location: string | null; accent: string; galleryPassword: string | null } | null): PageView {
  return {
    welcome: row?.welcome ?? null,
    location: row?.location ?? null,
    accent: row?.accent ?? "indigo",
    galleryEnabled: Boolean(row?.galleryPassword),
  };
}

/** Linha completa da página (com o hash da senha). Só para o servidor. */
export async function getCollectionPageRow(db: Db, organizationId: string, collectionId: string) {
  const [row] = await db.select().from(collectionPages).where(eq(collectionPages.collectionId, collectionId));
  return row && row.organizationId === organizationId ? row : null;
}

export type PageInput = {
  welcome: string | null;
  location: string | null;
  accent: string;
  /** undefined = não mexe; null = desliga; texto = nova senha. */
  galleryPassword?: string | null;
};

export async function saveCollectionPage(db: Db, ctx: TenantContext, collectionId: string, input: PageInput) {
  if (!can(ctx.role, { collection: ["update"] })) throw new ForbiddenError();
  await getCollection(db, ctx, collectionId); // confirma que o acervo é desta organização
  if (!isAccent(input.accent)) throw new Error("Cor inválida.");
  if (typeof input.galleryPassword === "string" && input.galleryPassword.length < MIN_GALLERY_PASSWORD) {
    throw new Error(`A senha precisa de pelo menos ${MIN_GALLERY_PASSWORD} caracteres.`);
  }
  const values = {
    welcome: input.welcome,
    location: input.location,
    accent: input.accent,
    ...(input.galleryPassword !== undefined
      ? { galleryPassword: input.galleryPassword === null ? null : hashGalleryPassword(input.galleryPassword) }
      : {}),
    updatedAt: new Date(),
  };
  await db.insert(collectionPages).values({ collectionId, organizationId: ctx.organizationId, ...values })
    .onConflictDoUpdate({ target: collectionPages.collectionId, set: values });
}
