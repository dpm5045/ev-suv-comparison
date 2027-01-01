/**
 * Buying guide (/buying-guide): which of a shopper's three Speed Dating matches
 * works for their household. Pure functions over rows passed in; no React and
 * no storage. Plan and reasoning: docs/plans/buying-guide.md.
 *
 * Every verdict comes from a figure in the row or an answer the shopper gave.
 * An estimate or a missing quote counts neither for nor against a car, and a
 * missing figure is never a fit.
 */
import { carSeatFindings } from './car-seats'
import { OTD_FIXED_FEES, OTD_TAX_RATE, type DetailRow } from './data'
import { MIRROR_ALLOWANCE_IN, MIRROR_WIDTHS } from './mirror-widths'
import { MIN_SPEED_DATING_SEATS, budgetBuckets, budgetPrice, eligibleRows, type Condition } from './selection'
import { METRIC_PREFS, SPEED_DATING_DEFAULTS, parseSpeedDatingParams, rankConfigurations, type ScoredConfig } from './speed-dating'

/* ── Outside figures: each with its source and date ── */

/** Experian average APRs for prime credit, Q2 2026 (new 6.15%, used 8.81%) */
export const LOAN_RATES: Record<Condition, number> = { new: 6.15, preowned: 8.8 }
export const LOAN_RATE_SOURCE = { label: 'Experian, Q2 2026', url: 'https://www.experian.com/blogs/ask-experian/auto-loan-rates-financing/' }
/** EIA Short-Term Energy Outlook, December 2026: 2027 U.S. averages */
export const ELECTRICITY_PER_KWH = 0.187
export const GAS_PER_GALLON = 3.52
export const ENERGY_SOURCE = { label: 'EIA outlook for 2027', url: 'https://www.eia.gov/outlooks/steo/' }
export const COMPARISON_MPG = 22
export const CHARGER_SOURCE = { label: 'Qmerit, 2026', url: 'https://qmerit.com/blog/understanding-your-ev-home-charging-station-costs-for-installation/' }
export const TAX_CREDIT_SOURCE = {
  label: 'IRS',
  url: 'https://www.irs.gov/newsroom/faqs-for-modification-of-sections-25c-25d-25e-30c-30d-45l-45w-and-179d-under-public-law-119-21-139-stat-72-july-4-2025-commonly-known-as-the-one-big-beautiful-bill-act-obbb',
}

/**
 * The one bike-rack limit we found: Tesla allows 160 lbs on the hitch for an
 * accessory carrier, the carrier included, and only with its tow package. A
 * towing rating says nothing about a rack, so it is never used for one.
 */
export const RACK_LIMITS: Record<string, { lbs: number; source: { label: string; url: string } }> = {
  'Tesla Model Y (3-Row)': { lbs: 160, source: { label: 'Tesla, Model Y manual', url: 'https://www.tesla.com/ownersmanual/modely/en_ca/GUID-F5C80FF5-8DE3-4750-8BAF-0DCC0CFA0C5C.html' } },
}

/* ── Rules of thumb (ours, not sourced; the page says so) ── */

export const THIRD_ROW = {
  kids: { label: 'Kids', text: 'kids', leg: 26, head: 33 },
  teens: { label: 'Teens', text: 'teens', leg: 30.5, head: 36 },
  adults: { label: 'Adults', text: 'adults', leg: 32, head: 37 },
} as const
export const CARGO = {
  packs: { label: 'Backpacks', text: 'backpacks', need: 6 },
  groceries: { label: 'Groceries', text: 'a grocery run', need: 12 },
  stroller: { label: 'Stroller and groceries', text: 'a stroller and groceries', need: 18 },
} as const
/** A third-row measurement this far under the limit is tight; further is a dealbreaker */
const THIRD_ROW_SLACK_IN = 2
/** At least this share of the cargo needed is tight; less is a dealbreaker */
const CARGO_TIGHT_SHARE = 0.6
const GARAGE_OK_IN = 36
const GARAGE_TIGHT_IN = 12
/** Through the door with the mirrors out, both sides together */
const DOOR_OK_IN = 12
/** Beside the car once parked, both sides together: about 30 inches a side to open a door and lift a child out */
const SIDES_OK_IN = 60
const SIDES_TIGHT_IN = 36
const OVER_BUDGET_TIGHT = 0.1
const HIGHWAY_SHARE = 0.9
const COLD_SHARE = 0.75
const TRIP_OK_MIN = 40
const FAST_CHARGE_WEEK_MIN = 90
export const OVERNIGHT_HOURS = 10
const SLOW_CHARGE_HOURS = 14
const CHARGING_EFFICIENCY = 0.9
const WALL_OUTLET_KW = 1.44
const HOME_CHARGER_KW = 9.6
const DAYS_PER_MONTH = 365 / 12

/* ── Settings (URL) ── */

export interface GuideSettings {
  condition: Condition
  budget: string
  pref1: string
  pref2: string
}

type Params = { get(name: string): string | null }

/** The Speed Dating settings in the URL; unknown or missing values fall back to its defaults. */
export function parseGuideSettings(p: Params): GuideSettings {
  const s = parseSpeedDatingParams(
    { condition: p.get('condition'), budget: p.get('budget'), pref1: p.get('pref1'), pref2: p.get('pref2') },
    budgetBuckets,
  )
  // The guide needs a ranking, so at least one pick must be a scored one
  const scored = (v: string) => (METRIC_PREFS as readonly string[]).includes(v)
  if (scored(s.pref1) || scored(s.pref2)) return s
  const sixSeat = s.pref1 === 'sixseat' || s.pref2 === 'sixseat'
  return { ...s, pref1: SPEED_DATING_DEFAULTS.pref1, pref2: sixSeat ? 'sixseat' : SPEED_DATING_DEFAULTS.pref2 }
}

