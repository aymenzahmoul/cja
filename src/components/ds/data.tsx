import type { ReactNode } from "react";
import { num } from "@/lib/format";
import { cn } from "./primitives";
import { TONE_CLASSES, type DsTone } from "./tokens";

/* ------------------------------ Graphique barres -------------------------- */

export type Series = { name: string; color: string; values: number[] };

export function BarChart({
  labels,
  series,
  height = 160,
  format = (v: number) => String(v),
  legend = true,
}: {
  labels: string[];
  series: Series[];
  height?: number;
  format?: (v: number) => string;
  legend?: boolean;
}) {
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  return (
    <div>
      <div className="flex items-end gap-2 border-b border-line pb-1" style={{ height }}>
        {labels.map((label, i) => (
          <div key={`${label}-${i}`} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-full w-full items-end justify-center gap-0.5">
              {series.map((s) => (
                <div
                  key={s.name}
                  title={`${s.name} — ${format(s.values[i] ?? 0)}`}
                  className="min-w-[6px] flex-1 rounded-t transition-all"
                  style={{
                    height: `${Math.max(2, ((s.values[i] ?? 0) / max) * 100)}%`,
                    backgroundColor: s.color,
                    maxWidth: series.length > 2 ? "32%" : "48%",
                  }}
                />
              ))}
            </div>
            <span className="text-[9.5px] font-medium capitalize text-muted">{label}</span>
          </div>
        ))}
      </div>
      {legend ? (
        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-muted">
          {series.map((s) => (
            <span key={s.name} className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function Sparkline({ values, stroke = "#0f6d7a", height = 32 }: { values: number[]; stroke?: string; height?: number }) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const points = values
    .map((v, i) => `${(i / Math.max(1, values.length - 1)) * 100},${100 - ((v - min) / span) * 100}`)
    .join(" ");
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full" style={{ height }} aria-hidden="true">
      <polyline points={points} fill="none" stroke={stroke} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
    </svg>
  );
}

export function RankList({
  items,
  empty,
}: {
  items: { id: string | number; label: string; value: number; meta?: ReactNode; href?: string }[];
  empty?: ReactNode;
}) {
  const max = Math.max(...items.map((i) => i.value), 1);
  if (!items.length) return <div className="py-4 text-center text-[12px] text-muted">{empty ?? "Aucune donnée."}</div>;
  return (
    <ul className="divide-y divide-line">
      {items.map((item, idx) => (
        <li key={item.id} className="px-1 py-2.5">
          <div className="flex items-center justify-between gap-2 text-[12px]">
            <span className="flex min-w-0 items-center gap-1.5 font-medium">
              <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-canvas text-[9px] text-muted">{idx + 1}</span>
              <span className="truncate">{item.label}</span>
            </span>
            <span className="whitespace-nowrap font-semibold tabular-nums">{item.value.toLocaleString("fr-FR", { minimumFractionDigits: 3 })}</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-petrol" style={{ width: `${(item.value / max) * 100}%` }} />
          </div>
          {item.meta ? <div className="mt-1 text-[10.5px] text-muted">{item.meta}</div> : null}
        </li>
      ))}
    </ul>
  );
}

export function Donut({
  segments,
  total,
  label,
  size = 132,
}: {
  segments: { name: string; value: number; color: string }[];
  total?: number;
  label?: string;
  size?: number;
}) {
  const sum = (total ?? segments.reduce((s, x) => s + x.value, 0)) || 1;
  let offset = 0;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="flex flex-wrap items-center gap-4">
      <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label={label}>
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#e0e7ed" strokeWidth="12" />
        {segments.map((s) => {
          const length = (s.value / sum) * circumference;
          const el = (
            <circle
              key={s.name}
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke={s.color}
              strokeWidth="12"
              strokeDasharray={`${length} ${circumference - length}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 50 50)"
            />
          );
          offset += length;
          return el;
        })}
      </svg>
      <ul className="space-y-1 text-[11.5px]">
        {segments.map((s) => (
          <li key={s.name} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: s.color }} />
            <span className="text-muted">{s.name}</span>
            <span className="font-semibold tabular-nums">{((s.value / sum) * 100).toFixed(0)} %</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DeltaBadge({ value, suffix = "%" }: { value: number; suffix?: string }) {
  const positive = value >= 0;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[10px] font-semibold",
        positive ? "bg-success-50 text-success-700" : "bg-danger-50 text-danger-700",
      )}
    >
      {positive ? "▲" : "▼"} {Math.abs(value).toFixed(1)}
      {suffix}
    </span>
  );
}

export function Gauge({ value, max, tone = "teal", label }: { value: number; max: number; tone?: DsTone; label?: string }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (num(value) / num(max)) * 100)) : 0;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-[11px]">
        <span className="text-muted">{label}</span>
        <span className="font-semibold">{pct.toFixed(0)} %</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-line">
        <div className={cn("h-full rounded-full", TONE_CLASSES[tone].bar)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
