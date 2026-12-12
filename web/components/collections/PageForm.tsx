"use client";

import { useActionState, useState } from "react";
import { CheckCircle2, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Input";
import { FormError } from "@/components/auth/FormError";
import { ACCENTS } from "@/lib/brand";
import { updateCollectionPageAction, type FormState } from "@/lib/actions/pages";
import { cn } from "@/lib/cn";

type Initial = { welcome: string; location: string; accent: string; galleryEnabled: boolean };

/** Personalização da página pública do acervo, incluindo a galeria completa com senha. */
export function PageForm({ collectionId, isEvent, initial }: { collectionId: string; isEvent: boolean; initial: Initial }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateCollectionPageAction.bind(null, collectionId), {});
  const [accent, setAccent] = useState(initial.accent);
  const [gallery, setGallery] = useState(initial.galleryEnabled);
  const [changePassword, setChangePassword] = useState(!initial.galleryEnabled);

  return (
    <section className="space-y-4 rounded-nf border border-nf-line bg-nf-surface p-5">
      <div>
        <h2 className="font-semibold text-nf-text">Textos e cor da página</h2>
        <p className="mt-1 text-sm text-nf-muted">O logo e os contatos vêm de Configurações, em “Sua marca”.</p>
      </div>
      <form action={action} className="space-y-4">
        <FormError message={state.error} />
        {state.ok && (
          <p role="status" className="flex items-center gap-2 text-sm text-nf-success">
            <CheckCircle2 size={16} aria-hidden /> {state.ok}
          </p>
        )}
        <Field label="Mensagem de boas-vindas" hint="Aparece logo abaixo da capa. Sem mensagem, usamos a descrição do acervo.">
          {(p) => <Textarea {...p} name="welcome" rows={3} maxLength={600} defaultValue={initial.welcome} placeholder={isEvent ? "Obrigado por celebrar com a gente! Tire uma selfie e encontre suas fotos." : ""} />}
        </Field>
        {isEvent && (
          <Field label="Local">
            {(p) => <Input {...p} name="location" maxLength={120} defaultValue={initial.location} placeholder="Ex.: Fazenda Santa Clara, Itu (SP)" />}
          </Field>
        )}
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-nf-text">Cor de destaque</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(ACCENTS).map(([key, a]) => (
              <label key={key} className={cn("flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm", accent === key ? "border-nf-ink" : "border-nf-line")}>
                <input type="radio" name="accent" value={key} checked={accent === key} onChange={() => setAccent(key)} className="sr-only" />
                <span aria-hidden className="h-4 w-4 rounded-full" style={{ background: a.color }} />
                {a.label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="rounded-nf border border-nf-line bg-nf-sunken p-4">
          <legend className="sr-only">Galeria completa com senha</legend>
          <input type="hidden" name="gallery" value={gallery ? "on" : "off"} />
          <label className="flex items-start gap-3 text-sm text-nf-text">
            <input type="checkbox" checked={gallery} onChange={(e) => setGallery(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-nf-accent)]" />
            <span>
              <span className="flex items-center gap-1.5 font-medium"><KeyRound size={15} aria-hidden /> Galeria completa com senha</span>
              <span className="mt-0.5 block text-nf-muted">
                Para quem contratou o evento (ex.: os noivos) ver e baixar todas as fotos. Os convidados continuam vendo só as fotos em que aparecem.
              </span>
            </span>
          </label>
          {gallery && (
            <div className="mt-3 pl-8">
              {initial.galleryEnabled && !changePassword ? (
                <button type="button" onClick={() => setChangePassword(true)} className="text-sm font-medium text-nf-accent-ink underline-offset-2 hover:underline">
                  Trocar a senha
                </button>
              ) : (
                <Field label={initial.galleryEnabled ? "Nova senha" : "Senha da galeria"} hint="Mínimo de 6 caracteres. Envie para o seu cliente. Trocar a senha derruba quem usava a antiga.">
                  {(p) => <Input {...p} name="galleryPassword" type="text" autoComplete="off" minLength={6} required={!initial.galleryEnabled} />}
                </Field>
              )}
            </div>
          )}
        </fieldset>
        <Button type="submit" disabled={pending}>{pending ? "Salvando..." : "Salvar página"}</Button>
      </form>
    </section>
  );
}
