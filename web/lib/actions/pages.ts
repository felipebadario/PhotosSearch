"use server";

import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { cookies, headers } from "next/headers";
import { db } from "@/lib/server/db";
import { getPublicCollection } from "@/lib/server/repos/public";
import { getCollectionPageRow, saveBrand, saveCollectionPage } from "@/lib/server/repos/pages";
import { checkGalleryPassword, createGalleryPass, galleryCookieName, GALLERY_PASS_TTL_SECONDS, MIN_GALLERY_PASSWORD } from "@/lib/server/gallery-pass";
import { requireAdmin } from "@/lib/server/session";
import { ForbiddenError, NotFoundError } from "@/lib/server/tenant-types";
import { normalizeEmail, normalizeInstagram, normalizeWebsite, normalizeWhatsapp, shortText } from "@/lib/brand";

export type FormState = { ok?: string; error?: string };

const field = (form: FormData, key: string) => String(form.get(key) ?? "");

/** Marca do fotógrafo: logo e contatos que aparecem nas páginas dos eventos. */
export async function updateBrandAction(_prev: FormState, form: FormData): Promise<FormState> {
  const ctx = await requireAdmin();
  const instagram = normalizeInstagram(field(form, "instagram"));
  if (instagram === undefined) return { error: "Confira o Instagram: use só o @ do perfil." };
  const whatsapp = normalizeWhatsapp(field(form, "whatsapp"));
  if (whatsapp === undefined) return { error: "Confira o WhatsApp: use o número com DDD." };
  const website = normalizeWebsite(field(form, "website"));
  if (website === undefined) return { error: "Confira o endereço do site." };
  const email = normalizeEmail(field(form, "email"));
  if (email === undefined) return { error: "Confira o e-mail." };

  let logo: string | null | undefined;
  if (form.get("removeLogo") === "1") logo = null;
  const file = form.get("logo");
  if (file instanceof File && file.size > 0) {
    if (file.size > 2 * 1024 * 1024) return { error: "Escolha um logo de até 2 MB." };
    try {
      const img = sharp(await file.arrayBuffer(), { limitInputPixels: 25_000_000 });
      const { format } = await img.metadata();
      if (!["jpeg", "png", "webp"].includes(format)) return { error: "Use um logo em PNG, JPG ou WebP." };
      const png = await img.rotate().resize(320, 320, { fit: "inside", withoutEnlargement: true }).png().toBuffer();
      logo = "data:image/png;base64," + png.toString("base64");
    } catch {
      return { error: "Não foi possível ler o logo. Escolha outra imagem." };
    }
  }

  try {
    await saveBrand(db, ctx, { logo, tagline: shortText(field(form, "tagline"), 120), instagram, whatsapp, website, email });
  } catch (err) {
    if (err instanceof ForbiddenError) return { error: err.message };
    throw err;
  }
  revalidatePath("/configuracoes");
  return { ok: "Marca atualizada. Ela já aparece nas páginas dos seus eventos." };
}

/** Página pública do acervo: boas-vindas, local, cor e galeria completa com senha. */
export async function updateCollectionPageAction(collectionId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const ctx = await requireAdmin();
  const gallery = field(form, "gallery"); // "on" | "off" | "keep"
  const password = field(form, "galleryPassword");
  let galleryPassword: string | null | undefined;
  if (gallery === "off") galleryPassword = null;
  else if (gallery === "on" && password) galleryPassword = password;
  else if (gallery === "on") {
    const current = await getCollectionPageRow(db, ctx.organizationId, collectionId);
    if (!current?.galleryPassword) return { error: "Defina uma senha para ligar a galeria completa." };
  }
  if (typeof galleryPassword === "string" && galleryPassword.length < MIN_GALLERY_PASSWORD) {
    return { error: `A senha precisa de pelo menos ${MIN_GALLERY_PASSWORD} caracteres.` };
  }
  try {
    await saveCollectionPage(db, ctx, collectionId, {
      welcome: shortText(field(form, "welcome"), 600),
      location: shortText(field(form, "location"), 120),
      accent: field(form, "accent") || "indigo",
      galleryPassword,
    });
  } catch (err) {
    if (err instanceof ForbiddenError || err instanceof NotFoundError) return { error: err.message };
    if (err instanceof Error && /Cor|senha/.test(err.message)) return { error: err.message };
    throw err;
  }
  revalidatePath(`/acervos/${collectionId}`);
  if (galleryPassword === null) return { ok: "Página salva. A galeria completa foi desligada e quem tinha a senha perdeu o acesso." };
  if (typeof galleryPassword === "string") return { ok: "Página salva. Envie a nova senha ao seu cliente; a senha antiga deixou de valer." };
  return { ok: "Página salva." };
}

// Tentativas de senha por IP e acervo, em memória: freia quem tenta adivinhar.
const attempts = new Map<string, number[]>();
const MAX_ATTEMPTS = 8;
const WINDOW_MS = 10 * 60_000;

function tooManyAttempts(key: string) {
  const now = Date.now();
  const recent = (attempts.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  attempts.set(key, recent);
  if (attempts.size > 5000) for (const [k, v] of attempts) if (v.every((t) => now - t >= WINDOW_MS)) attempts.delete(k);
  return recent.length >= MAX_ATTEMPTS;
}

/** O contratante digita a senha e recebe o passe da galeria completa (cookie). */
export async function unlockGalleryAction(orgSlug: string, collectionSlug: string, _prev: FormState, form: FormData): Promise<FormState> {
  const collection = await getPublicCollection(db, orgSlug, collectionSlug);
  if (!collection || collection.state !== "open") return { error: "Esta galeria não está disponível." };
  const row = await getCollectionPageRow(db, collection.organizationId, collection.id);
  if (!row?.galleryPassword) return { error: "Esta galeria não está disponível." };

  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0].trim() || "desconhecido";
  const key = `${ip}:${collection.id}`;
  if (tooManyAttempts(key)) return { error: "Muitas tentativas. Aguarde alguns minutos e tente de novo." };

  if (!checkGalleryPassword(row.galleryPassword, field(form, "password"))) {
    attempts.get(key)?.push(Date.now());
    return { error: "Senha incorreta. Confira com quem fotografou o evento." };
  }
  (await cookies()).set(galleryCookieName(collection.id), createGalleryPass(collection.id, row.galleryPassword), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: GALLERY_PASS_TTL_SECONDS,
  });
  return { ok: "Galeria liberada." };
}

export async function lockGalleryAction(collectionId: string) {
  (await cookies()).delete(galleryCookieName(collectionId));
}
