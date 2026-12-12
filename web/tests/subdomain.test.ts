// Subdomínio por assinante: quais hosts viram organização e como os links são montados.
import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { isReservedSlug, orgFromHost, publicOrgAddress, publicOrgUrl } from "../lib/subdomain.ts";

const env = { ...process.env };
afterEach(() => {
  process.env = { ...env };
});

describe("subdomínio do assinante", () => {
  it("reconhece só subdomínios válidos do domínio raiz", () => {
    assert.equal(orgFromHost("estudio-luz.nossafoto.app", "nossafoto.app"), "estudio-luz");
    assert.equal(orgFromHost("Estudio-Luz.NossaFoto.app:443", "nossafoto.app"), "estudio-luz");
    assert.equal(orgFromHost("nossafoto.app", "nossafoto.app"), null);
    assert.equal(orgFromHost("www.nossafoto.app", "nossafoto.app"), null);
    assert.equal(orgFromHost("manager.nossafoto.app", "nossafoto.app"), null);
    assert.equal(orgFromHost("a.b.nossafoto.app", "nossafoto.app"), null, "só um nível");
    assert.equal(orgFromHost("estudio.nossafoto.app.evil.com", "nossafoto.app"), null);
    assert.equal(orgFromHost("estudionossafoto.app", "nossafoto.app"), null);
    assert.equal(orgFromHost("nossafoto-git-x.vercel.app", "nossafoto.app"), null, "previews da Vercel ficam como estão");
    assert.equal(orgFromHost("-ruim.nossafoto.app", "nossafoto.app"), null);
    assert.equal(orgFromHost(null, "nossafoto.app"), null);
    assert.equal(orgFromHost("estudio.localhost:3000", "localhost"), "estudio");
  });

  it("reserva nomes que não podem virar organização", () => {
    for (const s of ["www", "manager", "painel", "api", "entrar"]) assert.ok(isReservedSlug(s), s);
    assert.ok(!isReservedSlug("estudio-luz"));
  });

  it("monta links no subdomínio só quando ligado", () => {
    process.env.NOSSAFOTO_DOMINIO = "nossafoto.app";
    delete process.env.NOSSAFOTO_SUBDOMINIOS;
    assert.equal(publicOrgUrl("estudio", "casamento", "https://nossafoto.app"), "https://nossafoto.app/estudio/casamento");
    assert.equal(publicOrgAddress("estudio"), "nossafoto.app/estudio");
    process.env.NOSSAFOTO_SUBDOMINIOS = "1";
    assert.equal(publicOrgUrl("estudio", "casamento"), "https://estudio.nossafoto.app/casamento");
    assert.equal(publicOrgUrl("estudio"), "https://estudio.nossafoto.app/");
    assert.equal(publicOrgAddress("estudio"), "estudio.nossafoto.app");
    assert.equal(publicOrgUrl("teste", "x", "https://nossafoto.app"), "https://nossafoto.app/teste/x", "nome reservado continua no caminho");
  });
});
