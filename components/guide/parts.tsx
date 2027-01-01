'use client'

import { useId, useState, type ReactNode } from 'react'
import { STATUS_WORD, shortName, type Judged, type Status } from '@/lib/buying-guide'
import VehicleBadge from '../VehicleBadge'

const ICON: Record<Status, string> = { ok: '✓', tight: '~', no: '✕', est: '≈', ask: '?', unk: '?' }

export function StatusTag({ status, children }: { status: Status; children?: ReactNode }) {
  return (
    <span className={`bg-status bg-status--${status}`}>
      <span aria-hidden="true">{ICON[status]}</span>
      {children ?? STATUS_WORD[status]}
    </span>
  )
}

/** "2 dealbreakers", "1 tight spot" or "All clear" for one car. */
export function TallyTag({ tally, open }: { tally: Pick<Judged, 'dealbreakers' | 'tight'>; open: boolean }) {
  const { dealbreakers, tight } = tally
  if (dealbreakers) return <StatusTag status="no">{dealbreakers} {dealbreakers === 1 ? 'dealbreaker' : 'dealbreakers'}</StatusTag>
  if (tight) return <StatusTag status="tight">{tight} {tight === 1 ? 'tight spot' : 'tight spots'}</StatusTag>
  return <StatusTag status="ok">{open ? 'Clear so far' : 'All clear'}</StatusTag>
}

export const ShortBadge = ({ vehicle }: { vehicle: string }) => <VehicleBadge vehicle={vehicle} label={shortName(vehicle)} />

export function Panel({ title, note, children, className = '' }: { title: string; note?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`bg-card ${className}`}>
      <div>
        <h2 className="bg-h2">{title}</h2>
        {note && <p className="bg-note">{note}</p>}
      </div>
      {children}
    </section>
  )
}

export function StepHead({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="bg-head">
      <h1 className="page-title" tabIndex={-1}>{title}</h1>
      <p className="page-desc">{children}</p>
    </div>
  )
}

interface PillsProps<T> { label: string; hideLabel?: boolean; options: readonly { value: T; label: string }[]; value: T; onPick: (v: T) => void }

export function Pills<T extends string | number | boolean>({ label, hideLabel, options, value, onPick }: PillsProps<T>) {
  const id = useId()
  return (
    <div className="bg-question" role="group" aria-labelledby={id}>
      <div id={id} className={hideLabel ? 'sr-only' : 'bg-label'}>{label}</div>
      <div className="sd-pills">
        {options.map((o) => (
          <button key={String(o.value)} type="button" aria-pressed={o.value === value}
            className={`sd-pill${o.value === value ? ' sd-pill--on' : ''}`} onClick={() => onPick(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

interface SliderProps { label: string; value: number; text: string; range: readonly [number, number, number]; onSet: (v: number) => void }

export function Slider({ label, value, text, range: [min, max, step], onSet }: SliderProps) {
  const id = useId()
  return (
    <div className="bg-question bg-question--slider">
      <div className="bg-slider-head">
        <label htmlFor={id} className="bg-label">{label}</label>
        <span className="bg-mono">{text}</span>
      </div>
      <input id={id} type="range" className="bg-range" min={min} max={max} step={step} value={value} aria-valuetext={text}
        onChange={(e) => onSet(Number(e.target.value))} />
    </div>
  )
}

/** A dollar amount kept as typed, so a blank stays different from 0. */
export function MoneyInput({ label, name, value, onSet }: { label: string; name: string; value: string; onSet: (v: string) => void }) {
  const id = useId()
  return (
    <label className="bg-money" htmlFor={id}>
      <span><span className="sr-only">{name}: </span>{label}</span>
      <input id={id} type="number" inputMode="decimal" min={0} placeholder="$" className="bg-input" value={value} onChange={(e) => onSet(e.target.value)} />
    </label>
  )
}

/** A rate the shopper can clear and retype; an empty or invalid box falls back when they leave it. */
export function RateInput({ label, value, note, onSet }: { label: string; value: number; note: ReactNode; onSet: (v: number) => void }) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <div className="bg-question">
      <label htmlFor={id} className="bg-label">{label}</label>
      <input id={id} type="number" inputMode="decimal" min={0} max={30} step={0.05} className="bg-input" value={draft ?? String(value)}
        onChange={(e) => {
          setDraft(e.target.value)
          const n = Number(e.target.value)
          if (e.target.value.trim() !== '' && n >= 0 && n <= 30) onSet(n)
        }}
        onBlur={() => setDraft(null)} />
      <p className="bg-note">{note}</p>
    </div>
  )
}

export interface BarRow { id: string; vehicle: string; amount: number | null; value: string; status: Status }

/** Where a limit's label sits: over its line, but never past the edge of the chart */
export const labelAt = (left: string) => ({ left: `clamp(48px, ${left}, calc(100% - 48px))` })

/** One bar per car against a labelled limit. Every value is also written out. */
export function LimitBars({ rows, max, limit }: { rows: BarRow[]; max: number; limit?: { at: number; label: string } }) {
  const pc = (n: number) => `${Math.min(100, (n / max) * 100)}%`
  return (
    <div className="bg-bars">
      {limit && (
        <div className="bg-bar bg-bar--limit" aria-hidden="true">
          <div className="bg-limit"><span style={labelAt(pc(limit.at))}>{limit.label}</span></div>
        </div>
      )}
      {rows.map((r) => (
        <div key={r.id} className="bg-bar">
          <ShortBadge vehicle={r.vehicle} />
          <div className="bg-track" aria-hidden="true">
            {r.amount !== null && <div className="bg-fill" style={{ width: pc(r.amount) }} />}
            {limit && <div className="bg-mark" style={{ left: pc(limit.at) }} />}
          </div>
          <span className="bg-bar-value">{r.value}</span>
          <StatusTag status={r.status} />
        </div>
      ))}
    </div>
  )
}

export const Source = ({ source }: { source: { label: string; url: string } }) => (
  <a href={source.url} target="_blank" rel="noopener noreferrer" className="bg-source">{source.label}</a>
)
