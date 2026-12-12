// Página exclusiva do evento: marca do fotógrafo, personalização e galeria completa com senha.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, describe, it } from "node:test";
import { inArray } from "drizzle-orm";
import { db, sql } from "../lib/server/db/index.ts";
import { member, organization, user } from "../lib/server/db/schema/index.ts";
import { normalizeEmail, normalizeInstagram, normalizeWebsite, normalizeWhatsapp, accentOf } from "../lib/brand.ts";
import { checkGalleryPassword, createGalleryPass, hashGalleryPassword, verifyGalleryPass } from "../lib/server/gallery-pass.ts";
import { createCollection } from "../lib/server/repos/collections.ts";
import { getBrand, getCollectionPageRow, pageView, saveBrand, saveCollectionPage } from "../lib/server/repos/pages.ts";
import { ForbiddenError, NotFoundError, type TenantContext } from "../lib/server/tenant-types.ts";

const run = randomUUID().slice(0, 8);
const orgIds: string[] = [];
const userIds: string[] = [];

async function tenant(label: string): Promise<TenantContext> {
  const organizationId = `org-pg-${label}-${run}`;
  const userId = `user-pg-${label}-${run}`;
  await db.insert(user).values({ id: userId, name: label, email: `pg-${label}-${run}@teste.nossafoto.app` });
  await db.insert(organization).values({ id: organizationId, name: `Org ${label}`, slug: `pg-${label}-${run}`, createdAt: new Date() });
  await db.insert(member).values({ id: randomUUID(), organizationId, userId, role: "owner", createdAt: new Date() });
  orgIds.push(organizationId);
  userIds.push(userId);
  return { organizationId, userId, role: "owner" };
}

after(async () => {
  await db.delete(organization).where(inArray(organization.id, orgIds));
  await db.delete(user).where(inArray(user.id, userIds));
  await sql.end();
});

describe("contatos da marca", () => {
  it("normaliza Instagram, WhatsApp, site e e-mail", () => {
    assert.equal(normalizeInstagram("@Estudio.Luz"), "estudio.luz");
    assert.equal(normalizeInstagram("https://www.instagram.com/estudio_luz/?hl=pt"), "estudio_luz");
    assert.equal(normalizeInstagram(""), null);
    assert.equal(normalizeInstagram("nome com espaço"), undefined);
    assert.equal(normalizeWhatsapp("(31) 99999-8888"), "5531999998888");
    assert.equal(normalizeWhatsapp("+351 912 345 678"), "351912345678");
    assert.equal(normalizeWhatsapp("123"), undefined);
    assert.equal(normalizeWebsite("estudioluz.com.br"), "https://estudioluz.com.br/");
    assert.equal(normalizeWebsite("javascript:alert(1)"), undefined);
    assert.equal(normalizeEmail("Oi@Estudio.com"), "oi@estudio.com");
    assert.equal(normalizeEmail("sem-arroba"), undefined);
  });

  it("cor desconhecida volta para o índigo da marca", () => {
    assert.equal(accentOf("verde").color, "#17834f");
    assert.equal(accentOf("<script>").color, "#4f46e5");
  });
});

describe("senha da galeria completa", () => {
  it("confere a senha e assina passes que caem quando a senha muda", () => {
    const stored = hashGalleryPassword("noivos2026");
    assert.ok(checkGalleryPassword(stored, "noivos2026"));
    assert.ok(!checkGalleryPassword(stored, "noivos2027"));
    assert.ok(!checkGalleryPassword(null, "noivos2026"));

    const pass = createGalleryPass("acervo-1", stored);
    assert.ok(verifyGalleryPass(pass, "acervo-1", stored));
    assert.ok(!verifyGalleryPass(pass, "acervo-2", stored), "passe de um acervo não abre outro");
    assert.ok(!verifyGalleryPass(pass, "acervo-1", hashGalleryPassword("noivos2026")), "senha nova (mesmo texto) derruba o passe");
    assert.ok(!verifyGalleryPass(pass, "acervo-1", null), "galeria desligada não abre");
    const expired = createGalleryPass("acervo-1", stored, Date.now() - 31 * 24 * 3600 * 1000);
    assert.ok(!verifyGalleryPass(expired, "acervo-1", stored));
    assert.ok(!verifyGalleryPass("123.abc", "acervo-1", stored));
  });
});

describe("página do acervo e marca no banco", () => {
  it("salva a marca só para quem pode editar a organização", async () => {
    const a = await tenant("marca");
    await saveBrand(db, a, { logo: "data:image/png;base64,AAA", tagline: "Casamentos", instagram: "estudio", whatsapp: "5531999998888", website: null, email: null });
    await saveBrand(db, a, { tagline: "Casamentos em BH", instagram: "estudio", whatsapp: null, website: null, email: null });
    const brand = await getBrand(db, a.organizationId);
    assert.equal(brand?.logo, "data:image/png;base64,AAA", "sem logo novo, mantém o atual");
    assert.equal(brand?.tagline, "Casamentos em BH");
    assert.equal(brand?.whatsapp, null);
    await assert.rejects(saveBrand(db, { ...a, role: "member" }, { tagline: null, instagram: null, whatsapp: null, website: null, email: null }), ForbiddenError);
  });

  it("personaliza a página, liga e desliga a galeria e respeita o tenant", async () => {
    const a = await tenant("pa");
    const b = await tenant("pb");
    const ev = await createCollection(db, a, { kind: "event", name: "Casamento Ana e Leo", startsAt: new Date(0), endsAt: new Date(1) });

    assert.deepEqual(pageView(null), { welcome: null, location: null, accent: "indigo", galleryEnabled: false });
    await saveCollectionPage(db, a, ev.id, { welcome: "Bem-vindos!", location: "Itu", accent: "rosa", galleryPassword: "anaeleo" });
    let row = await getCollectionPageRow(db, a.organizationId, ev.id);
    assert.ok(row?.galleryPassword?.startsWith("scrypt$"), "a senha fica só como hash");
    assert.ok(checkGalleryPassword(row!.galleryPassword, "anaeleo"));
    assert.deepEqual(pageView(row), { welcome: "Bem-vindos!", location: "Itu", accent: "rosa", galleryEnabled: true });
    assert.ok(!("galleryPassword" in pageView(row)), "a visão pública não carrega o hash");

    // Sem mexer na senha, ela continua.
    await saveCollectionPage(db, a, ev.id, { welcome: null, location: null, accent: "verde" });
    row = await getCollectionPageRow(db, a.organizationId, ev.id);
    assert.ok(checkGalleryPassword(row!.galleryPassword, "anaeleo"));

    await saveCollectionPage(db, a, ev.id, { welcome: null, location: null, accent: "verde", galleryPassword: null });
    assert.equal(pageView(await getCollectionPageRow(db, a.organizationId, ev.id)).galleryEnabled, false);

    await assert.rejects(saveCollectionPage(db, a, ev.id, { welcome: null, location: null, accent: "verde", galleryPassword: "123" }), /6 caracteres/);
    await assert.rejects(saveCollectionPage(db, a, ev.id, { welcome: null, location: null, accent: "laranja-neon" }), /Cor/);
    await assert.rejects(saveCollectionPage(db, b, ev.id, { welcome: "invasão", location: null, accent: "indigo" }), NotFoundError);
    assert.equal(await getCollectionPageRow(db, b.organizationId, ev.id), null, "outra organização não lê a página");
  });
});
