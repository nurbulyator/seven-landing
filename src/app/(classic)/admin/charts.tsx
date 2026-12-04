"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { formatNumber } from "./types";

/**
 * The panel's three charts, drawn as SVG: a single-series area over time, a
 * donut of parts of a whole, and a list of bars for rankings. Colours come from
 * the `--cms-chart-*` tokens, which are validated for both themes; text stays
 * in the text colours. Each chart has a table or a list behind it for screen
 * readers.
 */

/** Rounded steps for an axis: 0 and up to five even ticks covering the maximum. */
function niceTicks(max: number, count = 4): number[] {
  if (max <= 0) return [0, 1];
  const raw = max / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * magnitude).find((candidate) => candidate >= raw) ?? raw;
  const ticks: number[] = [];
  for (let value = 0; value <= max + step * 0.001; value += step) ticks.push(Math.round(value * 100) / 100);
  if (ticks[ticks.length - 1] < max) ticks.push(ticks[ticks.length - 1] + step);
  return ticks;
}

const compact = (value: number) => (value >= 10_000 ? `${formatNumber(Math.round(value / 1000))} тыс.` : formatNumber(value));

/** Width of the element, kept up to date; 0 until it is measured. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

export type SeriesPoint = { key: string; label: string; value: number };

/**
 * One measure over time. A crosshair follows the pointer — or the arrow keys,
 * once the chart has focus — and the tooltip names the day and the value.
 */