export const GUIDE_STEPS = ['Your three', 'Your life', 'Charging', 'Real cost', 'The one', 'Go get it'] as const
export const LAST_STEP = GUIDE_STEPS.length

export function parseStep(v: string | null): number {
  const n = Number(v)
  return Number.isInteger(n) && n >= 1 && n <= LAST_STEP ? n : 1
}

export function guideQuery(s: GuideSettings, extra: { cars?: string[]; step?: number } = {}): string {
  const q = new URLSearchParams({ condition: s.condition, budget: s.budget, pref1: s.pref1 })
  if (s.pref2) q.set('pref2', s.pref2)
  if (extra.cars?.length) q.set('cars', extra.cars.join(','))
  if (extra.step && extra.step > 1) q.set('step', String(extra.step))
  return q.toString()
}

/* ── Cars ── */

export interface GuidePool {
  /** One per model, in Speed Dating order */
  matches: ScoredConfig[]
  /** Every version within the condition and budget, for the version selector */
  versions: DetailRow[]
  /** Newer model years of a match that cost more than the budget allows: the cheapest version of each year, oldest first */
  pricedOut: DetailRow[]
}

export function guidePool(rows: DetailRow[], s: GuideSettings, opts: { dataYear: number; exclude?: (vehicle: string) => boolean }): GuidePool {
  const base = { condition: s.condition, budget: s.budget, dataYear: opts.dataYear, exclude: opts.exclude, minSeats: MIN_SPEED_DATING_SEATS }
  const sixSeat = s.pref1 === 'sixseat' || s.pref2 === 'sixseat'
  const matches = rankConfigurations(eligibleRows(rows, { ...base, sixSeat }), s.pref1, s.pref2, s.condition)
  // The six-seat pick chooses the matches; the shopper may still switch to another version of them
  const models = new Set(matches.map((m) => m.vehicle))
  const versions = eligibleRows(rows, { ...base, sixSeat: false })
    .filter((r) => models.has(r.vehicle))
    .sort((a, b) => b.year - a.year || a.trim.localeCompare(b.trim) || a.id.localeCompare(b.id))
  const pricedOut: DetailRow[] = []
  for (const vehicle of models) {
    const listed = versions.filter((r) => r.vehicle === vehicle)
    const newest = Math.max(...listed.map((r) => r.year))
    const top = Math.max(...listed.map((r) => budgetPrice(r, s.condition) ?? 0))
    const cheapest = new Map<number, { r: DetailRow; price: number }>()
    for (const r of eligibleRows(rows, { ...base, budget: 'all', sixSeat: false })) {
      const price = budgetPrice(r, s.condition)
      // A missing price, or one below the budget's floor, is not "too expensive"
      if (r.vehicle !== vehicle || r.year <= newest || price === null || price <= top || versions.includes(r)) continue
      if (price < (cheapest.get(r.year)?.price ?? Infinity)) cheapest.set(r.year, { r, price })
    }
    pricedOut.push(...[...cheapest.values()].map((c) => c.r).sort((a, b) => a.year - b.year))
  }
  return { matches, versions, pricedOut }
}

/** The cars named in the URL (by row id, one per model), topped up from the best matches. */
export function pickCars(pool: GuidePool, ids: string | null): DetailRow[] {
  const size = Math.min(3, pool.matches.length)
  const out: DetailRow[] = []
  const add = (r: DetailRow | undefined) => {
    if (r && out.length < size && !out.some((x) => x.vehicle === r.vehicle)) out.push(r)
  }
  for (const id of (ids ?? '').split(',')) add(pool.versions.find((r) => r.id === id))
  for (const m of pool.matches) add(m.row)
  return out
}

/** "IONIQ 9" from "Hyundai IONIQ 9": for badges where three cars share a row. */
export const shortName = (vehicle: string) => vehicle.split(' ').slice(1).join(' ') || vehicle

/* ── Answers ── */

export type Payment = 'loan' | 'lease' | 'cash'

export interface Answers {
  people: number
  who: keyof typeof THIRD_ROW
  stuff: keyof typeof CARGO
  park: 'garage' | 'out'
  /** Garage depth, feet */
  depth: number
  /** Garage door opening, feet */
  door: number
  /** Garage width this car gets, feet */
  bay: number
  /** Car seats: rear-facing, and forward-facing or booster. Read them through carSeats() */
  rear: number
  forward: number
  /** Trailer weight, lbs; 0 for none */
  tow: number
  /** A bike rack on the hitch instead of a trailer */
  rack: boolean
  home: '240' | '120' | 'none'
  miles: number
  trip: number
  cold: boolean
  pay: Payment
  down: number
  term: number
  leaseTerm: number
  /** null until the shopper edits them: then the condition and budget decide */
  apr: number | null
  cap: number | null
  cash: number | null
  /** Shopper's quotes as typed, so a blank is never read as 0. Keys: quoteKey / leaseKey */
  insurance: Record<string, string>
  lease: Record<string, string>
  due: Record<string, string>
}

export const DEFAULT_ANSWERS: Answers = {
  people: 5, who: 'kids', rear: 0, forward: 0, stuff: 'groceries', park: 'garage', depth: 20, door: 9, bay: 12, tow: 0, rack: false,
  home: '240', miles: 40, trip: 400, cold: false,
  pay: 'loan', down: 10000, term: 60, leaseTerm: 36, apr: null, cap: null, cash: null,
  insurance: {}, lease: {}, due: {},
}

