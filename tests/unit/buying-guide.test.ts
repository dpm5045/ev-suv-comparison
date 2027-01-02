import { describe, expect, it } from 'vitest'
import { DATA, isWatchlistVehicle, type DetailRow } from '@/lib/data'
import { dataYear } from '@/lib/data-stories'
import { SPEED_DATING_DEFAULTS } from '@/lib/speed-dating'
import { budgetBuckets, budgetPrice } from '@/lib/selection'
import { CAR_SEAT_TESTS, carSeatFindings, carSeatTest, relatedTest } from '@/lib/car-seats'
import { MIRROR_ALLOWANCE_IN, mirrorWidth } from '@/lib/mirror-widths'
import {
  DEFAULT_ANSWERS, LOAN_RATES, betterVersion, carSeats, checklists, flips, garageFit, guidePool, guidePrice, guideQuery, highlights, judge, leaseKey, leaseQuote,
  loanPayment, moneyAnswers, parseGuideSettings, parseStep, pickCars, quoteKey, relevantChecks, sanitizeAnswers,
  type Answers, type GuideSettings,
} from '@/lib/buying-guide'

const USED: GuideSettings = { condition: 'preowned', budget: 'under60', pref1: 'range', pref2: 'storage' }
const NEW: GuideSettings = { ...USED, condition: 'new', budget: 'all' }
let n = 0
/** A car that passes every check for the default answers. */
const car = (p: Partial<DetailRow> = {}) => {
  n++
  return {
    id: `car-${n}`, vehicle: `Make Model${n}`, trim: 'Base', year: 2026, seats: 7, availability: 'new', drivetrain: 'AWD', charging_type: 'NACS',
    msrp: 50000, destination: 1500, otd_new: 51500 * 1.06 + 905, preowned_low: 38000, preowned_high: 42000,
    third_row_legroom_in: 33, third_row_headroom_in: 38, cargo_behind_3rd_cu_ft: 20, length_in: 198, width_in: 78, towing_lbs: 5000,
    range_mi: 300, battery_kwh: 100, onboard_ac_kw: 11, dc_fast_charge_10_80_min: 25, range_basis: 'unverified', ...p,
  } as unknown as DetailRow
}
const ans = (p: Partial<Answers> = {}): Answers => ({ ...DEFAULT_ANSWERS, ...p })
const one = (p: Partial<DetailRow>, a: Partial<Answers> = {}, s = USED) => judge([car(p)], ans(a), s).cars[0].checks
const params = (q: string) => new URLSearchParams(q)
const pool = (s: GuideSettings) => guidePool(DATA.details, s, { dataYear, exclude: isWatchlistVehicle })

describe('settings and cars from the URL', () => {
  it('falls back to the Speed Dating defaults', () => {
    expect(parseGuideSettings(params('budget=free&pref1=looks'))).toEqual(SPEED_DATING_DEFAULTS)
    expect(parseGuideSettings(params('pref1=sixseat'))).toMatchObject({ pref1: 'range', pref2: 'sixseat' })
    expect(['0', '7', '2.5', 'x', null].map(parseStep)).toEqual([1, 1, 1, 1, 1])
    expect(parseStep('4')).toBe(4)
  })
  it('round-trips through the query string', () => {
    expect(parseGuideSettings(params(guideQuery(NEW, { cars: ['a'], step: 3 })))).toEqual(NEW)
  })
  it('keeps valid ids, one per model, and tops up from the best matches', () => {
    const p = pool(USED)
    const [a, b, c, d] = p.matches
    expect(pickCars(p, null).map((r) => r.id)).toEqual([a, b, c].map((m) => m.row.id))
    expect(pickCars(p, `nope,${d.row.id}`).map((r) => r.id)).toEqual([d, a, b].map((m) => m.row.id))
    const twin = p.versions.find((r) => r.vehicle === a.vehicle && r.id !== a.row.id)!
    expect(pickCars(p, `${a.row.id},${twin.id}`).map((r) => r.vehicle)).toEqual([a, b, c].map((m) => m.vehicle))
  })
  it('handles no matches and one match', () => {
    const p = pool(USED)
    expect(pickCars({ matches: [], versions: [], pricedOut: [] }, 'x')).toEqual([])
    expect(pickCars({ ...p, matches: p.matches.slice(0, 1) }, null)).toHaveLength(1)
  })
  it('offers only versions sold in the chosen condition', () => {
    expect(pool(NEW).versions.every((r) => r.availability === 'new')).toBe(true)
  })
})

