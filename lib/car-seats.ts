/**
 * Published car-seat tests for the buying guide. Plan: docs/plans/buying-guide-car-seats.md.
 *
 * Cars.com's Car Seat Check puts the same three seats in every car: a Chicco
 * KeyFit 30 infant seat, a Graco Contender 65 convertible and a Graco
 * TurboBooster. The rear-facing seats go behind the front passenger, with the
 * driver's seat set for a 6-foot driver. Grades are Cars.com's; the findings
 * are our summaries of its text.
 *
 * A test speaks only for the layout and model years in `covers`. Everything
 * else, a second rear-facing seat behind the driver included, is not known.
 */
import type { DetailRow } from './data'

export type Grade = 'A' | 'B' | 'C' | 'D' | 'F'
/** One tested fit: the grade, and the problem found in words unless it was an A */
export interface Fit { grade: Grade; issue?: string }

export interface CarSeatTest {
  vehicle: string
  /** The car Cars.com tested */
  tested: string
  covers: {
    /** First and last model year. Past the tested year only where the tester says the car hardly changed (`yearsSource`): an anchor rating that carries over says nothing about legroom */
    years: readonly [number, number]
    /** Stands for the second row: in the cars listed here each seat count has one layout */
    seats: 6 | 7
    /** Versions with a different second row */
    notTrim?: RegExp
    /** The third-row entry grade is about a power-sliding seat that only these trims were shown to have */
    entryTrim?: RegExp
  }
  secondRow: 'captain’s chairs' | 'bench'
  rearFacing: Fit
  forwardFacing: Fit
  thirdRow: Fit
  entry: Fit
  /** What the test found for a third-row rider right behind a rear-facing seat, where it said */
  behindRearFacing?: string
  threeAcross: string
  /** Seats with lower anchors, by row */
  anchors: string
  source: { label: string; url: string; verified_on: string; evidence: string }
  yearsSource?: { label: string; url: string; verified_on: string; evidence: string }
}

const A: Fit = { grade: 'A' }
const fit = (grade: Grade, issue: string): Fit => ({ grade, issue })
const CHAIRS = 'The second row has two chairs, so three across isn’t possible.'
const ANCHORS_2_2 = 'Lower anchors: two seats in the second row, two in the third.'