export const PEOPLE = [4, 5, 6, 7] as const
export const CAR_SEAT_COUNTS = [0, 1, 2, 3] as const
/** The common widths for one-car and two-car garage doors */
export const GARAGE_DOORS = [{ feet: 8, label: '8 ft' }, { feet: 9, label: '9 ft' }, { feet: 16, label: '16 ft, double' }] as const
export const TOW_NEEDS = [{ lbs: 0, label: 'Nothing' }, { lbs: 3500, label: 'Small trailer' }, { lbs: 5000, label: 'Camper or boat' }] as const
export const LOAN_TERMS = [48, 60, 72] as const
export const LEASE_TERMS = [24, 36] as const
export const LIMITS = {
  depth: [16, 24, 1], bay: [9, 16, 0.5], miles: [10, 120, 5], trip: [100, 800, 25], cap: [400, 4000, 25], down: [0, 60000, 1000], cash: [20000, 200000, 1000],
} as const

/** Car seats in use: never more than the people who ride, less the driver. */
export function carSeats(a: Pick<Answers, 'people' | 'rear' | 'forward'>): { rear: number; forward: number; people: number } {
  const rear = Math.min(a.rear, a.people - 1)
  return { rear, forward: Math.min(a.forward, a.people - 1 - rear), people: a.people }
}

/** Starting points for the sliders, roughly the top of each budget, until the shopper sets their own. "Any price" starts as high as the top budget. */
const START: Record<string, { cap: number; cash: number }> = {
  'preowned:under40': { cap: 700, cash: 40000 },
  'preowned:under60': { cap: 950, cash: 50000 },
  'preowned:60plus': { cap: 1500, cash: 80000 },
  'preowned:all': { cap: 1500, cash: 80000 },
  'new:under60': { cap: 1200, cash: 65000 },
  'new:60to90': { cap: 1500, cash: 85000 },
  'new:90plus': { cap: 2500, cash: 130000 },
  'new:all': { cap: 2500, cash: 130000 },
}

/** The money answers in force: what the shopper set, else the starting point. Used cars can't be leased. */
export function moneyAnswers(a: Answers, s: Pick<GuideSettings, 'condition' | 'budget'>) {
  const start = START[`${s.condition}:${s.budget}`] ?? START[`${s.condition}:all`]
  const pay: Payment = a.pay === 'lease' && s.condition !== 'new' ? 'loan' : a.pay
  return { pay, apr: a.apr ?? LOAN_RATES[s.condition], cap: a.cap ?? start.cap, cash: a.cash ?? start.cash }
}

/** A quote belongs to one version, new or used. */
export const quoteKey = (r: Pick<DetailRow, 'id'>, c: Condition) => `${c}:${r.id}`
/** ...and a lease quote also to its term. */
export const leaseKey = (r: Pick<DetailRow, 'id'>, c: Condition, term: number) => `${c}:${r.id}:${term}`

/** A typed amount: null when blank or not a number of 0 or more. */
export function typedAmount(v: string | undefined): number | null {
  if (v === undefined || v.trim() === '') return null
  const n = Number(v)
  return Number.isFinite(n) && n >= 0 ? n : null
}
/** A quote of $0 a month is not a quote. */
const typedQuote = (v: string | undefined) => typedAmount(v) || null

/* Stored answers may be old or edited by hand: keep each valid value, drop the rest. */
export function sanitizeAnswers(raw: unknown): Answers {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const d = DEFAULT_ANSWERS
  const oneOf = <T,>(v: unknown, xs: readonly T[], dflt: T): T => (xs.includes(v as T) ? (v as T) : dflt)
  const within = (v: unknown, [lo, hi]: readonly number[]) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi
  const ranged = (k: 'depth' | 'bay' | 'miles' | 'trip' | 'down') => (within(o[k], LIMITS[k]) ? (o[k] as number) : d[k])
  const optional = (v: unknown, range: readonly number[]) => (within(v, range) ? (v as number) : null)
  const strings = (v: unknown): Record<string, string> =>
    v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter((e): e is [string, string] => typeof e[1] === 'string')) : {}
  const tow = oneOf<number>(o.tow, TOW_NEEDS.map((t) => t.lbs), d.tow)
  return {
    people: oneOf<number>(o.people, PEOPLE, d.people),
    who: oneOf(o.who, Object.keys(THIRD_ROW) as Answers['who'][], d.who),
    rear: oneOf<number>(o.rear, CAR_SEAT_COUNTS, d.rear),
    forward: oneOf<number>(o.forward, CAR_SEAT_COUNTS, d.forward),
    stuff: oneOf(o.stuff, Object.keys(CARGO) as Answers['stuff'][], d.stuff),
    park: oneOf(o.park, ['garage', 'out'] as const, d.park),
    depth: ranged('depth'),
    door: oneOf<number>(o.door, GARAGE_DOORS.map((g) => g.feet), d.door),
    bay: ranged('bay'),
    tow,
    rack: o.rack === true && tow === 0,
    home: oneOf(o.home, ['240', '120', 'none'] as const, d.home),
    miles: ranged('miles'),
    trip: ranged('trip'),
    cold: o.cold === true,
    pay: oneOf(o.pay, ['loan', 'lease', 'cash'] as const, d.pay),
    down: ranged('down'),
    term: oneOf<number>(o.term, LOAN_TERMS, d.term),
    leaseTerm: oneOf<number>(o.leaseTerm, LEASE_TERMS, d.leaseTerm),
    apr: optional(o.apr, [0, 30]),
    cap: optional(o.cap, LIMITS.cap),
    cash: optional(o.cash, LIMITS.cash),
    insurance: strings(o.insurance),
    lease: strings(o.lease),
    due: strings(o.due),
  }
}

/* ── Checks ── */

/** ok, tight and no are verdicts. est and ask never count. unk (no figure) counts like a tight spot, never as a fit. */
export type Status = 'ok' | 'tight' | 'no' | 'est' | 'ask' | 'unk'
export const STATUS_WORD: Record<Status, string> = { ok: 'Fits', tight: 'Tight', no: 'Dealbreaker', est: 'Estimate', ask: 'Needs quotes', unk: 'Not known' }

