import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import WatchListTab from '@/components/tabs/WatchListTab'

const { details } = vi.hoisted(() => ({
  details: [] as { vehicle: string; msrp: number | null; destination: number | null }[],
}))

vi.mock('@/lib/data', () => ({
  DATA: { details, last_updated: '2026-12-01' },
  WATCHLIST_VEHICLES: ['Mercedes-Benz GLB Electric'],
  GOODBYELIST_VEHICLES: [],
  VEHICLE_CLASSES: {},
}))

function renderArrival(prices: [number | null, number | null][]) {
  details.splice(0, details.length, ...prices.map(([msrp, destination]) => ({
    vehicle: 'Mercedes-Benz GLB Electric', msrp, destination,
  })))
  return renderToStaticMarkup(createElement(WatchListTab)).match(/<article\b[^>]*>[\s\S]*?<\/article>/)?.[0] ?? ''
}

describe('News Radar arrival price', () => {
  it('labels the announced GLB MSRP as before delivery when fees are unknown', () => {
    expect(renderArrival([[49900, null], [52600, null]])).toContain('From, before delivery</span><span class="wl-price ">$49,900')
  })

  it('compares base MSRPs rather than mixing bases and totals when only one fee is known', () => {
    const html = renderArrival([[49900, 1450], [50500, null]])
    expect(html).toContain('From, before delivery</span><span class="wl-price ">$49,900')
    expect(html).not.toContain('From, with delivery')
  })

  it('uses the lowest delivered price when every priced trim has a fee', () => {
    expect(renderArrival([[49900, 1550], [50000, 1400], [null, null]]))
      .toContain('From, with delivery</span><span class="wl-price ">$51,400')
  })

  it('keeps the unpublished-price fallback when no MSRP is available', () => {
    expect(renderArrival([[null, null]])).toContain('Not announced')
  })
})