/** Each fit is the lower of the grades it stands for: infant and rear-facing convertible; forward-facing convertible and booster. */
export const CAR_SEAT_TESTS: readonly CarSeatTest[] = [
  {
    vehicle: 'Kia EV9', tested: '2024 GT-Line', secondRow: 'captain’s chairs',
    covers: { years: [2024, 2025], seats: 6, notTrim: /Relaxation/, entryTrim: /^GT-Line/ },
    rearFacing: A, forwardFacing: A,
    thirdRow: fit('C', 'a booster fits poorly in the third row, and its buckles are hard for small children'),
    entry: fit('C', 'the second-row power seat is slow to move and leaves a small opening to the third row'),
    behindRearFacing: 'a rear-facing seat leaves practically no legroom for whoever sits behind it in the third row',
    threeAcross: CHAIRS, anchors: ANCHORS_2_2,
    source: {
      label: 'Cars.com, 2024 EV9', url: 'https://www.cars.com/articles/how-do-car-seats-fit-in-a-2024-kia-ev9-484686', verified_on: '2027-01-01',
      evidence: 'We had no trouble installing the infant seat in the second row thanks to easy-access lower anchors and ample legroom.',
    },
    yearsSource: {
      label: 'Cars.com on the 2025 EV9', url: 'https://www.cars.com/articles/how-do-car-seats-fit-in-a-2025-kia-ev9-518678', verified_on: '2027-01-01',
      evidence: 'This Car Seat Check was published in June 2024 about the 2024 Kia EV9; little has changed for 2025.',
    },
  },
  {
    vehicle: 'Hyundai IONIQ 9', tested: '2026 Calligraphy', secondRow: 'captain’s chairs',
    covers: { years: [2026, 2026], seats: 6, entryTrim: /Calligraphy/ },
    rearFacing: A, forwardFacing: A,
    thirdRow: fit('C', 'a booster fits poorly in the third row, and legroom there is very tight'),
    entry: fit('B', 'the second-row power seat is slow and leaves a small opening to the third row'),
    threeAcross: CHAIRS, anchors: ANCHORS_2_2,
    source: {
      label: 'Cars.com, 2026 IONIQ 9', url: 'https://www.cars.com/articles/how-do-car-seats-fit-in-a-2026-hyundai-ioniq-9-512644', verified_on: '2027-01-01',
      evidence: 'This seat was easy to install, and our 5-foot-7-inch front passenger had plenty of legroom in front of it.',
    },
  },
  {
    vehicle: 'Rivian R1S', tested: '2024, seven seats', secondRow: 'bench',
    covers: { years: [2024, 2024], seats: 7 },
    rearFacing: fit('B', 'the front passenger seat has to move forward for a rear-facing seat'),
    forwardFacing: fit('B', 'the second-row buckles are floppy, so a child in a booster may need help'),
    thirdRow: fit('B', 'the third-row head restraints can push a car seat off the seatback, and legroom is very tight with the second row slid back'),
    entry: fit('B', 'the step up is high and the path to the third row is small'),
    threeAcross: 'Three seats did not fit across the second row.', anchors: ANCHORS_2_2,
    source: {
      label: 'Cars.com, 2024 R1S', url: 'https://www.cars.com/articles/how-do-car-seats-fit-in-a-2024-rivian-r1s-486190', verified_on: '2027-01-01',
      evidence: 'To install this seat, we had to move the front seat forward a bit to accommodate it.',
    },
  },
  {
    vehicle: 'Volvo EX90', tested: '2025, seven seats', secondRow: 'bench',
    covers: { years: [2025, 2025], seats: 7 },
    rearFacing: A,
    forwardFacing: fit('B', 'the fixed second-row head restraints push a forward-facing seat or booster off the seatback'),
    thirdRow: fit('B', 'the fixed third-row head restraints push a car seat off the seatback'),
    entry: fit('B', 'the second-row seats are heavy to move and leave a small opening to the third row'),
    threeAcross: 'Three seats did not fit across the second row, but narrower ones might.', anchors: ANCHORS_2_2,
    source: {
      label: 'Cars.com, 2025 EX90', url: 'https://www.cars.com/articles/how-do-car-seats-fit-in-a-2025-volvo-ex90-515653', verified_on: '2027-01-01',
      evidence: 'Our 5-foot-6-inch front passenger had enough legroom in front of it to be comfortable.',
    },
  },
  {
    vehicle: 'Volkswagen ID. Buzz', tested: '2025, six seats', secondRow: 'captain’s chairs',
    covers: { years: [2025, 2025], seats: 6 },
    rearFacing: A, forwardFacing: A,
    thirdRow: fit('B', 'the third-row head restraint keeps a high-back booster off the seatback'),
    entry: A,
    threeAcross: CHAIRS, anchors: ANCHORS_2_2,
    source: {
      label: 'Cars.com, 2025 ID. Buzz', url: 'https://www.cars.com/articles/how-do-car-seats-fit-in-a-2025-volkswagen-id-buzz-505728', verified_on: '2027-01-01',
      evidence: 'our 5-foot-7-inch front passenger had ample legroom ahead of it.',
    },
  },
  {
    vehicle: 'Cadillac Escalade IQ', tested: '2026, seven seats', secondRow: 'captain’s chairs',
    covers: { years: [2026, 2026], seats: 7 },
    rearFacing: A,
    forwardFacing: fit('B', 'the fixed second-row head restraints push a forward-facing seat or booster off the seatback'),
    thirdRow: fit('B', 'the third row has no lower anchors, and its head restraints push a car seat off the seatback'),
    entry: A,
    threeAcross: CHAIRS, anchors: 'Lower anchors: two seats in the second row, none in the third.',
    source: {
      label: 'Cars.com, 2026 Escalade IQ', url: 'https://cars.com/articles/how-do-car-seats-fit-in-a-2026-cadillac-escalade-iq-520539/', verified_on: '2027-01-01',
      evidence: 'our 5-foot-6-inch front passenger had ample legroom in front of the car seat.',
    },
  },
]

/** Tests of an earlier design: linked as background, never scored. */
const OLDER_TESTS: Record<string, { label: string; url: string }> = {
  'Tesla Model X': { label: 'Cars.com, 2019 Model X', url: 'https://www.cars.com/articles/how-do-car-seats-fit-in-a-2019-tesla-model-x-412225' },
  'Tesla Model Y (3-Row)': { label: 'Cars.com, 2021 Model Y', url: 'https://www.cars.com/articles/how-do-car-seats-fit-in-a-2021-tesla-model-y-436721' },
}

type Version = Pick<DetailRow, 'vehicle' | 'year' | 'seats' | 'trim'>