describe('fit checks', () => {
  it('seats: full is tight, short is a dealbreaker', () => {
    expect([6, 7, 5].map((people) => one({ seats: 6 }, { people }).seats.status)).toEqual(['tight', 'no', 'ok'])
  })
  it('third row: within 2 inches is tight, and headroom counts', () => {
    const at = (leg: number, head = 38) => one({ third_row_legroom_in: leg, third_row_headroom_in: head }, { who: 'adults' }).third
    expect([at(32), at(30), at(29.9), at(33, 34)].map((c) => c.status)).toEqual(['ok', 'tight', 'no', 'no'])
    expect(at(33, 34).why).toContain('34 inches of headroom')
  })
  it('a missing figure is never a fit, and counts like a tight spot', () => {
    const v = judge([car({ cargo_behind_3rd_cu_ft: null, third_row_headroom_in: null })], ans(), USED).cars[0]
    expect([v.checks.cargo.status, v.checks.third.status]).toEqual(['unk', 'unk'])
    expect(v.tight).toBe(2)
  })
  it('garage and towing', () => {
    expect([19, 18, 17].map((depth) => one({ length_in: 200 }, { depth }).park.status)).toEqual(['tight', 'tight', 'no'])
    expect(one({ length_in: 260 }, { park: 'out' }).park.status).toBe('ok')
    expect(one({ towing_lbs: 3500 }, { tow: 5000 }).tow.status).toBe('no')
  })
})

describe('newer versions above the budget', () => {
  it('names only newer years that truly cost more than the budget', () => {
    for (const condition of ['new', 'preowned'] as const) for (const b of budgetBuckets(condition)) {
      const s = { ...USED, condition, budget: b.id }
      const p = pool(s)
      if (b.id === 'all') expect(p.pricedOut).toEqual([])
      for (const r of p.pricedOut) {
        const listed = p.versions.filter((v) => v.vehicle === r.vehicle)
        expect(listed.length).toBeGreaterThan(0)
        expect(r.year).toBeGreaterThan(Math.max(...listed.map((v) => v.year)))
        expect(b.filter(budgetPrice(r, condition)!)).toBe(false)
        expect(budgetPrice(r, condition)!).toBeGreaterThan(Math.max(...listed.map((v) => budgetPrice(v, condition)!)))
      }
    }
  })
  it('a newer year with no used price, or a cheaper one, is never called too expensive', () => {
    const row = (year: number, low: number | null, used = 'x') => car({ id: `r${year}`, vehicle: 'Test', year, seats: 7, preowned_low: low, preowned_high: low, preowned_range: low ? `$${low} - $${low}` : used })
    const out = (rows: DetailRow[], budget: string) => guidePool(rows, { ...USED, budget }, { dataYear }).pricedOut.map((r) => r.year)
    const rows = [row(2024, 50000), row(2026, 66000), row(2027, null, 'No used market yet')]
    expect(out(rows, 'under60')).toEqual([2026])
    expect(out([row(2024, 70000), row(2026, 55000)], '60plus')).toEqual([])
  })
})

