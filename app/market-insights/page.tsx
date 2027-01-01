import { Suspense } from 'react'
import type { Metadata } from 'next'
import Header from '@/components/Header'
import PageHeader from '@/components/PageHeader'
import MarketStories, { shownStories } from '@/components/MarketStories'
import { numberWord } from '@/lib/data-stories'
import DataExplorer from '@/components/DataExplorer'
import { DATA } from '@/lib/data'
import { SITE_URL } from '@/lib/slugs'
import { fmtDate } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'The 3-Row EV Market in Charts',
  description:
    'What the data says about choice, price, range, used prices and third-row space in three-row electric SUVs, with a tool to plot every trim yourself.',
  alternates: { canonical: `${SITE_URL}/market-insights` },
}

export default function DataPage() {
  return (
    <Suspense>
      <Header activeTab="data" />
      <main className="main">
        <div className="ds-column">
          <PageHeader eyebrow={`Market Insights · Updated ${fmtDate(DATA.last_updated)}`} title={`The three-row EV market, in ${numberWord(shownStories().length)} charts.`}>
            What our data shows about choice, price, range and space. Below the charts, you can plot every trim
            yourself.
          </PageHeader>
          <MarketStories />
        </div>

        <section id="explore" className="ds-explore">
          <div className="ds-rule" />
          <div className="ds-kicker ds-kicker--accent">Explore it yourself</div>
          <DataExplorer />
        </section>
      </main>
    </Suspense>
  )
}
