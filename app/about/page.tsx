import type { Metadata } from 'next'
import Link from 'next/link'
import { DATA, WATCHLIST_VEHICLES, isWatchlistVehicle } from '@/lib/data'
import { getUniqueVehicles, SITE_URL } from '@/lib/slugs'
import Header from '@/components/Header'
import Breadcrumb from '@/components/Breadcrumb'

const vehicleCount = getUniqueVehicles().length
const watchlistCount = WATCHLIST_VEHICLES.length
const activeCount = vehicleCount - watchlistCount
const trimCount = DATA.details.length
const activeTrimCount = DATA.details.filter(d => !isWatchlistVehicle(d.vehicle)).length

export const metadata: Metadata = {
  title: 'About',
  description: 'About the 3-Row EV Comparison Tool — mission, data sources and methodology.',
  alternates: { canonical: `${SITE_URL}/about` },
}

export default function AboutPage() {
  return (
    <>
      <Header activeTab="about" />
      <main className="info-page">
        <Breadcrumb items={[
          { label: 'Home', href: '/' },
          { label: 'About' },
        ]} />

        <h1 className="section-title">About This Tool</h1>

        <div className="info-content">
          <section className="info-section">
            <h2>My Mission</h2>
            <p>
              Comparing three-row electric vehicles from different manufacturers is hard. The specs are
              scattered across press releases, configurators and review sites, and each one presents
              them differently.
            </p>
            <p>
              I built this tool to put them in one place. Specs, prices and measurements use the same
              units and sit side by side, so you can compare cars without a dozen browser tabs.
            </p>
          </section>

          <section className="info-section">
            <h2>What&apos;s Covered</h2>
            <p>
              This tool currently tracks <strong>{activeTrimCount} trims</strong> across{' '}
              <strong>{activeCount} vehicles</strong> available in the US market, plus{' '}
              <strong>{watchlistCount} upcoming vehicles</strong> on the watch list. That makes <strong>{trimCount} trims</strong> across{' '}
              <strong>{vehicleCount} vehicles</strong> in total. Each vehicle listing includes:
            </p>
            <ul>
              <li>Pricing (MSRP, destination and pre-owned ranges)</li>
              <li>Range and battery specifications</li>
              <li>Charging times (Level 2 and DC fast charging)</li>
              <li>Cargo measurements and seat configurations</li>
              <li>Technology features, drivetrain details, and more</li>
            </ul>
          </section>

          <section className="info-section">
            <h2>Data Sources &amp; Methodology</h2>
            <p>
              Specs come from manufacturers&apos; published figures where I can get them, and otherwise from
              specs databases and the automotive press. Prices are checked every week, and new models are
              added as they are announced.
            </p>
            <p>
              New prices are the manufacturer&apos;s MSRP. Pre-owned prices are estimates, scaled weekly to
              CarGurus market averages where CarGurus tracks that model year. Some driving ranges are the
              manufacturer&apos;s own estimate. Anything unavailable or unconfirmed is marked TBD or N/A.
            </p>
            <p>
              For charging terminology and field definitions, see
              the <Link href="/glossary" className="info-link">Glossary</Link> page
              on the main comparison tool.
            </p>
          </section>

          <section className="info-section">
            <h2>Independence</h2>
            <p>
              This site is independently operated and is not affiliated with, sponsored by,
              or endorsed by any automaker.
            </p>
          </section>

          <section className="info-section">
            <h2>Contact</h2>
            <p>
              Have a question, correction, or suggestion? I&apos;d love to hear from you
              at <a href="mailto:contact@threerowev.com" className="info-link">contact@threerowev.com</a>.
            </p>
          </section>
        </div>

        <div style={{ marginTop: '2rem' }}>
          <Link href="/" className="back-link">&larr; Back to comparison tool</Link>
        </div>
      </main>
    </>
  )
}
