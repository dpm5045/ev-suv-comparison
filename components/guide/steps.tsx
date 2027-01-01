'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  CARGO, CAR_SEAT_COUNTS, CHARGER_SOURCE, COMPARISON_MPG, ENERGY_SOURCE, GARAGE_DOORS, LEASE_TERMS, LIMITS, LOAN_RATE_SOURCE, LOAN_TERMS, OVERNIGHT_HOURS, PEOPLE, RACK_LIMITS,
  TAX_CREDIT_SOURCE, THIRD_ROW, TOW_NEEDS, betterVersion, carSeats, checkLabel, checklists, concerns, flips, garageFit, gasPerMonth, highlights, leaseKey, moneyAnswers,
  plugText, quoteKey, relevantChecks, shortName, tooSlowAtHome, typedAmount, usd,
  type Answers, type CostCheck, type GuidePool, type GuideSettings, type Judged, type Verdict,
} from '@/lib/buying-guide'
import { carSeatFindings, carSeatTest, relatedTest } from '@/lib/car-seats'
import { MIRROR_ALLOWANCE_IN, MIRROR_WIDTHS } from '@/lib/mirror-widths'
import type { DetailRow } from '@/lib/data'
import { budgetBuckets, budgetPrice } from '@/lib/selection'
import { PREFERENCE_OPTIONS } from '@/lib/speed-dating'
import { chartColor } from '@/lib/vehicle-theme'
import { toSlug } from '@/lib/slugs'
import { useIsLightTheme } from '../useIsLightTheme'
import VehicleBadge from '../VehicleBadge'
import { setAnswers, toggleDone } from './store'
import { LimitBars, MoneyInput, Panel, Pills, RateInput, ShortBadge, Slider, Source, StatusTag, StepHead, TallyTag, labelAt } from './parts'

export interface StepProps {
  settings: GuideSettings
  pool: GuidePool
  rows: DetailRow[]
  answers: Answers
  verdict: Verdict
  done: Record<string, boolean>
  setCars: (rows: DetailRow[]) => void
  /** A new search picks three new cars, unless given the ones to keep */
  setSettings: (s: GuideSettings, keep?: DetailRow[]) => void
  homeHref: string
  href: (step: number) => string
}

const fmt = (n: number) => n.toLocaleString('en-US')
const k = (n: number) => `$${Math.round(n / 1000)}k`
const COUNT = ['None', 'One', 'Two', 'Three']
/** "all three", "both" or "it" */
const allOf = (n: number) => (n === 3 ? 'all three' : n === 2 ? 'both' : 'it')

function priceText(r: DetailRow, s: GuideSettings): string {
  if (s.condition === 'new') return typeof r.msrp === 'number' ? usd(r.msrp) : 'TBD'
  return r.preowned_low === null || r.preowned_high === null ? 'TBD' : r.preowned_low === r.preowned_high ? k(r.preowned_low) : `${k(r.preowned_low)}–${k(r.preowned_high)}`
}
const configText = (r: DetailRow) => `${r.year} ${r.trim} · ${r.seats} seats`
const sentence = (parts: string[]) => {
  const s = parts.join(', and ')
  return s ? `${s[0].toUpperCase()}${s.slice(1)}.` : ''
}

/* ── 1. Your three ── */