describe('garage width', () => {
  const X = { vehicle: 'Tesla Model X', width_in: 78.7 } // 89.4 with mirrors
  const fit = (p: Partial<DetailRow>, a: Partial<Answers> = {}) => garageFit(car(p), ans(a))
  it('every mirror figure is sourced, and wider than its body by less than the allowance', () => {
    const rows = DATA.details.filter((r) => mirrorWidth(r) && r.width_in !== null)
    expect(new Set(rows.map((r) => r.vehicle)).size).toBeGreaterThan(5)
    for (const r of rows) {
      const m = mirrorWidth(r)!
      expect(m.inches).toBeGreaterThan(r.width_in!)
      expect(m.inches - r.width_in!).toBeLessThanOrEqual(MIRROR_ALLOWANCE_IN)
      expect(m.source.url).toMatch(/^https:/)
      expect(m.source.evidence).toContain(String(m.inches))
    }
  })
  it('uses the figure for the model year: the R1S is listed wider from 2026', () => {
    expect([2024, 2025, 2026, 2027].map((year) => mirrorWidth({ vehicle: 'Rivian R1S', year })?.inches)).toEqual([87.1, 87.1, 88.4, 88.4])
  })
  it('the door is judged with the mirrors out', () => {
    expect([8, 9, 16].map((door) => fit(X, { door }).door.status)).toEqual(['tight', 'ok', 'ok'])
    expect(fit(X, { door: 8 }).door.value).toBe('6 in spare')
  })
  it('without a mirror figure, a door clears only with the full allowance, and is never a guess', () => {
    const p = { vehicle: 'Kia EV9', width_in: 77.9 }
    expect([8, 9].map((door) => fit(p, { door }).door.status)).toEqual(['unk', 'ok'])
    expect(fit(p, { door: 9 }).door.value).toBe('18+ in spare')
    expect(fit({ width_in: null }, {}).door.status).toBe('unk')
  })
  it('beside the car: 60 inches in all fits, under 36 is a dealbreaker', () => {
    expect([12, 11, 9].map((bay) => fit(X, { bay }).sides.status)).toEqual(['ok', 'tight', 'no'])
  })
  it('parking is one check: the worst of the three, and nothing when parked outside', () => {
    const check = (a: Partial<Answers>) => one({ ...X, length_in: 198 }, a)
    expect(check({}).park.status).toBe('ok')
    expect(check({ bay: 9 }).park).toMatchObject({ status: 'no', why: expect.stringContaining('open its doors') })
    expect(check({ door: 8, bay: 11 }).park).toMatchObject({ status: 'tight', why: expect.stringContaining('mirrors') })
    expect(check({ bay: 9, park: 'out' }).park.status).toBe('ok')
  })
})

describe('charging', () => {
  it('home charging is an estimate and never changes the pick', () => {
    const rows = [car({ battery_kwh: 300 }), car({ preowned_low: 39000 })]
    expect(judge(rows, ans(), USED).order[0].row).toBe(rows[0])
    expect(one({}).home.status).toBe('est')
  })
  it('without home charging, 90 minutes a week is the line', () => {
    expect(one({}, { home: 'none', miles: 40 }).home.status).toBe('tight')
    expect(one({}, { home: 'none', miles: 120 }).home.status).toBe('no')
  })
  it('stops: full first leg, then 10 to 80%, and winter adds more', () => {
    // 300 mi rated: 270 real, 243 first leg, 189 after that
    const t = one({}, { trip: 400 }).trip
    expect(t.stops).toEqual([{ mile: 243, minutes: 21 }])
    expect(one({}, { trip: 200 }).trip.stops).toEqual([])
    expect(one({}, { trip: 400, cold: true }).trip.minutes!).toBeGreaterThan(t.minutes!)
  })
})