export function AreaChart({ points, unit, height = 240, label }: {
  points: readonly SeriesPoint[];
  /** «визит», «визита», «визитов» for the tooltip. */
  unit: (value: number) => string;
  height?: number;
  label: string;
}) {
  const [box, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const gradient = useId();
  const pad = { top: 16, right: 12, bottom: 28, left: 48 };
  const max = Math.max(0, ...points.map((point) => point.value));
  const ticks = useMemo(() => niceTicks(max), [max]);
  const top = ticks[ticks.length - 1] || 1;
  const plotWidth = Math.max(0, width - pad.left - pad.right);
  const plotHeight = height - pad.top - pad.bottom;
  const x = (index: number) => pad.left + (points.length > 1 ? (index / (points.length - 1)) * plotWidth : plotWidth / 2);
  const y = (value: number) => pad.top + plotHeight - (value / top) * plotHeight;

  const line = points.map((point, index) => `${index ? "L" : "M"}${x(index).toFixed(1)},${y(point.value).toFixed(1)}`).join(" ");
  const area = points.length ? `${line} L${x(points.length - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z` : "";
  // About one label per 90px, always the first and the last day.
  const every = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(plotWidth / 90))));
  const xLabels = points.map((point, index) => ({ index, label: point.label })).filter(({ index }) => index % every === 0 || index === points.length - 1)
    .filter((item, position, list) => position === list.length - 1 || list[list.length - 1].index - item.index >= every * 0.6);

  const pick = (event: PointerEvent<SVGRectElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left) / Math.max(1, rect.width);
    setActive(Math.max(0, Math.min(points.length - 1, Math.round(ratio * (points.length - 1)))));
  };
  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!points.length) return;
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const step = event.key === "ArrowRight" ? 1 : -1;
      setActive((current) => Math.max(0, Math.min(points.length - 1, (current ?? (step > 0 ? -1 : points.length)) + step)));
    } else if (event.key === "Escape") setActive(null);
  };
  const point = active === null ? null : points[active];

  return (
    <div className="cms-chart" ref={box} style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} role="img" aria-label={label} tabIndex={0} onKeyDown={onKey} onBlur={() => setActive(null)}>
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--cms-chart-1)" stopOpacity="0.28" />
              <stop offset="100%" stopColor="var(--cms-chart-1)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((tick) => (
            <g key={tick} className="cms-chart__grid">
              <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} />
              <text x={pad.left - 10} y={y(tick)} dy="0.32em" textAnchor="end">{compact(tick)}</text>
            </g>
          ))}
          {xLabels.map(({ index, label: text }) => (
            <text key={index} className="cms-chart__x" x={x(index)} y={height - 8} textAnchor={index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"}>{text}</text>
          ))}
          {area && <path d={area} fill={`url(#${gradient})`} />}
          {line && <path d={line} className="cms-chart__line" />}
          {point && active !== null && (
            <g className="cms-chart__cursor">
              <line x1={x(active)} x2={x(active)} y1={pad.top} y2={y(0)} />
              <circle cx={x(active)} cy={y(point.value)} r={5} />
            </g>
          )}
          <rect x={pad.left} y={pad.top} width={plotWidth} height={plotHeight} fill="transparent" onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setActive(null)} />
        </svg>
      )}
      {point && active !== null && (
        <div className="cms-chart__tooltip" style={{ left: Math.min(Math.max(x(active), 70), width - 70), top: Math.max(y(point.value) - 12, 0) }} aria-hidden="true">
          <span>{point.label}</span>
          <b>{formatNumber(point.value)} {unit(point.value)}</b>
        </div>
      )}
      {/* In a box: a table never shrinks below its rows, so `sr-only` on the
          table itself left a column of invisible rows that lengthened the page. */}
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <tbody>{points.map((item) => <tr key={item.key}><th scope="row">{item.label}</th><td>{formatNumber(item.value)}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

export type DonutSegment = { key: string; label: string; value: number; color: string };

/**
 * Parts of a whole. The middle holds the total, or the hovered part; the
 * legend beside it names every part with its share, so colour is never the
 * only cue.
 */
export function Donut({ segments, total, caption, label }: { segments: readonly DonutSegment[]; total: number; caption: string; label: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const size = 160;
  const stroke = 22;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const sum = segments.reduce((acc, segment) => acc + segment.value, 0);
  // A 2px gap of surface between neighbouring parts, unless one part is the whole.
  const parts = segments.filter((segment) => segment.value > 0);
  const gap = parts.length > 1 ? 2 : 0;
  const lengths = parts.map((segment) => (sum ? (segment.value / sum) * circumference : 0));
  const arcs = parts.map((segment, index) => ({
    ...segment,
    dash: Math.max(0, lengths[index] - gap),
    offset: lengths.slice(0, index).reduce((total, length) => total + length, 0),
  }));
  const focused = hover ? segments.find((segment) => segment.key === hover) : null;
  const share = (value: number) => (sum ? Math.round((value / sum) * 100) : 0);

  return (
    <div className="cms-donut">
      <div className="cms-donut__ring">
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--cms-surface-2)" strokeWidth={stroke} />
          {arcs.map((arc) => (
            <circle
              key={arc.key}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={arc.color}
              strokeWidth={hover === arc.key ? stroke + 4 : stroke}
              strokeDasharray={`${arc.dash} ${circumference - arc.dash}`}
              strokeDashoffset={-arc.offset}
              transform={`rotate(-90 ${size / 2} ${size / 2})`}
              onPointerEnter={() => setHover(arc.key)}
              onPointerLeave={() => setHover(null)}
            />
          ))}
        </svg>
        <div className="cms-donut__center" aria-hidden="true">
          <b>{formatNumber(focused ? focused.value : total)}</b>
          <span>{focused ? focused.label.toLowerCase() : caption}</span>
        </div>
      </div>
      <ul className="cms-donut__legend">
        {segments.map((segment) => (
          <li key={segment.key} onPointerEnter={() => setHover(segment.key)} onPointerLeave={() => setHover(null)} className={hover === segment.key ? "active" : ""}>
            <i style={{ background: segment.color }} aria-hidden="true" />
            <span>{segment.label}</span>
            <b>{formatNumber(segment.value)}</b>
            <small>{share(segment.value)}%</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A ranking: one bar per row, its length relative to the first. */
export function BarList({ rows, label, empty }: { rows: readonly { key: string; label: string; value: number; hint?: string }[]; label: string; empty?: string }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  if (!rows.length) return <p className="cms-muted">{empty ?? "Нет данных за период"}</p>;
  return (
    <ol className="cms-barlist" aria-label={label}>
      {rows.map((row) => (
        <li key={row.key} title={`${row.hint ?? row.label}: ${formatNumber(row.value)}`}>
          <div className="cms-barlist__bar" style={{ width: `${Math.max(2, (row.value / max) * 100)}%` }} aria-hidden="true" />
          <span>{row.label}</span>
          <b>{formatNumber(row.value)}</b>
        </li>
      ))}
    </ol>
  );
}
