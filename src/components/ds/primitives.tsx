import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { STATUS_LABELS, STATUS_TONES, amount, type Tone } from "@/lib/format";
import { ICONS, TONE_CLASSES, type IconName } from "./tokens";

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/* --------------------------------- Icônes -------------------------------- */

export function Icon({ name, className = "h-4 w-4" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("shrink-0 fill-current", className)}>
      <path d={ICONS[name]} />
    </svg>
  );
}

/* --------------------------------- Boutons ------------------------------- */

type ButtonVariant = "primary" | "dark" | "accent" | "outline" | "ghost" | "danger" | "success";
type ButtonSize = "sm" | "md" | "lg";

const VARIANT: Record<ButtonVariant, string> = {
  primary: "btn-primary",
  dark: "btn-dark",
  accent: "btn-accent",
  outline: "btn-outline",
  ghost: "btn-ghost",
  danger: "btn-danger",
  success: "btn-success",
};
const SIZE: Record<ButtonSize, string> = { sm: "btn-sm", md: "", lg: "btn-lg" };

export type ButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  iconRight?: IconName;
  block?: boolean;
  children?: ReactNode;
  className?: string;
  href?: string;
  target?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>;

export function Button({
  variant = "primary",
  size = "md",
  icon,
  iconRight,
  block,
  children,
  className,
  href,
  target,
  ...rest
}: ButtonProps) {
  const classes = cn("btn", VARIANT[variant], SIZE[size], block && "btn-block", className);
  const content = (
    <>
      {icon ? <Icon name={icon} className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} /> : null}
      {children}
      {iconRight ? <Icon name={iconRight} className="h-3.5 w-3.5" /> : null}
    </>
  );
  if (href) {
    return (
      <Link href={href} target={target} className={classes}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" className={classes} {...rest}>
      {content}
    </button>
  );
}

export function IconButton({
  name,
  label,
  className,
  ...rest
}: { name: IconName; label: string } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-line bg-white text-muted transition hover:border-petrol hover:text-petrol",
        className,
      )}
      {...rest}
    >
      <Icon name={name} />
    </button>
  );
}

/* ------------------------------- Formulaire ------------------------------ */

export function Field({
  label,
  children,
  hint,
  error,
  required,
  className,
  htmlFor,
}: {
  label: string;
  children: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  required?: boolean;
  className?: string;
  htmlFor?: string;
}) {
  return (
    <div className={cn("field block", className)}>
      <label className="label" htmlFor={htmlFor}>
        {label}
        {required ? <span className="ml-0.5 text-danger-600">*</span> : null}
      </label>
      {children}
      {error ? <span className="field-error">{error}</span> : hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}

export function Input({ className, invalid, ...rest }: { invalid?: boolean } & InputHTMLAttributes<HTMLInputElement>) {
  return <input aria-invalid={invalid || undefined} className={cn("input", className)} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("input", className)} {...rest} />;
}

export function Select({
  options,
  children,
  className,
  ...rest
}: { options?: { value: string | number; label: string }[] } & SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn("input", className)} {...rest}>
      {children ??
        options?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
    </select>
  );
}

export function Checkbox({ label, className, ...rest }: { label?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cn("inline-flex cursor-pointer items-center gap-2 text-[12px] text-ink", className)}>
      <input type="checkbox" className="check" {...rest} />
      {label}
    </label>
  );
}

export function Switch({ label, ...rest }: { label: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2.5 text-[12px] text-ink">
      <span className="relative inline-flex">
        <input type="checkbox" className="peer sr-only" {...rest} />
        <span className="h-5 w-9 rounded-full bg-line transition peer-checked:bg-petrol peer-focus-visible:ring-2 peer-focus-visible:ring-petrol/40" />
        <span className="pointer-events-none absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition peer-checked:translate-x-4" />
      </span>
      {label}
    </label>
  );
}

/* --------------------------------- Badges -------------------------------- */

export function Badge({ children, tone = "slate", dot }: { children: ReactNode; tone?: Tone; dot?: boolean }) {
  return (
    <span className={cn("badge", TONE_CLASSES[tone].badge)}>
      {dot ? <span className={cn("dot", TONE_CLASSES[tone].dot)} /> : null}
      {children}
    </span>
  );
}

export function StatusBadge({ statut, label }: { statut: string; label?: string }) {
  const tone = (STATUS_TONES[statut] ?? "slate") as Tone;
  return (
    <Badge tone={tone} dot>
      {label ?? STATUS_LABELS[statut] ?? statut}
    </Badge>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <span className="kbd">{children}</span>;
}

export function Avatar({ initials, name, tone = "teal" }: { initials: string; name?: string; tone?: Tone }) {
  return (
    <span
      title={name}
      className={cn("inline-flex h-7 w-7 items-center justify-center rounded-full text-[10.5px] font-bold", TONE_CLASSES[tone].soft, TONE_CLASSES[tone].text)}
    >
      {initials}
    </span>
  );
}

export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="tooltip-host relative inline-flex">
      {children}
      <span role="tooltip" className="tooltip">
        {label}
      </span>
    </span>
  );
}

/* -------------------------------- Surfaces ------------------------------- */

export function Card({
  title,
  subtitle,
  action,
  children,
  className,
  bodyClassName = "card-body",
  footer,
  id,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  footer?: ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className={cn("card", className)}>
      {title ? (
        <CardHeader title={title} subtitle={subtitle} action={action} />
      ) : null}
      <div className={bodyClassName}>{children}</div>
      {footer ? <div className="card-footer">{footer}</div> : null}
    </section>
  );
}