describe('cost', () => {
  it('matches the site’s out-the-door price for every new car sold', () => {
    for (const r of pool(NEW).versions) expect(guidePrice(r, 'new')?.mid).toBe(r.otd_new)
  })
  it('never prices a car as new unless it is sold new', () => {
    expect(guidePrice(car({ availability: 'used_only' }), 'new')).toBeNull()
  })
  it('used: middle of the range', () => {
    expect(guidePrice(car(), 'preowned')?.mid).toBeCloseTo(40000 * 1.06 + 905)
  })
  it('loan math', () => {
    expect(loanPayment(30000, 6, 60)).toBeCloseTo(579.98, 2)
    expect(loanPayment(30000, 0, 60)).toBe(500)
    expect(loanPayment(-500, 6, 60)).toBe(0)
  })
  it('the first 10% over the ceiling is tight, more is a dealbreaker', () => {
    const loan = one({}).cost.payment!
    const at = (cap: number) => one({}, { cap }).cost.status
    expect([at(loan / 1.09), at(loan / 1.11), at(loan + 50)]).toEqual(['tight', 'no', 'ask'])
  })
  it('one insurance quote changes nothing until every car has one', () => {
    const rows = [car(), car({ preowned_low: 39000 })]
    const q = (r: DetailRow, v: string) => ({ [quoteKey(r, 'preowned')]: v })
    const partial = judge(rows, ans({ insurance: q(rows[0], '900') }), USED)
    expect(partial.order[0].row).toBe(rows[0])
    expect(partial.open).toBe(true)
    const full = judge(rows, ans({ insurance: { ...q(rows[0], '900'), ...q(rows[1], '100') } }), USED)
    expect(full.order[0].row).toBe(rows[1])
    expect(full.open).toBe(false)
  })
  it('a lease quote needs both numbers (0 due is a number), and belongs to its term', () => {
    const r = car()
    const k = leaseKey(r, 'new', 36)
    const q = (due?: string, leaseTerm = 36) => leaseQuote(r, ans({ pay: 'lease', leaseTerm, lease: { [k]: '600' }, due: due === undefined ? {} : { [k]: due } }), 'new')
    expect([q(), q(''), q('0'), q('600'), q('4200'), q('0', 24)]).toEqual([null, null, 600, 600, 700, null])
    // $3,600 at signing holds the first of 36 payments: (3600 + 35 × 600) / 36
    expect(q('3600')).toBeCloseTo(683.33, 2)
  })
  it('a lease falls back to a loan for used cars', () => {
    expect(moneyAnswers(ans({ pay: 'lease' }), USED).pay).toBe('loan')
    expect(moneyAnswers(ans({ pay: 'lease' }), NEW).pay).toBe('lease')
  })
  it('defaults follow the search until edited, even when set to the default', () => {
    expect(moneyAnswers(ans(), NEW).apr).toBe(LOAN_RATES.new)
    const { cap } = moneyAnswers(ans(), USED)
    expect(moneyAnswers(ans({ cap }), NEW).cap).toBe(cap)
    expect(moneyAnswers(ans(), NEW).cap).not.toBe(cap)
  })
  it('has a starting ceiling for every budget', () => {
    for (const s of [USED, NEW]) {
      const caps = budgetBuckets(s.condition).map((b) => moneyAnswers(ans(), { ...s, budget: b.id }).cap)
      expect(caps.every((c) => c > 0)).toBe(true)
    }
  })
})

describe('the decision', () => {
  it('dealbreakers, then tight spots, then cost, then the shopper’s order', () => {
    const rows = [car({ seats: 4, preowned_low: 20000 }), car({ seats: 5, preowned_low: 30000 }), car(), car(), car({ preowned_low: 36000 })]
    expect(judge(rows, ans(), USED).order.map((x) => rows.indexOf(x.row))).toEqual([4, 2, 3, 1, 0])
  })
  it('every suggested change really does change the pick, for every search', () => {
    for (const s of [USED, NEW]) for (const b of budgetBuckets(s.condition)) {
      const st = { ...s, budget: b.id }
      const rows = pickCars(pool(st), null)
      const a = ans()
      const now = judge(rows, a, st).order[0]?.row.id
      for (const f of flips(rows, a, st)) {
        const next = judge(rows, { ...a, ...f.change }, st).order[0]
        expect(next.row.id).toBe(f.winner.id)
        expect(next.row.id).not.toBe(now)
        expect(next.dealbreakers).toBe(0)
      }
    }
  })
  it('offers a better version only when one fits', () => {
    const six = car({ seats: 6, vehicle: 'A B' })
    const seven = car({ seats: 7, vehicle: 'A B' })
    const p = { matches: [], pricedOut: [], versions: [six, seven] }
    expect(betterVersion(p, six, ans({ people: 7 }), USED)).toEqual({ needed: true, row: seven })
    expect(betterVersion(p, seven, ans({ people: 7 }), USED).needed).toBe(false)
    expect(betterVersion({ ...p, versions: [six] }, six, ans({ people: 7 }), USED)).toEqual({ needed: true, row: null })
  })
})

