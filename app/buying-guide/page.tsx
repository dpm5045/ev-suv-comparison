import { Suspense } from 'react'
import type { Metadata } from 'next'
import Header from '@/components/Header'
import BuyingGuideClient from '@/components/pages/BuyingGuideClient'
import { SITE_URL } from '@/lib/slugs'

export const metadata: Metadata = {
  title: 'Buyer’s Guide: Which 3-Row EV Fits Your Life?',
  description:
    'Take your shortlist of three-row EVs, new or pre-owned, and check them against your family, garage, charging, longest drive and monthly budget to find the one to buy.',
  alternates: { canonical: `${SITE_URL}/buying-guide` },
}

/** What crawlers and slow connections get before the guide itself (which depends on the URL and the shopper's device). */
function Intro() {
  return (
    <>
      <Header activeTab="guide" />
      <main className="main bg-guide">
        <div className="bg-head">
          <h1 className="page-title">Three go in. One comes home.</h1>
          <p className="page-desc">
            Take your shortlist of three-row EVs, new or pre-owned, and check them against your family, your garage, your charging, your longest drive and your monthly budget. Six steps, and your answers stay on your device.
          </p>
        </div>
      </main>
    </>
  )
}

export default function BuyingGuidePage() {
  return (
    <Suspense fallback={<Intro />}>
      <BuyingGuideClient />
    </Suspense>
  )
}
