"use client";

import { useActionState } from "react";
import { KeyRound } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { lockGalleryAction, unlockGalleryAction, type FormState } from "@/lib/actions/pages";

/** Senha da galeria completa, que o fotógrafo entregou ao contratante. */
export function GalleryUnlock({ orgSlug, collectionSlug, organizationName }: { orgSlug: string; collectionSlug: string; organizationName: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(unlockGalleryAction.bind(null, orgSlug, collectionSlug), {});
  return (
    <section aria-labelledby="senha" className="mx-auto max-w-md rounded-nf-lg border border-nf-line bg-nf-surface p-5 text-center sm:p-6">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-nf-accent-soft)] text-[var(--color-nf-accent-ink)]">
        <KeyRound size={22} aria-hidden />
      </span>
      <h2 id="senha" className="mt-4 text-lg font-semibold text-nf-text">Galeria completa</h2>
      <p className="mt-1 text-sm text-nf-muted">
        Esta área é para quem contratou o evento. Digite a senha que {organizationName} enviou para ver todas as fotos.
      </p>
      <form action={action} className="mt-5 space-y-3 text-left">
        <label htmlFor="password" className="block text-sm font-medium text-nf-text">Senha</label>
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
        {state.error && <p role="alert" className="rounded-nf bg-nf-danger-soft px-3.5 py-2.5 text-sm text-nf-danger">{state.error}</p>}
        <Button type="submit" className="w-full" disabled={pending}>{pending ? "Conferindo..." : "Ver todas as fotos"}</Button>
      </form>
      <p className="mt-4 text-xs text-nf-subtle">Convidado? Volte à página do evento e encontre suas fotos com uma selfie.</p>
    </section>
  );
}

export function GalleryLockButton({ collectionId }: { collectionId: string }) {
  return (
    <form action={lockGalleryAction.bind(null, collectionId)}>
      <Button type="submit" size="sm" variant="ghost">Sair da galeria</Button>
    </form>
  );
}
