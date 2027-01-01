'use client'

import { useCallback, useEffect, useRef } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  GUIDE_STEPS, LAST_STEP, checksByStep, guidePool, guideQuery, judge, parseGuideSettings, parseStep, pickCars, tally,
  type GuideSettings,
} from '@/lib/buying-guide'
import { DATA, OTD_FIXED_FEES, isWatchlistVehicle, type DetailRow } from '@/lib/data'
import { dataYear } from '@/lib/data-stories'
import { fmtDate } from '@/lib/utils'
import Header from '../Header'
import { ShortBadge, TallyTag } from '../guide/parts'
import { Charging, GoGetIt, RealCost, TheOne, YourLife, YourThree, type StepProps } from '../guide/steps'
import { markReached, resetGuide, useGuideState } from '../guide/store'

const STEPS = [YourThree, YourLife, Charging, RealCost, TheOne, GoGetIt]
const NEXT = ['Next: your life', 'Next: charging', 'Next: real cost', 'See the one', 'Go get it']

export default function BuyingGuideClient() {
  const router = useRouter()
  const params = useSearchParams()
  const { answers, done, reached } = useGuideState()

  // ~165 rows: cheap enough to work out on each render (see OverviewTab)
  const settings = parseGuideSettings(params)
  const step = parseStep(params.get('step'))
  const pool = guidePool(DATA.details, settings, { dataYear, exclude: isWatchlistVehicle })
  const rows = pickCars(pool, params.get('cars'))

  const url = (s: GuideSettings, cars: DetailRow[], n: number) => `/buying-guide?${guideQuery(s, { cars: cars.map((r) => r.id), step: n })}`
  const href = (n: number) => url(settings, rows, n)
  const homeHref = `/?${guideQuery(settings)}`

  useEffect(() => markReached(step), [step])

  // A new step starts at the top, with focus on its heading (not on first load)
  const body = useRef<HTMLDivElement>(null)
  const shown = useRef(step)
  const focusStep = useCallback(() => {
    window.scrollTo(0, 0)
    body.current?.querySelector('h1')?.focus({ preventScroll: true })
  }, [])
  useEffect(() => {
    if (shown.current === step) return
    shown.current = step
    focusStep()
  }, [step, focusStep])

  if (rows.length === 0) {
    return (
      <>
        <Header activeTab="guide" />
        <main className="main bg-guide">
          <div className="bg-head">
            <h1 className="page-title">No matches to compare yet.</h1>
            <p className="page-desc">Nothing fits that search. Widen it in Speed Dating, then come back with your top three.</p>
          </div>
          <div className="bg-row"><Link href="/" className="bg-go">Back to Speed Dating</Link></div>
        </main>
      </>
    )
  }

  const verdict = judge(rows, answers, settings)
  const Step = STEPS[step - 1]
  const props: StepProps = {
    settings, pool, rows, answers, verdict, done, homeHref, href,
    setCars: (next) => router.replace(url(settings, next, step), { scroll: false }),
    setSettings: (s) => router.replace(`/buying-guide?${guideQuery(s, { step })}`, { scroll: false }),
  }
  const seen = checksByStep(Math.max(step, reached))

  // Shown above and below each step, so moving on never takes a scroll
  const back = step > 1
    ? <Link href={href(step - 1)} scroll={false} className="bg-link">Back</Link>
    : <Link href={homeHref} className="bg-link">Back to Speed Dating</Link>
  const next = step < LAST_STEP && <Link href={href(step + 1)} scroll={false} className="bg-go">{NEXT[step - 1]}</Link>

  return (
    <>
      <Header activeTab="guide" />
      <main className="main bg-guide">
        <nav className="bg-steps" aria-label="Guide steps">
          {GUIDE_STEPS.map((name, i) => (
            <Link key={name} href={href(i + 1)} scroll={false} prefetch={false} aria-current={step === i + 1 ? 'step' : undefined}
              className={`bg-step${i + 1 <= reached ? ' bg-step--done' : ''}`}>
              <span>{name}</span>
            </Link>
          ))}
        </nav>
        <p className="bg-step-name" aria-hidden="true">Step {step} of {LAST_STEP}: {GUIDE_STEPS[step - 1]}</p>
        <div className="bg-top">
          {step > 1 && (
            <div className="bg-tally" role="group" aria-label="Your cars so far">
              {verdict.cars.map((c) => (
                <span key={c.row.id} className="bg-pair"><ShortBadge vehicle={c.row.vehicle} /><TallyTag tally={tally(c.checks, seen)} open={verdict.open && seen.includes('cost')} /></span>
              ))}
            </div>
          )}
          <div className="bg-top-nav">{back}{next}</div>
        </div>

        <div ref={body} className="bg-body"><Step {...props} /></div>

        <div className="bg-foot">
          {back}
          <div className="bg-row">
            <button type="button" className="bg-link" onClick={() => {
              resetGuide()
              router.push(`/buying-guide?${guideQuery(settings)}`, { scroll: false })
              if (step === 1) focusStep()
            }}>Start over</button>
            {next}
          </div>
        </div>
        <p className="bg-fine">
          Specs and prices from our data of {fmtDate(DATA.last_updated)}. Out-the-door prices add Pennsylvania’s 6% tax and ${OTD_FIXED_FEES} in fees, so yours will differ elsewhere.
          The limits for legroom, cargo, garage space and charging are our rules of thumb. Your answers stay on this device.
        </p>
      </main>
    </>
  )
}