export function YourThree({ settings, pool, rows, setCars, setSettings, homeHref }: StepProps) {
  const isNew = settings.condition === 'new'
  const picks = [settings.pref1, settings.pref2].filter(Boolean).map((p) => PREFERENCE_OPTIONS.find((o) => o.id === p)?.label.toLowerCase() ?? p)
  const replace = (slot: number, r: DetailRow | undefined) => r && setCars(rows.map((x, i) => (i === slot ? r : x)))
  const setCondition = (condition: GuideSettings['condition']) => {
    if (condition === settings.condition) return
    const keep = budgetBuckets(condition).some((b) => b.id === settings.budget)
    setSettings({ ...settings, condition, budget: keep ? settings.budget : 'all' })
  }
  return (
    <>
      <StepHead title={rows.length > 1 ? `${COUNT[rows.length]} go in. One comes home.` : 'One match. Is it the one?'}>
        {rows.length > 1 ? 'Your top match, plus backup to keep it honest. ' : 'Only one model fits your search. '}
        {pool.matches.length > rows.length && 'Swap anyone you already know is wrong for you.'}
      </StepHead>
      <div className="bg-search">
        <Pills label="New or pre-owned?" hideLabel value={settings.condition} onPick={setCondition}
          options={[{ value: 'new', label: 'New' }, { value: 'preowned', label: 'Pre-owned' }]} />
        <Pills label="Budget" hideLabel value={settings.budget} onPick={(budget) => budget !== settings.budget && setSettings({ ...settings, budget })}
          options={budgetBuckets(settings.condition).map((b) => ({ value: b.id as string, label: b.label }))} />
        <p className="bg-note">Ranked on {picks.join(', then ')}. <Link href={homeHref} className="bg-inline-link">Change in Speed Dating</Link></p>
      </div>
      <div className="bg-three">
        {rows.map((r, slot) => {
          const rank = pool.matches.find((m) => m.vehicle === r.vehicle)
          const { up, down } = highlights(r, settings.condition)
          const versions = pool.versions.filter((v) => v.vehicle === r.vehicle)
          const pricedOut = pool.pricedOut.filter((v) => v.vehicle === r.vehicle)
          return (
            <article key={r.vehicle} className="bg-card">
              <div className="bg-row bg-row--between">
                <span className="bg-strong-sm">{slot ? 'Backup' : 'Your match'}</span>
                {rank && <span className="bg-note">{rank.row.id === r.id ? '' : 'Another version of '}#{rank.rank} on Speed Dating</span>}
              </div>
              <div className="bg-car-id">
                <VehicleBadge vehicle={r.vehicle} />
                <p className="bg-note">{configText(r)}</p>
                <span className="bg-price">{priceText(r, settings)}</span>
              </div>
              {up.length > 0 && <div><h2 className="bg-h3">What you’ll love</h2><ul className="bg-list bg-list--up">{up.map((t) => <li key={t}>{t}</li>)}</ul></div>}
              {down.length > 0 && <div><h2 className="bg-h3">What might bug you</h2><ul className="bg-list bg-list--down">{down.map((t) => <li key={t}>{t}</li>)}</ul></div>}
              <div className="bg-selects">
                <label>Version
                  <select className="bg-input" value={r.id} onChange={(e) => replace(slot, versions.find((v) => v.id === e.target.value))}>
                    {versions.map((v) => <option key={v.id} value={v.id}>{configText(v)} · {priceText(v, settings)}</option>)}
                  </select>
                </label>
                {pricedOut.length > 0 && (
                  <p className="bg-note">
                    Newer versions are above your price range: {pricedOut.map((v) => `${v.year} from ${(isNew ? usd : k)(budgetPrice(v, settings.condition)!)}`).join(', ')}.{' '}
                    <button type="button" className="bg-link" onClick={() => setSettings({ ...settings, budget: 'all' }, rows)}>Show any price</button>
                  </p>
                )}
                {pool.matches.length > 1 && (
                  <label>Swap for another match
                    <select className="bg-input" value={r.vehicle} onChange={(e) => replace(slot, pool.matches.find((m) => m.vehicle === e.target.value)?.row)}>
                      {pool.matches.map((m) => (
                        <option key={m.vehicle} value={m.vehicle} disabled={m.vehicle !== r.vehicle && rows.some((x) => x.vehicle === m.vehicle)}>{m.vehicle}</option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
            </article>
          )
        })}
      </div>
      <p className="bg-note">{isNew ? 'New prices are the sticker, before destination, tax and fees.' : 'Used prices are the range we see on the market today.'}</p>
    </>
  )
}

/* ── 2. Your life ── */

const CarTopView = () => (
  <svg viewBox="0 0 200 78" preserveAspectRatio="none" aria-hidden="true">
    <rect x="1" y="3" width="198" height="72" rx="20" fill="currentColor" fillOpacity=".28" stroke="currentColor" strokeWidth="2" />
    <path d="M52 13 Q44 39 52 65 L72 59 Q67 39 72 19Z M176 15 Q183 39 176 63 L164 57 Q168 39 164 21Z M78 11 H158 L152 17 H84Z M78 67 H158 L152 61 H84Z" fill="currentColor" fillOpacity=".75" />
  </svg>
)

export function YourLife({ settings, pool, rows, answers: a, verdict, setCars }: StepProps) {
  const w = THIRD_ROW[a.who]
  const g = CARGO[a.stuff]
  const garage = a.depth * 12
  const kids = carSeats(a)
  const scale = Math.max(LIMITS.depth[1] * 12, ...rows.map((r) => r.length_in ?? 0))
  const bar = (key: 'third' | 'cargo', amount: (r: DetailRow) => unknown) => verdict.cars.map(({ row, checks }) => {
    const n = amount(row)
    return { id: row.id, vehicle: row.vehicle, amount: typeof n === 'number' ? n : null, value: checks[key].value, status: checks[key].status }
  })
  return (
    <>
      <StepHead title="Will it fit your life?">Tell us about a normal week. The cars react as you go.</StepHead>
      <div className="bg-two">
        <div className="bg-card bg-questions">
          <Pills label="How many people, most days?" value={a.people} onPick={(people) => setAnswers({ people })} options={PEOPLE.map((n) => ({ value: n as number, label: String(n) }))} />
          <Pills label="Who gets the third row?" value={a.who} onPick={(who) => setAnswers({ who })}
            options={(Object.keys(THIRD_ROW) as Answers['who'][]).map((v) => ({ value: v, label: THIRD_ROW[v].label }))} />
          <Pills label="Rear-facing car seats, infant or toddler" value={kids.rear} onPick={(rear) => setAnswers({ rear, forward: kids.forward })}
            options={CAR_SEAT_COUNTS.filter((n) => n < a.people).map((n) => ({ value: n as number, label: n ? String(n) : 'None' }))} />
          <Pills label="Forward-facing seats and boosters" value={kids.forward} onPick={(forward) => setAnswers({ forward, rear: kids.rear })}
            options={CAR_SEAT_COUNTS.filter((n) => n < a.people - kids.rear).map((n) => ({ value: n as number, label: n ? String(n) : 'None' }))} />
          <Pills label="What has to fit behind it?" value={a.stuff} onPick={(stuff) => setAnswers({ stuff })}
            options={(Object.keys(CARGO) as Answers['stuff'][]).map((v) => ({ value: v, label: CARGO[v].label }))} />
          <Pills label="Where does it sleep?" value={a.park} onPick={(park) => setAnswers({ park })}
            options={[{ value: 'garage', label: 'Garage' }, { value: 'out', label: 'Driveway or street' }]} />
          {a.park === 'garage' && (
            <>
              <Slider label="Garage depth" value={a.depth} text={`${a.depth} ft deep`} range={LIMITS.depth} onSet={(depth) => setAnswers({ depth })} />
              <Pills label="Garage door width" value={a.door} onPick={(door) => setAnswers({ door })} options={GARAGE_DOORS.map((g) => ({ value: g.feet as number, label: g.label }))} />
              <Slider label="Garage width for this car" value={a.bay} text={`${a.bay} ft wide`} range={LIMITS.bay} onSet={(bay) => setAnswers({ bay })} />
            </>
          )}
          <Pills label="What goes on the hitch?" value={a.rack ? 'rack' : a.tow} onPick={(v) => setAnswers(typeof v === 'number' ? { tow: v, rack: false } : { tow: 0, rack: true })}
            options={TOW_NEEDS.flatMap((t): { value: number | string; label: string }[] => (t.lbs ? [{ value: t.lbs, label: t.label }] : [{ value: 0, label: t.label }, { value: 'rack', label: 'Bike rack' }]))} />
        </div>
        <div className="bg-stack">
          <Panel title={`Legroom for ${w.text}`} note={`Our rule of thumb for ${w.text} is ${w.leg} inches. Headroom counts too.`}>
            <LimitBars max={46} limit={{ at: w.leg, label: `Need ${w.leg} in` }} rows={bar('third', (r) => r.third_row_legroom_in)} />
          </Panel>
          {kids.rear + kids.forward > 0 && (
            <Panel title="Car seats, tested" note="From hands-on tests by Cars.com, one tester’s seats and heights. We put two seats in the second row, rear-facing first, and the rest in the third.">
              <div>
                {verdict.cars.map(({ row, checks }) => {
                  const test = carSeatTest(row)
                  const related = relatedTest(row)
                  const found = carSeatFindings(row, kids)
                  const blocked = found.some((f) => f.blocked)
                  return (
                    <div key={row.id} className="bg-kids">
                      <div className="bg-row bg-row--between"><ShortBadge vehicle={row.vehicle} /><StatusTag status={checks.kids.status} /></div>
                      {test || blocked ? (
                        <>
                          <ul className="bg-list">
                            {found.map((f) => <li key={f.where}><strong>{f.where}{f.grade && ` (grade ${f.grade})`}:</strong> {f.text}.</li>)}
                          </ul>
                          {test && <p className="bg-note">{kids.rear + kids.forward > 2 && `${test.threeAcross} `}{test.anchors} Tested: {test.tested}. <Source source={test.source} />
                            {test.yearsSource && row.year !== Number(test.tested.slice(0, 4)) && <> Little changed for {row.year}: <Source source={test.yearsSource} /></>}</p>}
                        </>
                      ) : (
                        <p className="bg-note">We found no car-seat test of this version, so bring your own seats to the test drive.
                          {related && <> For background, a test of a different version: <Source source={related} />.</>}
                          {related?.found && kids.rear > 0 && <> Same seating layout, and its result for a rear-facing seat was: {related.found}. We don’t count that here, because the car may have changed.</>}</p>
                      )}
                    </div>
                  )
                })}
              </div>
            </Panel>
          )}
          <Panel title={`Room for ${g.text}`} note="Behind the third row, with every seat in use.">
            <LimitBars max={26} limit={{ at: g.need, label: `Need ${g.need} cu ft` }} rows={bar('cargo', (r) => r.cargo_behind_3rd_cu_ft)} />
          </Panel>
          {a.park === 'garage' && (
            <Panel title="Garage depth" note="Cars and garage drawn to the same length scale. You want about 3 feet spare to walk around.">
              <div className="bg-bars">
                {verdict.cars.map(({ row }) => ({ row, depth: garageFit(row, a).depth })).map(({ row, depth }) => (
                  <div key={row.id} className="bg-bar bg-bar--garage">
                    <span className="bg-garage-id"><ShortBadge vehicle={row.vehicle} />{row.length_in !== null && <span className="bg-note bg-mono">{row.length_in} in</span>}</span>
                    <div className="bg-garage" aria-hidden="true">
                      <div className="bg-garage-floor" style={{ width: `${(garage / scale) * 100}%` }} />
                      {row.length_in !== null && <div className="bg-garage-car" style={{ width: `${(row.length_in / scale) * 100}%` }}><CarTopView /></div>}
                    </div>
                    <span className="bg-bar-value">{depth.value}</span>
                    <StatusTag status={depth.status} />
                  </div>
                ))}
              </div>
            </Panel>
          )}
          {a.park === 'garage' && (
            <Panel title="Garage width" note="The door is measured with the mirrors out. Beside the car, we look for 30 inches a side to open a door and lift a child out. Both numbers add the two sides together.">
              <div>
                {verdict.cars.map(({ row }) => {
                  const { door, sides } = garageFit(row, a)
                  const mirrors = MIRROR_WIDTHS[row.vehicle]
                  return (
                    <div key={row.id} className="bg-seat-row">
                      <span className="bg-seat-id"><ShortBadge vehicle={row.vehicle} /></span>
                      <span className="bg-pair"><span className="bg-note">At the door</span><span className="bg-mono">{door.value}</span><StatusTag status={door.status} /></span>
                      <span className="bg-pair"><span className="bg-note">Parked</span><span className="bg-mono">{sides.value}</span><StatusTag status={sides.status} /></span>
                      <p className="bg-note bg-seat-fix">{mirrors
                        ? <>{mirrors.inches} inches wide with mirrors. <Source source={mirrors.source} /></>
                        : door.status === 'ok'
                          ? `We found no width with mirrors, so this allows ${MIRROR_ALLOWANCE_IN} inches for them, more than any other car we list needs.`
                          : 'We found no width with mirrors. Measure one with its mirrors out before you count on this door.'}</p>
                    </div>
                  )
                })}
              </div>
            </Panel>
          )}
          <Panel title={a.rack ? 'Seats and bike rack' : 'Seats and towing'} note={a.rack
            ? 'A towing rating doesn’t tell you what a rack can weigh, and most makers don’t publish a rack limit. So this never counts for or against a car.'
            : 'For the exact version you picked. Other versions of the same car can differ.'}>
            <div>
              {verdict.cars.map(({ row, checks }, slot) => {
                const better = betterVersion(pool, row, a, settings)
                return (
                  <div key={row.id} className="bg-seat-row">
                    <span className="bg-seat-id"><ShortBadge vehicle={row.vehicle} /></span>
                    <span className="bg-pair"><span className="bg-mono">{checks.seats.value}</span>
                      <StatusTag status={checks.seats.status}>{checks.seats.status === 'no' ? 'Too few' : checks.seats.status === 'tight' ? 'Full' : 'Fits'}</StatusTag></span>
                    <span className="bg-pair"><span className="bg-mono">{checks.tow.value}</span>
                      {a.tow || a.rack ? <StatusTag status={checks.tow.status}>{checks.tow.word}</StatusTag> : <span className="bg-note">Not needed</span>}</span>
                    {a.rack && RACK_LIMITS[row.vehicle] && <p className="bg-note bg-seat-fix">Rack included, with the factory tow package. <Source source={RACK_LIMITS[row.vehicle].source} /></p>}
                    {better.row && (
                      <button type="button" className="bg-link bg-seat-fix" onClick={() => setCars(rows.map((x, i) => (i === slot ? better.row! : x)))}>
                        Switch to the {better.row.year} {better.row.trim}: {better.row.seats} seats, {a.tow > 0 && `tows ${fmt(better.row.towing_lbs ?? 0)} lbs, `}{priceText(better.row, settings)}
                      </button>
                    )}
                    {better.needed && !better.row && <p className="bg-note bg-seat-fix">No {shortName(row.vehicle)} at this budget does what you need. Swap it in step 1, or raise the budget.</p>}
                  </div>
                )
              })}
            </div>
          </Panel>
        </div>
      </div>
    </>
  )
}

/* ── 3. Charging ── */

export function Charging({ answers: a, verdict }: StepProps) {
  const away = a.home === 'none'
  return (
    <>
      <StepHead title="Can you charge it?">Most charging happens while you sleep. The long drives are where these cars differ.</StepHead>
      <div className="bg-two">
        <div className="bg-card bg-questions">
          <Pills label="What can you plug into at home?" value={a.home} onPick={(home) => setAnswers({ home })}
            options={[{ value: '240', label: '240-volt charger' }, { value: '120', label: 'Regular outlet' }, { value: 'none', label: 'Nowhere at home' }]} />
          <Slider label="Miles on a normal day" value={a.miles} text={`${a.miles} miles`} range={LIMITS.miles} onSet={(miles) => setAnswers({ miles })} />
          <Slider label="Longest drive you do often" value={a.trip} text={`${a.trip} miles`} range={LIMITS.trip} onSet={(trip) => setAnswers({ trip })} />
          <Pills label="Judge that drive on a" value={a.cold} onPick={(cold) => setAnswers({ cold })} options={[{ value: false, label: 'Mild day' }, { value: true, label: 'Freezing day' }]} />
        </div>
        <div className="bg-stack">
          <Panel
            title={away ? 'Time at a fast charger each week' : 'Hours to put back a normal day'}
            note={away ? `Covers ${fmt(a.miles * 7)} miles a week.` : a.home === '240' ? 'Plug in at dinner, full by breakfast.' : 'A regular outlet adds only a few miles an hour.'}
          >
            <LimitBars
              max={Math.max(away ? 120 : 16, ...verdict.cars.map((c) => c.checks.home.amount ?? 0))}
              limit={away ? undefined : { at: OVERNIGHT_HOURS, label: `${OVERNIGHT_HOURS} hr overnight` }}
              rows={verdict.cars.map(({ row, checks }) => ({ id: row.id, vehicle: row.vehicle, amount: checks.home.amount, value: checks.home.value, status: checks.home.status }))}
            />
            {tooSlowAtHome(verdict) && <p className="bg-strong">By this estimate {verdict.cars.length > 1 ? 'none of them refills' : 'it can’t refill'} {a.miles} miles overnight. Plan on a faster charger, whichever car you pick.</p>}
            {!away && <p className="bg-note">An estimate from published battery sizes, which usually overstate what the car can use. It doesn’t count toward the pick.</p>}
            {a.home === '240' && (
              <p className="bg-aside">No 240-volt charger yet? Installing one averages about $1,700, usually $749 to $2,500. A panel upgrade can add $1,500 to $3,000. <Source source={CHARGER_SOURCE} /></p>
            )}
          </Panel>
          <Panel title="Your longest drive, stop by stop" note="Each circle is a charging stop, with its minutes inside. You leave full and stop at 10%.">
            <div className="bg-trips">
              {verdict.cars.map(({ row, checks: { trip } }) => (
                <div key={row.id} className="bg-trip">
                  <div className="bg-row bg-row--between">
                    <ShortBadge vehicle={row.vehicle} />
                    <span className="bg-pair"><span className="bg-mono">{trip.value}</span><StatusTag status={trip.status} /></span>
                  </div>
                  <div className="bg-road" aria-hidden="true">
                    {trip.stops.map((s) => <span key={s.mile} className="bg-stop" style={{ left: `${(s.mile / a.trip) * 100}%` }}>{s.minutes}</span>)}
                  </div>
                  <p className="bg-note">
                    {trip.minutes === null ? '' : trip.stops.length === 0 ? 'Straight through, no stops. ' : `${trip.stops.length === 1 ? 'Stop' : 'Stops'} at mile ${trip.stops.map((s) => `${s.mile} (${s.minutes} min)`).join(', ')}. `}
                    {plugText(row)}.{row.range_basis === 'manufacturer_estimate' && ' Based on a maker-estimated range.'}
                  </p>
                </div>
              ))}
              <div className="bg-road-ends bg-mono" aria-hidden="true"><span>Start</span><span>{a.trip} miles</span></div>
            </div>
            <p className="bg-aside bg-note">Uses 90% of rated range at highway speed, and a further 25% off on a freezing day.</p>
          </Panel>
        </div>
      </div>
    </>
  )
}

/* ── 4. Real cost ── */

export function RealCost({ settings, answers: a, verdict }: StepProps) {
  const isNew = settings.condition === 'new'
  const { pay, apr, cap, cash } = moneyAnswers(a, settings)
  const limit = pay === 'cash' ? cash : cap
  const n = verdict.cars.length
  const max = Math.max(limit, ...verdict.cars.map((c) => c.checks.cost.total ?? 0)) * 1.08
  const pc = (v: number) => `${(v / max) * 100}%`
  const electricity = verdict.cars.map((c) => c.checks.cost.electricity).filter((v): v is number => v !== null)
  const yearMiles = Math.round((a.miles * 365) / 100) * 100
  const payOptions: { value: Answers['pay']; label: string }[] = [{ value: 'loan', label: 'Loan' }, ...(isNew ? [{ value: 'lease' as const, label: 'Lease' }] : []), { value: 'cash', label: 'Cash' }]

  const breakdown = (row: DetailRow, c: CostCheck): string => {
    if (pay === 'cash') return ''
    const ins = c.insurance === null ? ', insurance not known yet.' : ` + ${usd(c.insurance)} insurance.`
    if (c.payment === null) {
      const key = leaseKey(row, settings.condition, a.leaseTerm)
      return typedAmount(a.lease[key]) ? 'Add the amount due at signing. Enter 0 if there is none.' : `No ${a.leaseTerm}-month lease quote yet.`
    }
    const over = verdict.open && c.insurance !== null && c.total !== null && c.total > limit ? ` Over your ceiling with this quote. It counts once ${allOf(n)} ${n > 1 ? 'are' : 'is'} in.` : ''
    return `${usd(c.payment)} ${pay}${ins}${over}`
  }
  const otdText = (row: DetailRow, c: CostCheck): string => {
    if (c.outTheDoor === null || c.outTheDoorLow === null || c.outTheDoorHigh === null) return ''
    if (!isNew) return c.outTheDoorLow === c.outTheDoorHigh ? `${usd(c.outTheDoor)} out the door` : `${usd(c.outTheDoorLow)} to ${usd(c.outTheDoorHigh)} out the door`
    return `${usd(c.outTheDoor)} out the door, from a ${usd(row.msrp ?? 0)} sticker${row.destination ? ` plus ${usd(row.destination)} destination` : ''}`
  }
  const typed = (field: 'insurance' | 'lease' | 'due', key: string) => ({ value: a[field][key] ?? '', onSet: (v: string) => setAnswers({ [field]: { ...a[field], [key]: v } }) })

  return (
    <>
      <StepHead title="What will it really cost?">Not the sticker. The number that leaves your account, and whether you can live with it.</StepHead>
      <div className="bg-two">
        <div className="bg-card bg-questions">
          <Pills label="How are you paying?" value={pay} onPick={(v) => setAnswers({ pay: v })} options={payOptions} />
          {pay === 'cash'
            ? <Slider label="Cash you can spend" value={cash} text={usd(cash)} range={LIMITS.cash} onSet={(v) => setAnswers({ cash: v })} />
            : <Slider label={`Monthly ceiling, ${pay} plus insurance`} value={cap} text={`${usd(cap)} a month`} range={LIMITS.cap} onSet={(v) => setAnswers({ cap: v })} />}
          {pay === 'loan' && (
            <>
              <Slider label="Down payment or trade-in" value={a.down} text={usd(a.down)} range={LIMITS.down} onSet={(down) => setAnswers({ down })} />
              <RateInput label="Loan rate, %" value={apr} onSet={(v) => setAnswers({ apr: v })}
                note={<>Starts at {isNew ? '6.15%, the average new-car rate' : '8.8%, about the average used-car rate'} for prime credit. {isNew && 'Carmakers sometimes offer less. '}<Source source={LOAN_RATE_SOURCE} /></>} />
              <Pills label="Months" value={a.term} onPick={(term) => setAnswers({ term })} options={LOAN_TERMS.map((t) => ({ value: t as number, label: String(t) }))} />
            </>
          )}
          {pay === 'lease' && (
            <>
              <Pills label="Lease months" value={a.leaseTerm} onPick={(leaseTerm) => setAnswers({ leaseTerm })} options={LEASE_TERMS.map((t) => ({ value: t as number, label: String(t) }))} />
              <p className="bg-note">Your normal days add up to about {fmt(yearMiles)} miles a year, before long trips. Ask for an allowance that covers it, because going over costs extra for every mile.</p>
            </>
          )}
        </div>
        <div className="bg-stack">
          <Panel
            title={pay === 'cash' ? 'Out-the-door price against your cash' : pay === 'lease' ? 'Lease and insurance each month' : 'Loan and insurance each month'}
            note={pay === 'lease' ? `From the ${a.leaseTerm}-month quotes you collect. We don’t have lease prices, and we won’t guess them. Type the full amount due at signing: we take it to include your first payment.` : isNew ? 'Sticker price and destination, with tax and fees. A dealer discount would lower it.' : 'Price at the middle of each used range, with tax and fees.'}
          >
            {verdict.open && (
              <p className="bg-strong">
                {pay === 'lease'
                  ? `Add a lease quote and an insurance quote for ${allOf(n)} to settle this. Until then only the sticker price breaks a tie.`
                  : n > 1 ? `Quote ${allOf(n)} to settle this. Until then we compare the loans alone, so no car looks cheaper for a missing quote.` : 'Add an insurance quote to settle this.'}
              </p>
            )}
            {pay !== 'cash' && (
              <div className="bg-legend">
                <span><i className="bg-key" />{pay === 'lease' ? `Lease, with the rest of the amount due at signing spread over ${a.leaseTerm} months` : 'Loan payment'}</span>
                <span><i className="bg-key bg-key--2" />Insurance, once you add a quote</span>
              </div>
            )}
            <div className="bg-limit" aria-hidden="true"><span style={labelAt(pc(limit))}>{pay === 'cash' ? 'Cash' : 'Ceiling'} {usd(limit)}</span></div>
            <div className="bg-costs">
              {verdict.cars.map(({ row, checks: { cost } }) => {
                const first = pay === 'cash' ? cost.total : cost.payment
                const lk = leaseKey(row, settings.condition, a.leaseTerm)
                return (
                  <div key={row.id} className="bg-cost">
                    <div className="bg-row bg-row--between">
                      <ShortBadge vehicle={row.vehicle} />
                      <span className="bg-pair"><span className="bg-price">{cost.value}</span><StatusTag status={cost.status} /></span>
                    </div>
                    <div className="bg-track bg-track--cost" aria-hidden="true">
                      <div className="bg-segments">
                        {first !== null && <div className="bg-fill" style={{ width: pc(first) }} />}
                        {pay !== 'cash' && first !== null && cost.insurance !== null && <div className="bg-fill bg-fill--2" style={{ width: pc(cost.insurance) }} />}
                      </div>
                      <div className="bg-mark" style={{ left: pc(limit) }} />
                    </div>
                    <div className="bg-cost-foot">
                      <div>
                        <p className="bg-strong-sm">{breakdown(row, cost)}</p>
                        {cost.electricity !== null && <p className="bg-note">Plus roughly {usd(cost.electricity)} a month in electricity, not counted here</p>}
                        <p className="bg-note">{otdText(row, cost)}</p>
                      </div>
                      {pay !== 'cash' && (
                        <div className="bg-quotes">
                          {pay === 'lease' && <MoneyInput label="Lease, monthly" name={row.vehicle} {...typed('lease', lk)} />}
                          {pay === 'lease' && <MoneyInput label="Due at signing" name={row.vehicle} {...typed('due', lk)} />}
                          <MoneyInput label="Insurance, monthly" name={row.vehicle} {...typed('insurance', quoteKey(row, settings.condition))} />
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </Panel>
          <div className="bg-asides">
            <Panel title="Your fuel bill">
              <p className="bg-note">
                {electricity.length > 0 && <>Electricity runs roughly {usd(Math.min(...electricity))}{Math.round(Math.max(...electricity)) !== Math.round(Math.min(...electricity)) && ` to ${usd(Math.max(...electricity))}`} a month for your miles. </>}
                A {COMPARISON_MPG}-mpg SUV would burn about {usd(gasPerMonth(a.miles))} of gas. <Source source={ENERGY_SOURCE} />
              </p>
            </Panel>
            <Panel title="Federal tax credits are gone">
              <p className="bg-note">New and used EV credits ended for cars bought after September 30, 2025, and the home charger credit ended June 30, 2026. <Source source={TAX_CREDIT_SOURCE} />. Check your state and utility.</p>
            </Panel>
            <Panel title="Get insurance quotes early">
              <p className="bg-note">Rates can vary a lot between cars. Quote {allOf(n)} now and type {n > 1 ? 'them' : 'it'} in above.</p>
            </Panel>
          </div>
        </div>
      </div>
    </>
  )
}

/* ── 5. The one ── */

export function TheOne({ settings, pool, rows, answers: a, verdict, href }: StepProps) {
  const light = useIsLightTheme()
  const { pay } = moneyAnswers(a, settings)
  const [win, ...others] = verdict.order
  const v = win.row.vehicle
  const top = pool.matches.find((m) => rows.some((r) => r.vehicle === m.vehicle))?.vehicle
  const color = chartColor(v, light)
  const change = flips(rows, a, settings)
  const provisional = verdict.open && !win.dealbreakers
  const weak = concerns(win.checks)
  const multiple = rows.length > 1

  const title = win.dealbreakers
    ? multiple ? `None of these ${rows.length === 2 ? 'two' : 'three'} is the one.` : 'This isn’t the one.'
    : provisional ? `So far, it’s the ${v}.` : `It’s the ${v}.`
  const text = win.dealbreakers
    ? `${multiple ? `The closest is the ${v}, but ` : 'For your answers, '}${weak[0]}. Swap a car, or change an answer below.`
    : win.tight
      ? `It has no dealbreakers${multiple ? ' and the fewest compromises' : ''}. Go in knowing that ${weak.slice(0, 2).join(', and ')}.`
      : `${provisional ? 'Nothing has ruled it out' : 'It clears every check you gave us'}${!multiple ? '.' : v === top ? ', and it was your strongest Speed Dating match too.' : `. The ${top} had the better Speed Dating score, but your life had other ideas.`}`
  const reason = (x: Judged) => sentence(concerns(x.checks).slice(0, 2))
    || (x.checks.cost.compare === win.checks.cost.compare ? 'It ties on every check, and ranked lower in your list.'
      : pay === 'lease' && verdict.open ? 'Nothing against it so far. Its price is higher.' : verdict.open ? 'Nothing against it so far. Its loan costs more.' : 'Nothing against it. It costs more for the same yes.')

  return (
    <>
      <section className="bg-hero" style={{ background: `color-mix(in srgb, ${color} 10%, var(--surface))`, borderColor: `color-mix(in srgb, ${color} 35%, var(--border))` }}>
        <div className="bg-hero-main">
          <div className="bg-pair"><VehicleBadge vehicle={v} /><TallyTag tally={win} open={verdict.open} /></div>
          <h1 className="page-title" tabIndex={-1}>{title}</h1>
          <p className="bg-hero-text">{text}{provisional && multiple && ` ${pay === 'lease' ? 'Your quotes' : 'Insurance'} could still change this.`}</p>
          <p className="bg-note">{configText(win.row)} · <span className="bg-mono">{priceText(win.row, settings)}</span></p>
          <div className="bg-row">
            {!win.dealbreakers && <Link href={href(6)} scroll={false} className="bg-go">Plan the test drive</Link>}
            {provisional && <Link href={href(4)} scroll={false} className="bg-link">Add your quotes</Link>}
            {win.dealbreakers > 0 && <Link href={href(1)} scroll={false} className="bg-go">Swap a car</Link>}
          </div>
        </div>
        {others.length > 0 && (
          <div className="bg-hero-side">
            <h2 className="bg-h3">Why not {others.length === 1 ? 'the other' : 'the others'}?</h2>
            {others.map((x) => (
              <div key={x.row.id} className="bg-other">
                <div className="bg-pair"><ShortBadge vehicle={x.row.vehicle} /><TallyTag tally={x} open={verdict.open} /></div>
                <p>{reason(x)}</p>
              </div>
            ))}
          </div>
        )}
      </section>
      <div className="bg-decide">
        <Panel title={multiple ? 'Every check, side by side' : 'Every check'} note={`${multiple ? 'Fewest dealbreakers wins, then fewest tight spots, then the lower cost. ' : ''}Estimates and missing quotes don’t count.`}>
          <table className="bg-table">
            <thead>
              <tr><th scope="col">Check</th>{verdict.cars.map((c) => <th key={c.row.id} scope="col"><ShortBadge vehicle={c.row.vehicle} /></th>)}</tr>
            </thead>
            <tbody>
              {relevantChecks(a).map((key) => (
                <tr key={key}>
                  <th scope="row">{checkLabel(key, a)}</th>
                  {verdict.cars.map((c) => <td key={c.row.id}><StatusTag status={c.checks[key].status}>{c.checks[key].word}</StatusTag> <span className="bg-cell-value">{c.checks[key].value}</span></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        {multiple && (
          <Panel title="What would change the answer" note={change.length ? 'Each of these flips the pick on its own. Tap one to try it.' : undefined}>
            {change.length === 0
              ? <p>Nothing we tried changes it. We tested more people, towing, an infant seat, adults in the back, winter trips, a stroller, no home charging and a different budget, one at a time.</p>
              : (
                <div>
                  {change.slice(0, 4).map((f) => (
                    <button key={f.label} type="button" className="bg-flip" onClick={() => setAnswers(f.change)}>
                      <span>{f.label}</span>
                      <span className="bg-pair"><span className="bg-note">then it’s the</span><ShortBadge vehicle={f.winner.vehicle} /></span>
                    </button>
                  ))}
                </div>
              )}
          </Panel>
        )}
      </div>
    </>
  )
}

/* ── 6. Go get it ── */

export function GoGetIt({ settings, answers: a, verdict, done }: StepProps) {
  const [copied, setCopied] = useState('')
  const win = verdict.order[0]
  const name = shortName(win.row.vehicle)
  const lists = checklists(win.row, a, settings)
  const key = (id: string) => `${quoteKey(win.row, settings.condition)}:${id}`
  const copy = async () => {
    const text = [`${win.row.vehicle}, ${configText(win.row)}`, ...lists.map((l) => [l.title, ...l.items.map((i) => `${done[key(i.id)] ? '[x]' : '[ ]'} ${i.text}`)].join('\n'))].join('\n\n')
    try {
      await navigator.clipboard.writeText(text)
      setCopied('Copied. Paste it into your notes.')
    } catch {
      setCopied('Your browser blocked copying here.')
    }
  }
  return (
    <>
      <StepHead title={win.dealbreakers ? 'Not so fast.' : `Go get your ${name}.`}>
        {win.dealbreakers
          ? `The ${name} still has a dealbreaker. Sort that out first, then use this checklist.`
          : 'The checklist is written for this exact car and your answers. Take it with you.'}
      </StepHead>
      <div className="bg-three">
        {lists.map((l) => (
          <Panel key={l.title} title={l.title} note={l.intro}>
            <div>
              {l.items.map((i) => (
                <label key={i.id} className="bg-check">
                  <input type="checkbox" checked={!!done[key(i.id)]} onChange={() => toggleDone(key(i.id))} />
                  <span>{i.text}</span>
                </label>
              ))}
            </div>
          </Panel>
        ))}
      </div>
      <div className="bg-row">
        <button type="button" className="bg-go" onClick={copy}>Copy the checklist</button>
        <Link href={`/vehicles/${toSlug(win.row.vehicle)}`} className="bg-link">See every {name} trim</Link>
        <span className="bg-note" role="status">{copied}</span>
      </div>
    </>
  )
}