/** The test that speaks for this exact version, if any. */
export function carSeatTest(r: Version): CarSeatTest | null {
  return CAR_SEAT_TESTS.find(({ vehicle, covers: c }) =>
    vehicle === r.vehicle && r.year >= c.years[0] && r.year <= c.years[1] && r.seats === c.seats && !c.notTrim?.test(r.trim)) ?? null
}

const REAR_FACING_OK = 'it fits, and the front passenger keeps enough legroom'

/**
 * For a version no test covers: a test of another year, layout or design, to
 * read and not to score. `found` is its rear-facing result, given only when
 * the seating layout is the same.
 */
export function relatedTest(r: Version): { label: string; url: string; found?: string } | null {
  const t = CAR_SEAT_TESTS.find((x) => x.vehicle === r.vehicle)
  if (!t) return OLDER_TESTS[r.vehicle] ?? null
  const sameLayout = r.seats === t.covers.seats && !t.covers.notTrim?.test(r.trim)
  return { ...t.source, found: sameLayout ? t.rearFacing.issue ?? REAR_FACING_OK : undefined }
}

/** No tested car fit three across, so the guide puts two in the second row. */
const SECOND_ROW_SPOTS = 2

/** `grade` is null when nothing was tested there; `blocked` when there is no seat for it at all; `snag` for a problem found but not graded */
export interface CarSeatFinding { where: string; grade: Grade | null; text: string; blocked?: true; snag?: true }

/**
 * Where each car seat goes, and what the test found there. Rear-facing seats
 * take the second row first: one behind the front passenger, as tested, then
 * one behind the driver, which was not. The way into the third row counts once
 * a car seat, or anyone else the second row has no place for, rides there.
 */
export function carSeatFindings(r: Version, { rear, forward, people }: { rear: number; forward: number; people: number }): CarSeatFinding[] {
  if (rear + forward === 0) return []
  const behindFrontRow = r.seats - 2
  if (rear + forward > behindFrontRow) {
    return [{ where: 'Too many car seats', grade: null, blocked: true, text: `it has ${behindFrontRow} seats behind the front row, and you need ${rear + forward} for car seats` }]
  }
  const t = carSeatTest(r)
  if (!t) return [{ where: 'Any row', grade: null, text: 'we found no car-seat test of this version' }]
  const out: CarSeatFinding[] = []
  const add = (where: string, f: Fit, good: string) => out.push({ where, grade: f.grade, text: f.issue ?? good })
  const thirdRowSeats = behindFrontRow - (t.secondRow === 'bench' ? 3 : 2)
  if (rear + forward - SECOND_ROW_SPOTS > thirdRowSeats) {
    return [{ where: 'Too many car seats', grade: null, blocked: true, text: `three car seats did not fit across its second row, and the third row has ${thirdRowSeats} seats` }]
  }
  const spots = Math.max(0, SECOND_ROW_SPOTS - rear)
  if (rear > 0) add('Rear-facing, behind the front passenger', t.rearFacing, REAR_FACING_OK)
  if (rear > 1) out.push({ where: 'Rear-facing, behind the driver', grade: null, text: 'a second rear-facing seat, behind the driver, wasn’t tested' })
  if (rear > SECOND_ROW_SPOTS) out.push({ where: 'Rear-facing, third row', grade: null, text: 'a rear-facing seat in the third row wasn’t tested' })
  if (forward > 0 && spots > 0) add('Forward-facing or booster, second row', t.forwardFacing, 'both kinds fit well')
  if (forward > spots) add('Forward-facing or booster, third row', t.thirdRow, 'both kinds fit well')
  const thirdRowRiders = Math.max(rear + forward - SECOND_ROW_SPOTS, people - 2 - (behindFrontRow - thirdRowSeats))
  // Someone has to sit behind a rear-facing seat once the other third-row places are taken
  if (t.behindRearFacing && rear > 0 && thirdRowRiders > thirdRowSeats - Math.min(rear, SECOND_ROW_SPOTS)) {
    out.push({ where: 'Third row, behind a rear-facing seat', grade: null, snag: true, text: t.behindRearFacing })
  }
  if (thirdRowRiders > 0) {
    if (t.covers.entryTrim && !t.covers.entryTrim.test(r.trim)) out.push({ where: 'Getting to the third row', grade: null, text: 'getting to the third row wasn’t tested on this trim' })
    else add('Getting to the third row', t.entry, 'the way in is easy')
  }
  return out
}
