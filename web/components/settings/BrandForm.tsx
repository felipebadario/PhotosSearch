"use client";

import { useActionState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { FormError } from "@/components/auth/FormError";
import { updateBrandAction, type FormState } from "@/lib/actions/pages";

export type BrandValues = { logo: string | null; tagline: string; instagram: string; whatsapp: string; website: string; email: string };

/** Marca do fotógrafo: aparece no topo e no rodapé de todas as páginas de evento. */
export function BrandForm({ initial }: { initial: BrandValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateBrandAction, {});
  return (
    <section className="space-y-4 rounded-nf border border-nf-line bg-nf-surface p-5">
      <div>
        <h2 className="font-semibold text-nf-text">Sua marca</h2>
        <p className="mt-1 text-sm text-nf-muted">Logo e contatos que aparecem nas páginas dos seus eventos, para os clientes falarem com você.</p>
      </div>
      <form action={action} className="space-y-4">
        <FormError message={state.error} />
        {state.ok && (
          <p role="status" className="flex items-center gap-2 text-sm text-nf-success">
            <CheckCircle2 size={16} aria-hidden /> {state.ok}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-4">
          {initial.logo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={initial.logo} alt="Logo atual" className="h-14 w-auto max-w-[180px] rounded-nf border border-nf-line bg-white object-contain p-1.5" />
          )}
          <label className="block text-sm">
            {initial.logo ? "Trocar logo" : "Logo"} (PNG com fundo transparente fica melhor, até 2 MB)
            <input type="file" name="logo" accept="image/png,image/jpeg,image/webp" className="mt-2 block w-full" />
          </label>
          {initial.logo && (
            <label className="flex items-center gap-2 text-sm text-nf-muted">
              <input type="checkbox" name="removeLogo" value="1" className="h-4 w-4" /> Remover logo
            </label>
          )}
        </div>
        <Field label="Frase curta" hint="Ex.: Fotografia de casamentos em BH">
          {(p) => <Input {...p} name="tagline" maxLength={120} defaultValue={initial.tagline} />}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Instagram">
            {(p) => <Input {...p} name="instagram" placeholder="@seuestudio" defaultValue={initial.instagram ? `@${initial.instagram}` : ""} />}
          </Field>
          <Field label="WhatsApp">
            {(p) => <Input {...p} name="whatsapp" inputMode="tel" placeholder="(31) 99999-9999" defaultValue={initial.whatsapp ? `+${initial.whatsapp}` : ""} />}
          </Field>
          <Field label="Site">
            {(p) => <Input {...p} name="website" placeholder="seuestudio.com.br" defaultValue={initial.website} />}
          </Field>
          <Field label="E-mail de contato">
            {(p) => <Input {...p} name="email" type="email" defaultValue={initial.email} />}
          </Field>
        </div>
        <Button type="submit" disabled={pending}>{pending ? "Salvando..." : "Salvar marca"}</Button>
      </form>
    </section>
  );
}