describe('text for every car on offer', () => {
  it('has no holes, and marks maker-estimated ranges', () => {
    for (const s of [USED, { ...USED, budget: 'all' }, NEW]) for (const r of pool(s).versions) {
      const h = highlights(r, s.condition)
      const text = JSON.stringify([h, checklists(r, ans({ rack: true, rear: 2, forward: 1 }), s), judge([r], ans({ people: 7, tow: 5000, who: 'adults', rear: 1, forward: 2 }), s).cars[0].checks])
      expect(text).not.toMatch(/NaN|undefined|null (in|lbs|cu|miles)|Infinity/)
      expect(text).not.toContain('EPA')
      if (r.range_basis === 'manufacturer_estimate') {
        for (const t of [...h.up, ...h.down].filter((x) => x.includes('rated range'))) expect(t).toContain('(maker est.)')
      }
    }
  })
})

describe('car seats', () => {
  const r1s = { vehicle: 'Rivian R1S', year: 2024, seats: 7, trim: 'Adventure' }
  const buzz = { vehicle: 'Volkswagen ID. Buzz', year: 2025, seats: 6, trim: 'Pro S Plus' }
  const ev9 = { vehicle: 'Kia EV9', year: 2025, seats: 6, trim: 'GT-Line' }
  const kids = (p: Partial<DetailRow>, a: Partial<Answers>) => one(p, a).kids

  it('every record is sourced, and covers at least one version on the site', () => {
    for (const t of CAR_SEAT_TESTS) {
      for (const s of [t.source, ...(t.yearsSource ? [t.yearsSource] : [])]) {
        expect(s.url).toMatch(/^https:\/\//)
        expect(s.verified_on).toMatch(/^\d{4}-\d\d-\d\d$/)
        expect(s.evidence.length).toBeGreaterThan(10)
      }
      const [from, to] = t.covers.years
      const tested = Number(t.tested.slice(0, 4))
      expect(tested >= from && tested <= to).toBe(true)
      // Years past the tested one need their own source
      expect(from === to || !!t.yearsSource).toBe(true)
      // A grade below A always says what went wrong
      for (const f of [t.rearFacing, t.forwardFacing, t.thirdRow, t.entry]) expect(!!f.issue).toBe(f.grade !== 'A')
      expect(DATA.details.some((r) => carSeatTest(r) === t)).toBe(true)
    }
  })
  it('a test speaks only for the layout and years it covers', () => {
    expect(carSeatTest(ev9)).not.toBeNull()
    for (const p of [{ seats: 7 }, { year: 2026 }, { trim: 'GT-Line + 2nd Row Relaxation Package' }, { vehicle: 'Tesla Model X' }]) expect(carSeatTest({ ...ev9, ...p })).toBeNull()
    expect(kids({ ...ev9, seats: 7 }, { rear: 1 }).status).toBe('unk')
  })
  it('without car seats there is no check', () => {
    expect(relevantChecks(ans())).not.toContain('kids')
    expect(kids({}, {}).status).toBe('ok')
    expect(relevantChecks(ans({ forward: 1 }))).toContain('kids')
  })
  it('one rear-facing seat: an A fits, a B is tight and says why', () => {
    expect(kids(buzz, { people: 4, rear: 1 }).status).toBe('ok')
    expect(kids(r1s, { people: 4, rear: 1 })).toMatchObject({ status: 'tight', why: expect.stringContaining('move forward') })
  })
  it('a second rear-facing seat goes behind the driver, which no test covers', () => {
    expect(kids(buzz, { people: 4, rear: 2 }).status).toBe('unk')
  })
  it('seats beyond the second row use the third-row result and the way in', () => {
    const where = (p: typeof r1s, rear: number, forward: number, people: number) => carSeatFindings(p, { rear, forward, people }).map((f) => `${f.where}: ${f.grade}`)
    expect(where(ev9, 1, 2, 5)).toEqual(['Rear-facing, behind the front passenger: A', 'Forward-facing or booster, second row: A', 'Forward-facing or booster, third row: C', 'Getting to the third row: C'])
    // Two places untested, plus the EV9’s legroom warning
    expect(where(ev9, 3, 0, 5).filter((w) => w.endsWith('null'))).toHaveLength(3)
    // An older child rides behind two chairs, but still beside the seats on a bench
    expect(where(ev9, 1, 1, 5)).toContain('Getting to the third row: C')
    expect(where(r1s, 1, 1, 5).join()).not.toContain('Getting')
    expect(where({ ...ev9, trim: 'Land' }, 1, 2, 5)).toContain('Getting to the third row: null')
  })
  it('EV9: warns once someone has to sit behind a rear-facing seat', () => {
    const warned = (people: number, rear: number, forward = 0) => carSeatFindings(ev9, { people, rear, forward }).some((f) => f.snag)
    // Two rear-facing seats fill both chairs; or a full third row behind one
    expect([warned(5, 2, 1), warned(5, 2), warned(6, 2, 2), warned(6, 1)]).toEqual([true, true, true, true])
    // One third-row rider can sit behind the other chair
    expect([warned(5, 1), warned(5, 1, 2), warned(4, 2), warned(6, 0, 4)]).toEqual([false, false, false, false])
    expect(kids(ev9, { people: 6, rear: 1 })).toMatchObject({ status: 'tight', why: expect.stringContaining('practically no legroom') })
  })
  it('another year of the same layout is background, never scored', () => {
    for (const p of [{ ...r1s, year: 2027 }, { ...ev9, year: 2027 }]) {
      expect(kids(p, { rear: 1 }).status).toBe('unk')
      expect(relatedTest(p)?.found).toBeTruthy()
    }
    expect(relatedTest({ ...ev9, seats: 7 })).toMatchObject({ found: undefined })
  })
  it('more car seats than the rows can hold is a dealbreaker, tested or not', () => {
    expect(kids(ev9, { people: 6, rear: 2, forward: 3 }).status).toBe('no')
    expect(kids(r1s, { people: 6, rear: 2, forward: 3 })).toMatchObject({ status: 'no', why: expect.stringContaining('third row has 2') })
    expect(kids({ seats: 6 }, { people: 6, rear: 2, forward: 3 }).status).toBe('no')
    expect(kids({ seats: 7 }, { people: 6, rear: 2, forward: 3 }).status).toBe('unk')
  })
  it('never more car seats than passengers', () => {
    expect(carSeats({ people: 4, rear: 3, forward: 3 })).toEqual({ rear: 3, forward: 0, people: 4 })
  })
})

describe('bike rack', () => {
  it('never changes the pick or the tally, whatever a car tows', () => {
    const rows = [car({ towing_lbs: null }), car({ towing_lbs: 9000 })]
    const v = judge(rows, ans({ rack: true }), USED)
    expect(v.order[0].row).toBe(rows[0])
    expect(v.cars.map((c) => [c.checks.tow.status, c.tight])).toEqual([['ask', 0], ['ask', 0]])
  })
  it('adds its questions to the checklist', () => {
    const ids = (a: Partial<Answers>) => checklists(car(), ans(a), USED).flatMap((l) => l.items.map((i) => i.id))
    expect(ids({ rack: true })).toEqual(expect.arrayContaining(['hitch', 'rack', 'liftgate']))
    expect(ids({})).not.toContain('hitch')
    expect(new Set(ids({ rack: true, rear: 2, forward: 1 })).size).toBe(ids({ rack: true, rear: 2, forward: 1 }).length)
  })
})

describe('stored answers', () => {
  it('keeps what is valid and drops the rest', () => {
    expect(sanitizeAnswers(null)).toEqual(DEFAULT_ANSWERS)
    expect(sanitizeAnswers({ people: 7, who: 'dogs', miles: 'far', cap: 1e9, apr: 0, cold: 'yes', insurance: { a: '90', b: 4 } }))
      .toEqual({ ...DEFAULT_ANSWERS, people: 7, apr: 0, insurance: { a: '90' } })
    expect(sanitizeAnswers({ rear: 9, forward: 2, rack: true, tow: 3500, door: 10, bay: 40 })).toEqual({ ...DEFAULT_ANSWERS, forward: 2, tow: 3500 })
  })
})