export interface Check {
  status: Status
  value: string
  /** Sentence fragment for the decision: "it seats 6 and you need 7" */
  why: string
  /** Replaces the usual word for the status */
  word?: string
}
export interface TripCheck extends Check { stops: { mile: number; minutes: number }[]; minutes: number | null }
export interface HomeCheck extends Check { amount: number | null }
export interface CostCheck extends Check {
  /** Out-the-door price: the middle of a used range, or full sticker when new */
  outTheDoor: number | null
  outTheDoorLow: number | null
  outTheDoorHigh: number | null
  /** Loan payment, or the lease with its upfront cash spread over the term; null when not quoted or paying cash */
  payment: number | null
  insurance: number | null
  /** Payment plus insurance as far as known, or the cash price */
  total: number | null
  /** What breaks a tie: the same basis for all three cars */
  compare: number
  electricity: number | null
}
export interface Checks {
  seats: Check; third: Check; kids: Check; cargo: Check; park: Check; tow: Check; home: HomeCheck; trip: TripCheck; cost: CostCheck
}
export type CheckKey = keyof Checks
export const CHECK_LABEL: Record<CheckKey, string> = {
  seats: 'Seats', third: 'Third row', kids: 'Car seats', cargo: 'Cargo', park: 'Parking', tow: 'Towing', home: 'Daily charging', trip: 'Longest drive', cost: 'Cost',
}