export function CardHeader({ title, subtitle, action }: { title: ReactNode; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="card-head">
      <div>
        <h2 className="card-title">{title}</h2>
        {subtitle ? <p className="mt-0.5 text-[12px] text-muted">{subtitle}</p> : null}
      </div>
      {action ? <div className="flex flex-wrap items-center gap-2">{action}</div> : null}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow ? <div className="eyebrow mb-1">{eyebrow}</div> : null}
        <h1 className="page-title">{title}</h1>
        {subtitle ? <p className="page-sub max-w-3xl">{subtitle}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}

export function Stat({
  label,
  value,
  suffix,
  hint,
  tone = "teal",
  icon,
}: {
  label: string;
  value: string;
  suffix?: string;
  hint?: ReactNode;
  tone?: Tone;
  icon?: ReactNode;
}) {
  return (
    <div className="card px-4 py-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">{label}</div>
        <span className={cn("flex h-7 w-7 items-center justify-center rounded-md text-[12px] font-semibold", TONE_CLASSES[tone].soft, TONE_CLASSES[tone].text)}>
          {icon ?? "•"}
        </span>
      </div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span className="kpi-value">{value}</span>
        {suffix ? <span className="text-[11px] font-semibold text-muted">{suffix}</span> : null}
      </div>
      {hint ? <div className="mt-1 text-[11px] text-muted">{hint}</div> : null}
    </div>
  );
}

export function Progress({ value, max, tone = "teal" }: { value: number; max: number; tone?: Tone }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div
      className="h-1.5 w-full overflow-hidden rounded-full bg-line"
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={cn("h-full rounded-full transition-all", TONE_CLASSES[tone].bar)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Money({ value, bold = false, currency = true }: { value: unknown; bold?: boolean; currency?: boolean }) {
  return (
    <span className={cn("tabular-nums", bold && "font-semibold")}>
      {amount(value)}
      {currency ? <span className="ml-1 text-[10px] text-muted">TND</span> : null}
    </span>
  );
}

export function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line/60 py-1.5 text-[12.5px] last:border-0">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium text-ink">{value ?? "—"}</span>
    </div>
  );
}

export function Empty({ children, title, action }: { children: ReactNode; title?: string; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-line px-4 py-8 text-center">
      <div className="mx-auto mb-2 flex h-9 w-9 items-center justify-center rounded-full bg-canvas text-muted">
        <Icon name="info" />
      </div>
      {title ? <div className="text-[12.5px] font-semibold text-ink">{title}</div> : null}
      <div className="text-[12px] text-muted">{children}</div>
      {action ? <div className="mt-3 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton h-4 w-full", className)} />;
}

/* ------------------------------- Navigation ------------------------------ */

export function Tabs({ items }: { items: { href: string; label: string; active: boolean; count?: number }[] }) {
  return (
    <div className="ds-tabs no-print mb-4">
      {items.map((t) => (
        <Link key={t.href} href={t.href} className={cn("ds-tab", t.active && "ds-tab-active")} aria-current={t.active ? "page" : undefined}>
          {t.label}
          {typeof t.count === "number" ? (
            <span className={cn("ml-1.5 rounded px-1 text-[10px]", t.active ? "bg-white/20" : "bg-canvas")}>{t.count}</span>
          ) : null}
        </Link>
      ))}
    </div>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Fil d'Ariane" className="ds-breadcrumb mb-3">
      {items.map((item, i) => (
        <span key={`${item.label}-${i}`} className="flex items-center gap-1.5">
          {i > 0 ? <Icon name="chevron" className="h-3 w-3 opacity-50" /> : null}
          {item.href ? (
            <Link href={item.href} className="hover:text-petrol hover:underline">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-ink">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function Steps({ items }: { items: { label: string; state: "done" | "current" | "todo" }[] }) {
  return (
    <ol className="flex flex-wrap items-center gap-2">
      {items.map((s, i) => (
        <li key={s.label} className="ds-step">
          <span
            className={cn(
              "flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold",
              s.state === "done" && "bg-success-500 text-white",
              s.state === "current" && "bg-petrol text-white",
              s.state === "todo" && "border border-line bg-white text-muted",
            )}
          >
            {s.state === "done" ? "✓" : i + 1}
          </span>
          <span className={s.state === "todo" ? "text-muted" : "text-ink"}>{s.label}</span>
          {i < items.length - 1 ? <span className="mx-1 h-px w-6 bg-line" /> : null}
        </li>
      ))}
    </ol>
  );
}

export function Pagination({ page, pages, baseHref }: { page: number; pages: number; baseHref: string }) {
  const join = (p: number) => `${baseHref}${baseHref.includes("?") ? "&" : "?"}page=${p}`;
  return (
    <div className="flex items-center gap-1 text-[11.5px]">
      <Link href={join(Math.max(1, page - 1))} className={cn("btn btn-outline btn-sm", page <= 1 && "pointer-events-none opacity-50")}>
        Précédent
      </Link>
      {Array.from({ length: Math.min(pages, 6) }, (_, i) => i + 1).map((p) => (
        <Link key={p} href={join(p)} className={cn("btn btn-sm", p === page ? "btn-dark" : "btn-ghost")}>
          {p}
        </Link>
      ))}
      <Link href={join(Math.min(pages, page + 1))} className={cn("btn btn-outline btn-sm", page >= pages && "pointer-events-none opacity-50")}>
        Suivant
      </Link>
    </div>
  );
}

export function Alert({ children, tone = "amber", title }: { children: ReactNode; tone?: Tone; title?: string }) {
  return (
    <div className={cn("rounded-lg border px-3 py-2 text-[12px]", TONE_CLASSES[tone].badge)} role="status">
      {title ? <div className="mb-0.5 font-semibold">{title}</div> : null}
      {children}
    </div>
  );
}
