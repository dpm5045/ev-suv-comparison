import type { DetailRow } from './data'

/**
 * Overall width with the mirrors out, for the Buyer's Guide garage check.
 * `width_in` in ev-data.json leaves the mirrors out, and the mirrors are what
 * meets the garage door first. One figure per model, except where a maker's figure
 * changed with the model year (`from`). Plan: docs/plans/buying-guide.md.
 */
export interface MirrorWidth { inches: number; source: { label: string; url: string; verified_on: string; evidence: string } }

const src = (label: string, url: string, evidence: string) => ({ label, url, verified_on: '2027-01-01', evidence })
const TESLA_Y = src('Tesla, Model Y manual', 'https://www.tesla.com/ownersmanual/modely/en_ca/GUID-1E76B638-7B12-4D9A-8767-94B7F1E92A0E.html', 'Overall Width: Including mirrors 83.8 in, 2129 mm')

const MIRROR_WIDTHS: Record<string, MirrorWidth> = {
  'Tesla Model X': { inches: 89.4, source: src('Tesla, Model X manual', 'https://www.tesla.com/ownersmanual/modelx/en_mo/GUID-91E5877F-3CD2-4B3B-B2B8-B5DB4A6C0A05.html', 'Overall Width (including mirrors) 89.4 in, 2,271 mm') },
  'Tesla Model Y (3-Row)': { inches: 83.8, source: TESLA_Y },
  'Tesla Model Y L': { inches: 83.8, source: TESLA_Y },
  'Volvo EX90': { inches: 83.2, source: src('Volvo', 'https://volvocars.com/us/cars/ex90-electric/specifications/', 'Width (mirrors incl) 83.2 in') },
  'Cadillac Escalade IQ': { inches: 94.1, source: src('Cadillac', 'https://www.cadillac.com/electric/escalade-iq/specs', 'WIDTH WITH MIRRORS 94.1"') },
  'Cadillac VISTIQ': { inches: 86.7, source: src('Cadillac', 'https://www.cadillac.com/electric/vistiq/specs', 'WIDTH WITH MIRRORS 86.73"') },
  'Mercedes-Benz EQS SUV': { inches: 84.9, source: src('Mercedes-Benz', 'https://media.mbusa.com/releases/release-2f4468bf3e26c13ea97feb134909596b-eqs-580-4matic-suv-technical-specifications', 'Exterior Dimensions (in): Width (w/ mirrors) 84.9') },
  'Rivian R1S': { inches: 87.1, source: src('Edmunds', 'https://www.edmunds.com/rivian/r1s/2024/features-specs', 'Overall width with mirrors 87.1 in.') },
  'Volkswagen ID. Buzz': { inches: 87, source: src('Edmunds', 'https://www.edmunds.com/volkswagen/id-buzz/2025/features-specs', 'Overall width with mirrors 87.0 in.') },
  'Lucid Gravity': { inches: 87.2, source: src('Kelley Blue Book', 'https://www.kbb.com/lucid/gravity/2026/specs', 'Width with mirrors 87.2 inches') },
  'VinFast VF9': { inches: 88.7, source: src('Kelley Blue Book', 'https://www.kbb.com/vinfast/vf-9/2024/specs', 'Width with mirrors 88.7 inches') },
  // No figure for the Kia EV9 or Hyundai IONIQ 9: Kelley Blue Book labels their body widths "with mirrors"
}

/** Where a later model year is listed wider. */
const LATER: Record<string, MirrorWidth & { from: number }> = {
  // Edmunds lists the 2026 R1S at 88.4 inches too
  'Rivian R1S': { from: 2026, inches: 88.4, source: src('Rivian', 'https://rivian.com/compare', 'Width (with mirrors) 88.4 in') },
}

export function mirrorWidth(r: Pick<DetailRow, 'vehicle' | 'year'>): MirrorWidth | undefined {
  const later = LATER[r.vehicle]
  return later && r.year >= later.from ? later : MIRROR_WIDTHS[r.vehicle]
}

/** More than the mirrors add on any car above: what we allow for where nobody publishes the figure. */
export const MIRROR_ALLOWANCE_IN = 12
