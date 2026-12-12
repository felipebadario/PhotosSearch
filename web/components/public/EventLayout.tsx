import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { AtSign, CalendarDays, Globe, KeyRound, Mail, MapPin, MessageCircle } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { Avatar } from "@/components/ui/Avatar";
import { accentOf, websiteLabel, whatsappLink } from "@/lib/brand";
import type { EventPageData } from "@/lib/server/event-page";

const fmt = (d: Date) => d.toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });

export function eventDateLabel(start: Date | null, end: Date | null) {
  if (!start) return null;
  if (!end || fmt(start) === fmt(end)) return fmt(start);
  return `${fmt(start)} a ${fmt(end)}`;
}

/** A cor escolhida pelo fotógrafo troca o destaque da página inteira (botões, links, foco). */
export function accentStyle(key: string): CSSProperties {
  const a = accentOf(key);
  return {
    "--color-nf-accent": a.color,
    "--color-nf-accent-hover": a.ink,
    "--color-nf-accent-soft": a.soft,
    "--color-nf-accent-ink": a.ink,
  } as CSSProperties;
}

type Brand = EventPageData["brand"];

export function BrandMark({ name, brand, size = 40 }: { name: string; brand: Brand; size?: number }) {
  if (brand?.logo) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={brand.logo} alt={name} style={{ height: size, maxWidth: size * 4 }} className="w-auto object-contain" />;
  }
  return <Avatar name={name} size={size} />;
}

/**
 * Página exclusiva de um acervo ou evento: capa grande com o nome, a área principal
 * (busca por selfie ou galeria completa) e o cartão do fotógrafo com os contatos.
 */
export function EventLayout({ data, base, children, compactHero = false }: { data: EventPageData; base: string; children: ReactNode; compactHero?: boolean }) {
  const { c, page, cover, brand } = data;
  const date = c.kind === "event" ? eventDateLabel(c.startsAt, c.endsAt) : null;
  const open = c.state === "open";

  return (
    <div style={accentStyle(page.accent)} className="flex min-h-screen flex-col">
      <header className="relative">
        <div
          className={
            cover
              ? `relative flex flex-col overflow-hidden ${compactHero ? "min-h-[220px] sm:min-h-[260px]" : "min-h-[380px] sm:min-h-[480px]"}`
              : `flex flex-col bg-[var(--color-nf-accent-soft)] ${compactHero ? "min-h-[200px]" : "min-h-[280px] sm:min-h-[320px]"}`
          }
        >
          {cover && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cover} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-black/10" aria-hidden />
            </>
          )}
          <div className="relative mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-4 pt-4 sm:px-6">
            <Link href={base} className={`flex items-center gap-2.5 rounded-nf px-2 py-1.5 ${cover ? "bg-white/90 backdrop-blur" : ""}`}>
              <BrandMark name={c.organizationName} brand={brand} size={32} />
              {!brand?.logo && <span className="text-sm font-medium text-nf-text">{c.organizationName}</span>}
            </Link>
            {open && page.galleryEnabled && !compactHero && (
              <Link
                href={`${base}/galeria`}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ${cover ? "bg-white/90 text-nf-text backdrop-blur hover:bg-white" : "bg-nf-surface text-nf-text hover:bg-white"}`}
              >
                <KeyRound size={13} aria-hidden /> Galeria completa
              </Link>
            )}
          </div>
          <div className={`relative mx-auto mt-auto w-full max-w-5xl px-4 sm:px-6 ${compactHero ? "pb-6 pt-8" : "pb-10 pt-16"}`}>
            <h1 className={`text-balance text-3xl font-semibold tracking-tight sm:text-5xl ${cover ? "text-white" : "text-nf-text"}`}>{c.name}</h1>
            {(date || page.location) && (
              <p className={`mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm sm:text-[15px] ${cover ? "text-white/90" : "text-nf-muted"}`}>
                {date && <span className="inline-flex items-center gap-1.5"><CalendarDays size={15} aria-hidden /> {date}</span>}
                {page.location && <span className="inline-flex items-center gap-1.5"><MapPin size={15} aria-hidden /> {page.location}</span>}
              </p>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto w-full max-w-5xl flex-1 px-4 pb-10 sm:px-6">
        {!compactHero && (page.welcome || c.description) && (
          <p className="mx-auto mt-8 max-w-2xl whitespace-pre-line text-pretty text-center text-[15px] leading-relaxed text-nf-muted sm:text-base">
            {page.welcome ?? c.description}
          </p>
        )}
        <main className="mt-8">{children}</main>
        <PhotographerCard name={c.organizationName} brand={brand} contextName={c.name} />
      </div>

      <footer className="flex items-center justify-center gap-2 pb-8 text-xs text-nf-subtle">
        <LogoMark size={18} /> Fotos organizadas com NossaFoto
      </footer>
    </div>
  );
}

export function PhotographerCard({ name, brand, contextName, label = "Fotos por" }: { name: string; brand: Brand; contextName?: string; label?: string }) {
  const links = [
    brand?.whatsapp && { href: whatsappLink(brand.whatsapp, contextName ? `Olá! Vi as fotos de ${contextName}.` : "Olá! Vim pela sua página no NossaFoto."), label: "WhatsApp", icon: <MessageCircle size={15} aria-hidden /> },
    brand?.instagram && { href: `https://instagram.com/${brand.instagram}`, label: `@${brand.instagram}`, icon: <AtSign size={15} aria-hidden /> },
    brand?.website && { href: brand.website, label: websiteLabel(brand.website), icon: <Globe size={15} aria-hidden /> },
    brand?.email && { href: `mailto:${brand.email}`, label: "E-mail", icon: <Mail size={15} aria-hidden /> },
  ].filter(Boolean) as { href: string; label: string; icon: ReactNode }[];

  return (
    <section aria-label="Quem fotografou" className="mx-auto mt-12 max-w-2xl rounded-nf-lg border border-nf-line bg-nf-surface p-5 text-center sm:p-6">
      <div className="flex justify-center"><BrandMark name={name} brand={brand} size={48} /></div>
      <p className="mt-3 text-xs font-medium uppercase tracking-wide text-[var(--color-nf-accent-ink)]">{label}</p>
      <p className="text-lg font-semibold text-nf-text">{name}</p>
      {brand?.tagline && <p className="mt-1 text-sm text-nf-muted">{brand.tagline}</p>}
      {links.length > 0 && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-nf-line px-3.5 text-sm text-nf-text transition-colors hover:border-[var(--color-nf-accent)] hover:text-[var(--color-nf-accent-ink)]"
            >
              {l.icon} {l.label}
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