export const checkLabel = (key: CheckKey, a: Answers) => (key === 'tow' && a.rack ? 'Bike rack' : CHECK_LABEL[key])

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
export const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`
const fmt = (n: number) => n.toLocaleString('en-US')
const outTheDoor = (price: number) => price * OTD_TAX_RATE + OTD_FIXED_FEES

/** Out-the-door price for the shopper's condition; null when the row has no price for it. */
export function guidePrice(r: DetailRow, c: Condition): { low: number; mid: number; high: number } | null {
  if (c === 'new') {
    const n = r.availability === 'new' ? num(r.otd_new) : null
    return n === null ? null : { low: n, mid: n, high: n }
  }
  const lo = num(r.preowned_low)
  const hi = num(r.preowned_high)
  return lo === null || hi === null ? null : { low: outTheDoor(lo), mid: outTheDoor((lo + hi) / 2), high: outTheDoor(hi) }
}

export function loanPayment(principal: number, apr: number, months: number): number {
  const p = Math.max(0, principal)
  const r = apr / 1200
  return r ? (p * r) / (1 - Math.pow(1 + r, -months)) : p / months
}

/** Which kinds of quote every car in the comparison has. */
interface Quoted { lease: boolean; insurance: boolean }
const unknown = (value: string, why: string): Check => ({ status: 'unk', value, why })

/** From the published tests in car-seats.ts: an A fits, a B or C is tight, and what wasn't tested is not known. */
function kidsCheck(r: DetailRow, a: Answers): Check {
  const found = carSeatFindings(r, carSeats(a))
  if (!found.length) return { status: 'ok', value: 'None', why: '' }
  const bad = found.filter((f) => f.blocked || f.grade === 'D' || f.grade === 'F')
  const untested = found.filter((f) => f.grade === null && !f.blocked && !f.snag)
  const snags = [...found.filter((f) => f.snag), ...found.filter((f) => f.grade === 'B' || f.grade === 'C')]
  // Name a known problem before an untested spot
  const why = [...bad, ...snags, ...untested][0]?.text ?? ''
  if (bad.length) return { status: 'no', value: 'Poor fit', why }
  if (untested.length) return { status: 'unk', value: untested.length === found.length ? 'No test' : 'Partly tested', why }
  return snags.length ? { status: 'tight', value: 'A snag', why } : { status: 'ok', value: 'Tested', why: '' }
}

/** A rack never counts for or against a car: almost no maker publishes a limit for one. */
function rackCheck(r: DetailRow): Check {
  const limit = RACK_LIMITS[r.vehicle]
  return { status: 'ask', word: 'Ask dealer', value: limit ? `${limit.lbs} lbs max` : 'No limit found', why: '' }
}

const RANK: Record<Status, number> = { no: 3, tight: 2, unk: 2, est: 0, ask: 0, ok: 0 }
const worstOf = (checks: Check[]) => checks.reduce((w, c) => (RANK[c.status] > RANK[w.status] ? c : w))

/** Three ways a garage can be too small: its depth, its door and the room beside the car. Parking is the worst of them. */
export function garageFit(r: DetailRow, a: Pick<Answers, 'depth' | 'door' | 'bay'>): { depth: Check; door: Check; sides: Check } {
  const len = num(r.length_in)
  const width = num(r.width_in)
  const mirrors = MIRROR_WIDTHS[r.vehicle]?.inches ?? null
  const grade = (spare: number, ok: number, tight: number): Status => (spare >= ok ? 'ok' : spare >= tight ? 'tight' : 'no')

  let depth = unknown('No figure', 'we have no length for it')
  if (len !== null) {
    const spare = a.depth * 12 - len
    depth = {
      status: grade(spare, GARAGE_OK_IN, GARAGE_TIGHT_IN),
      value: spare < 0 ? `${Math.round(-spare)} in over` : `${Math.round(spare)} in spare`,
      why: spare < 0 ? 'it is longer than your garage' : `it leaves ${Math.round(spare)} inches of garage to walk around`,
    }
  }

  let door = unknown('No figure', 'we have no width for it with the mirrors out')
  if (mirrors !== null) {
    const spare = a.door * 12 - mirrors
    door = {
      status: grade(spare, DOOR_OK_IN, 0),
      value: spare < 0 ? `${Math.ceil(-spare)} in over` : `${Math.floor(spare)} in spare`,
      why: spare < 0 ? 'it is wider than your garage door with its mirrors out' : `your garage door leaves ${Math.floor(spare)} inches in all beside its mirrors`,
    }
  } else if (width !== null) {
    // Nobody publishes the figure: clear it only if it fits with more mirror than any other car has
    const spare = a.door * 12 - width - MIRROR_ALLOWANCE_IN
    if (spare >= DOOR_OK_IN) door = { status: 'ok', value: `${Math.floor(spare)}+ in spare`, why: '' }
  }

  let sides = unknown('No figure', 'we have no width for it')
  if (width !== null) {
    const spare = a.bay * 12 - width
    sides = {
      status: grade(spare, SIDES_OK_IN, SIDES_TIGHT_IN),
      value: `${Math.max(0, Math.floor(spare))} in beside`,
      why: `your garage leaves ${Math.max(0, Math.floor(spare))} inches, both sides together, to open its doors`,
    }
  }
  return { depth, door, sides }
}

function fitChecks(r: DetailRow, a: Answers): Pick<Checks, 'seats' | 'third' | 'kids' | 'cargo' | 'park' | 'tow'> {
  const w = THIRD_ROW[a.who]
  const g = CARGO[a.stuff]
  const leg = num(r.third_row_legroom_in)
  const head = num(r.third_row_headroom_in)
  const cargo = num(r.cargo_behind_3rd_cu_ft)
  const tow = num(r.towing_lbs)

  let third = unknown('No figure', 'we have no third-row measurements for it')
  if (leg !== null && head !== null) {
    const short = Math.min(leg - w.leg, head - w.head)
    const limiting = leg < w.leg ? `${leg} inches of legroom` : `${head} inches of headroom`
    third = { status: short >= 0 ? 'ok' : short >= -THIRD_ROW_SLACK_IN ? 'tight' : 'no', value: `${leg} in`, why: `the third row is snug for ${w.text} (${limiting})` }
  }
  const park: Check = a.park === 'garage' ? worstOf(Object.values(garageFit(r, a))) : { status: 'ok', value: 'Outside', why: '' }
  return {
    seats: {
      status: a.people > r.seats ? 'no' : a.people === r.seats ? 'tight' : 'ok',
      value: `${r.seats} seats`,
      why: a.people > r.seats ? `it seats ${r.seats} and you need ${a.people}` : 'every seat is taken',
    },
    third,
    kids: kidsCheck(r, a),
    cargo: cargo === null
      ? unknown('No figure', 'we have no cargo figure for this version')
      : { status: cargo >= g.need ? 'ok' : cargo >= g.need * CARGO_TIGHT_SHARE ? 'tight' : 'no', value: `${cargo} cu ft`, why: `${cargo} cu ft behind the third row is short for ${g.text}` },
    park,
    tow: a.rack ? rackCheck(r) : tow === null
      ? a.tow ? unknown('No figure', 'we have no tow rating for it') : { status: 'ok', value: 'No figure', why: '' }
      : { status: tow >= a.tow ? 'ok' : 'no', value: `${fmt(tow)} lbs`, why: `it tows ${fmt(tow)} lbs and you need ${fmt(a.tow)}` },
  }
}

/** kWh from the wall per mile. An estimate: our battery sizes are usually gross (see the glossary). */
function wallEnergyPerMile(r: DetailRow): number | null {
  const kwh = num(r.battery_kwh)
  const mi = num(r.range_mi)
  return kwh === null || !mi ? null : kwh / mi / CHARGING_EFFICIENCY
}

function homeCheck(r: DetailRow, a: Answers): HomeCheck {
  if (a.home === 'none') {
    const mi = num(r.range_mi)
    const dc = num(r.dc_fast_charge_10_80_min)
    if (!mi || dc === null) return { ...unknown('No figure', 'we have no fast-charging time for it'), amount: null }
    const min = ((a.miles * 7) / (mi * HIGHWAY_SHARE * 0.7)) * dc
    return { status: min <= FAST_CHARGE_WEEK_MIN ? 'tight' : 'no', value: `${Math.round(min)} min/wk`, amount: min, why: `without home charging it needs about ${Math.round(min)} minutes a week at a fast charger` }
  }
  const per = wallEnergyPerMile(r)
  const ac = num(r.onboard_ac_kw)
  if (per === null || ac === null) return { status: 'est', value: 'No figure', amount: null, why: '' }
  const hours = (a.miles * per) / (a.home === '240' ? Math.min(ac, HOME_CHARGER_KW) : WALL_OUTLET_KW)
  return { status: 'est', value: `~${hours.toFixed(1)} hr`, amount: hours, why: '' }
}

function tripCheck(r: DetailRow, a: Answers): TripCheck {
  const mi = num(r.range_mi)
  const dc = num(r.dc_fast_charge_10_80_min)
  if (!mi || dc === null) return { ...unknown('No figure', 'we have no range or charging time for it'), stops: [], minutes: null }
  const real = mi * HIGHWAY_SHARE * (a.cold ? COLD_SHARE : 1)
  const first = real * 0.9 // leave full, arrive at 10%
  const leg = real * 0.7 // then 80% down to 10%
  const legs = Math.max(0, a.trip - first) / leg
  const minutes = legs * dc
  const stops = Array.from({ length: Math.ceil(legs) }, (_, i) => ({
    mile: Math.round(first + i * leg),
    minutes: Math.max(1, Math.round(Math.min(1, legs - i) * dc)),
  }))
  return {
    status: minutes <= TRIP_OK_MIN ? 'ok' : 'tight',
    value: stops.length ? `${Math.max(1, Math.round(minutes))} min` : 'No stops',
    why: `your longest drive needs ${Math.round(minutes)} minutes of charging`,
    stops, minutes,
  }
}

function costCheck(r: DetailRow, a: Answers, s: GuideSettings, all: Quoted): CostCheck {
  const { pay, apr, cap, cash } = moneyAnswers(a, s)
  const price = guidePrice(r, s.condition)
  const insurance = typedQuote(a.insurance[quoteKey(r, s.condition)])
  const per = wallEnergyPerMile(r)
  const electricity = per === null ? null : a.miles * DAYS_PER_MONTH * per * ELECTRICITY_PER_KWH

  let payment: number | null = null
  if (pay === 'loan') payment = price && loanPayment(price.mid - a.down, apr, a.term)
  if (pay === 'lease') payment = leaseQuote(r, a, s.condition)

  const isCash = pay === 'cash'
  const total = isCash ? price?.mid ?? null : payment === null ? null : payment + (insurance ?? 0)
  // What every car can be judged on right now, so no car looks cheaper for a missing quote
  const settled = all.insurance && (pay !== 'lease' || all.lease)
  const judged = isCash ? total : pay === 'lease' && !all.lease ? null : settled ? total : payment
  const limit = isCash ? cash : cap
  const base = {
    outTheDoor: price?.mid ?? null, outTheDoorLow: price?.low ?? null, outTheDoorHigh: price?.high ?? null,
    payment, insurance, total, electricity,
    compare: judged ?? price?.mid ?? Infinity,
  }
  const value = total === null ? (pay === 'lease' ? 'No quote yet' : 'No price') : isCash ? usd(total) : `${usd(total)}/mo${insurance === null ? ' + ins.' : ''}`
  if (!price && pay !== 'lease') return { ...base, ...unknown(value, 'we have no price for it') }
  if (judged === null) return { ...base, status: 'ask', value, why: '' }
  const over = judged - limit
  return {
    ...base,
    status: over > limit * OVER_BUDGET_TIGHT ? 'no' : over > 0 ? 'tight' : isCash || settled ? 'ok' : 'ask',
    value,
    why: isCash ? `it is ${usd(over)} over your cash` : `${settled ? 'it' : `the ${pay} alone`} runs ${usd(over)} a month over your ceiling`,
  }
}

/**
 * Monthly lease cost with the upfront money spread over the term; null until both numbers are typed.
 * The amount due at signing normally includes the first payment, so only what is beyond it is extra.
 */
export function leaseQuote(r: DetailRow, a: Answers, c: Condition): number | null {
  const key = leaseKey(r, c, a.leaseTerm)
  const monthly = typedQuote(a.lease[key])
  const due = typedAmount(a.due[key])
  return monthly === null || due === null ? null : monthly + Math.max(0, due - monthly) / a.leaseTerm
}

function checkCar(r: DetailRow, a: Answers, s: GuideSettings, all: Quoted): Checks {
  return { ...fitChecks(r, a), home: homeCheck(r, a), trip: tripCheck(r, a), cost: costCheck(r, a, s, all) }
}

/* ── The decision ── */

export interface Judged {
  row: DetailRow
  checks: Checks
  dealbreakers: number
  tight: number
}
export interface Verdict {
  /** In the shopper's order */
  cars: Judged[]
  /** Best first */
  order: Judged[]
  /** True while quotes are missing: the pick is provisional */
  open: boolean
}

export function tally(checks: Checks, keys?: readonly CheckKey[]): { dealbreakers: number; tight: number } {
  const st = (keys ?? (Object.keys(checks) as CheckKey[])).map((k) => checks[k].status)
  return { dealbreakers: st.filter((x) => x === 'no').length, tight: st.filter((x) => x === 'tight' || x === 'unk').length }
}

const byFit = (x: Judged, y: Judged) =>
  x.dealbreakers - y.dealbreakers || x.tight - y.tight || (x.checks.cost.compare === y.checks.cost.compare ? 0 : x.checks.cost.compare - y.checks.cost.compare)

/** Fewest dealbreakers, then fewest tight spots, then lowest cost, then the shopper's order. */
export function judge(rows: DetailRow[], a: Answers, s: GuideSettings): Verdict {
  const all: Quoted = {
    lease: rows.every((r) => leaseQuote(r, a, s.condition) !== null),
    insurance: rows.every((r) => typedQuote(a.insurance[quoteKey(r, s.condition)]) !== null),
  }
  const cars = rows.map((row) => {
    const checks = checkCar(row, a, s, all)
    return { row, checks, ...tally(checks) }
  })
  const { pay } = moneyAnswers(a, s)
  return { cars, order: [...cars].sort(byFit), open: pay !== 'cash' && !(all.insurance && (pay !== 'lease' || all.lease)) }
}

/** Checks that matter for these answers, in reading order. */
export function relevantChecks(a: Answers): CheckKey[] {
  return (Object.keys(CHECK_LABEL) as CheckKey[]).filter((k) => !(k === 'tow' && !a.tow && !a.rack) && !(k === 'kids' && !(a.rear + a.forward)) && !(k === 'park' && a.park !== 'garage'))
}

/** Checks the shopper has answered by a given step. */
export function checksByStep(step: number): CheckKey[] {
  const keys: CheckKey[] = []
  if (step >= 2) keys.push('seats', 'third', 'kids', 'cargo', 'park', 'tow')
  if (step >= 3) keys.push('home', 'trip')
  if (step >= 4) keys.push('cost')
  return keys
}

/** What counts against a car, dealbreakers first. */
export function concerns(c: Checks): string[] {
  const of = (st: Status[]) => Object.values(c).filter((x: Check) => st.includes(x.status)).map((x: Check) => x.why)
  return [...of(['no']), ...of(['tight', 'unk'])]
}

/** When a version falls short on seats or towing: the best other version of the same model that doesn't. */
export function betterVersion(pool: GuidePool, row: DetailRow, a: Answers, s: GuideSettings): { needed: boolean; row: DetailRow | null } {
  const fits = (r: DetailRow) => {
    const c = fitChecks(r, a)
    return c.seats.status !== 'no' && (c.tow.status === 'ok' || c.tow.status === 'ask')
  }
  if (fits(row)) return { needed: false, row: null }
  const options = pool.versions.filter((r) => r.vehicle === row.vehicle && fits(r)).map((r) => judge([r], { ...a, insurance: {}, lease: {}, due: {} }, s).cars[0])
  return { needed: true, row: options.sort(byFit)[0]?.row ?? null }
}

/* ── What would change the answer ── */

export interface Flip { label: string; change: Partial<Answers>; winner: DetailRow }

/** Single changes to the answers that hand the pick to another car with no dealbreakers; the first per question. */
export function flips(rows: DetailRow[], a: Answers, s: GuideSettings): Flip[] {
  const winner = judge(rows, a, s).order[0]
  if (!winner) return []
  const m = moneyAnswers(a, s)
  const tries: { label: string; change: Partial<Answers> }[] = [
    ...PEOPLE.filter((n) => n > Math.max(5, a.people)).map((n) => ({ label: `You regularly carry ${n} people`, change: { people: n } })),
    ...TOW_NEEDS.filter((t) => t.lbs > a.tow).map((t) => ({ label: `You need to tow ${fmt(t.lbs)} lbs`, change: { tow: t.lbs, rack: false } })),
    ...(a.tow ? [{ label: 'You skip the towing', change: { tow: 0 } }] : []),
    ...(a.who !== 'adults' ? [{ label: 'Adults ride in the third row', change: { who: 'adults' as const } }] : []),
    ...(!a.rear ? [{ label: 'You add an infant seat', change: { rear: 1 } }] : []),
    ...(a.stuff !== 'stroller' ? [{ label: 'The stroller comes along every day', change: { stuff: 'stroller' as const } }] : []),
    ...(m.pay === 'cash'
      ? [10000, 20000].map((n) => m.cash + n).filter((v) => v <= LIMITS.cash[1]).map((v) => ({ label: `You have ${usd(v)} in cash`, change: { cash: v } }))
      : [
          ...[100, 200, 300].map((n) => m.cap + n).filter((v) => v <= LIMITS.cap[1]).map((v) => ({ label: `You stretch to ${usd(v)} a month`, change: { cap: v } })),
          ...[100, 200].map((n) => m.cap - n).filter((v) => v >= LIMITS.cap[0]).map((v) => ({ label: `You cap it at ${usd(v)} a month`, change: { cap: v } })),
        ]),
    ...(!a.cold ? [{ label: 'You judge the long drive in winter', change: { cold: true } }] : []),
    ...(a.home !== 'none' ? [{ label: 'You can’t charge at home', change: { home: 'none' as const } }] : []),
  ]
  const out: Flip[] = []
  const seen = new Set<string>()
  for (const t of tries) {
    const key = Object.keys(t.change)[0]
    if (seen.has(key)) continue
    const next = judge(rows, { ...a, ...t.change }, s).order[0]
    if (next.dealbreakers || next.row.id === winner.row.id) continue
    seen.add(key)
    out.push({ ...t, winner: next.row })
  }
  return out
}

/* ── Strengths and drawbacks (step 1) ── */

const isNacs = (r: DetailRow) => /^(NACS|Tesla)/.test(r.charging_type)

export function plugText(r: DetailRow): string {
  return isNacs(r) ? 'Plugs straight into Superchargers' : 'Needs an adapter at Superchargers'
}

export function highlights(r: DetailRow, c: Condition): { up: string[]; down: string[] } {
  const up: string[] = []
  const down: string[] = []
  const tow = num(r.towing_lbs)
  const dc = num(r.dc_fast_charge_10_80_min)
  const cargo = num(r.cargo_behind_3rd_cu_ft)
  const mi = num(r.range_mi)
  const leg = num(r.third_row_legroom_in)
  const wid = num(r.width_in)
  const wide = MIRROR_WIDTHS[r.vehicle]?.inches
  const est = r.range_basis === 'manufacturer_estimate' ? ' (maker est.)' : ''
  if (tow !== null && tow >= 5000) up.push(`Tows ${fmt(tow)} lbs`)
  if (dc !== null && dc <= 26) up.push(`Fast charges 10–80% in ${dc} min`)
  if (cargo !== null && cargo >= 20) up.push(`${cargo} cu ft with every seat up`)
  if (mi !== null && mi >= 320) up.push(`${mi} miles of rated range${est}`)
  if (leg !== null && leg >= 33) up.push(`${leg} inches of third-row legroom`)
  if (c === 'preowned' && r.preowned_low !== null && r.preowned_low < 40000) up.push(`Starts at $${Math.round(r.preowned_low / 1000)}k`)
  if (c === 'new' && num(r.msrp) !== null && (r.msrp as number) < 55000) up.push(`Sticker of ${usd(r.msrp as number)}`)
  if (!up.length && isNacs(r)) up.push('Plugs straight into Superchargers')
  if (r.seats < 7) down.push(`Seats ${r.seats}, not 7`)
  if (tow !== null && tow < 3500) down.push(`Tows ${fmt(tow)} lbs`)
  if (dc !== null && dc >= 40) down.push(`${dc} min to fast charge`)
  if (cargo !== null && cargo < 12) down.push(`${cargo} cu ft behind the third row`)
  if (cargo === null) down.push('No cargo figure for this version')
  if (mi !== null && mi < 250) down.push(`${mi} miles of rated range${est}`)
  if (!isNacs(r)) down.push('Needs an adapter at Superchargers')
  if (wid !== null && wid > 80) down.push(`${wide ?? wid} inches wide${wide === undefined ? '' : ' with mirrors'}`)
  if (r.drivetrain === 'RWD') down.push('Rear-wheel drive only')
  return { up: up.slice(0, 2), down: down.slice(0, 2) }
}

/* ── Closing checklist (step 6) ── */

export interface ChecklistItem { id: string; text: string }
export interface Checklist { title: string; intro: string; items: ChecklistItem[] }

export function checklists(r: DetailRow, a: Answers, s: GuideSettings): Checklist[] {
  const isNew = s.condition === 'new'
  const { pay, apr } = moneyAnswers(a, s)
  const price = guidePrice(r, s.condition)
  const leg = num(r.third_row_legroom_in)
  const cargo = num(r.cargo_behind_3rd_cu_ft)
  const len = num(r.length_in)
  const { rear, forward } = carSeats(a)
  const rack = RACK_LIMITS[r.vehicle]
  const wide = MIRROR_WIDTHS[r.vehicle]?.inches
  const ours = !price ? '' : isNew ? ` Ours is ${usd(price.mid)} at full sticker.` : ` Ours lands between ${usd(price.low)} and ${usd(price.high)}.`
  return [
    {
      title: 'Test drive', intro: 'Try the things a spec sheet can’t settle.',
      items: [
        { id: 'legroom', text: `Put your tallest third-row rider back there for ten minutes.${leg === null ? '' : ` Legroom is ${leg} inches.`}` },
        { id: 'seats', text: rear
          ? `Install your own rear-facing seat behind the front passenger, slide the front seat to where you need it, and sit there.${rear > 1 ? ' Then do the same behind the driver.' : ''}`
          : 'Install your own car seats, if you use them. Seats differ, so no published test settles it.' },
        ...(rear + forward ? [{ id: 'seats-entry', text: 'With the car seats in, have a child climb into the third row and buckle up.' }] : []),
        ...(rear + forward > 2 ? [{ id: 'seats-across', text: 'If the second row is a bench, try three car seats across.' }] : []),
        { id: 'cargo', text: `With every seat up, load ${CARGO[a.stuff].text} behind the third row${cargo === null ? '. We have no figure for this version.' : ` (${cargo} cu ft).`}` },
        a.park === 'garage'
          ? { id: 'garage', text: `Measure your garage: its depth to the nearest thing on the floor, its door, and the room beside the car.${len === null ? '' : ` This car is ${len} inches long${wide === undefined ? '' : ` and ${wide} wide with its mirrors out`}.`}` }
          : { id: 'parking', text: 'Park it where it will live and check the charging cable reaches.' },
        ...(a.park === 'garage' ? [{ id: 'garage-doors', text: `Open a back door as far as your garage would let it${rear + forward ? ', then lift a car seat in and out' : ''}.` }] : []),
        ...(a.rack ? [{ id: 'liftgate', text: 'Bring your rack, if you own one, and check that the liftgate opens with it on.' }] : []),
        { id: 'highway', text: 'Drive it on the highway and watch the range estimate, not only the speed.' },
      ],
    },
    {
      title: 'Get quotes', intro: 'Same question, three dealers, in writing.',
      items: [
        { id: 'otd', text: `Ask for one out-the-door number.${ours}` },
        { id: 'addons', text: `${isNew ? 'Refuse a markup over sticker, and push' : 'Push'} back on add-ons you didn’t ask for: paint protection, nitrogen, etching.` },
        isNew
          ? { id: 'rebates', text: 'Ask which rebates and special rates apply this month, and what you give up if you take one.' }
          : { id: 'battery', text: 'Ask for a battery health report and how much battery warranty is left.' },
        ...(a.rack ? [
          { id: 'hitch', text: 'Ask whether this exact car has a hitch receiver, and what adding one costs if not.' },
          { id: 'rack', text: `Ask for the weight limit for a bike rack, not a trailer, and compare it with your rack plus bikes.${rack ? ` Tesla’s Model Y manual says ${rack.lbs} lbs, rack included, and requires its tow package.` : ''}` },
        ] : []),
        { id: 'recall', text: `Look up the VIN at nhtsa.gov/recalls and have open recalls fixed first.${r.vehicle === 'Cadillac VISTIQ' ? ' Cadillac recalled every VISTIQ in 2026 because the power-folding third row could trap a small passenger. Ask for proof of the repair.' : ''}` },
        { id: 'adapter', text: isNacs(r) ? 'Ask which charging adapters come with it.' : 'This one has a CCS port. Ask for the Supercharger adapter to be included.' },
        pay === 'lease'
          ? { id: 'lease', text: 'Get the lease in writing: selling price, money factor (the interest charge), residual (the car’s set value at the end), miles a year and cash due at signing.' }
          : { id: 'insurance', text: 'Get the insurance quote before you agree on a price.' },
      ],
    },
    {
      title: 'Sign and pick up', intro: 'Slow down for twenty minutes here.',
      items: [
        { id: 'contract', text: 'Check that the contract total matches the quote, line by line.' },
        pay === 'lease'
          ? { id: 'lease-terms', text: `Confirm the ${a.leaseTerm}-month term, the mileage allowance and the fee for each extra mile.` }
          : pay === 'loan'
            ? { id: 'loan-terms', text: `Confirm the rate and term: you planned on ${apr}% for ${a.term} months.` }
            : { id: 'title', text: 'Get a receipt for the full amount and confirm how the title will reach you.' },
        { id: 'keys', text: 'Collect both keys, the charging cable and any adapters.' },
        isNew
          ? { id: 'app', text: 'Set up the car’s app and your phone key before you leave.' }
          : { id: 'old-app', text: 'Have the previous owner’s app access removed and yours added before you leave.' },
        { id: 'first-charge', text: 'Stop at a fast charger on the way home, while the dealer is still open.' },
      ],
    },
  ]
}

/** Even the quickest of the three can't refill a normal day overnight. */
export const tooSlowAtHome = (v: Verdict) => {
  const hours = v.cars.map((c) => c.checks.home).filter((h) => h.status === 'est').map((h) => h.amount)
  return hours.length > 0 && hours.every((h) => h !== null && h > SLOW_CHARGE_HOURS)
}

export const gasPerMonth = (miles: number) => ((miles * DAYS_PER_MONTH) / COMPARISON_MPG) * GAS_PER_GALLON
