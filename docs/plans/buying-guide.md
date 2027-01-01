# Plan: EV buying guide (`/buying-guide`)

**Status:** design for review. Nothing is built, and the owner has not yet approved the build.

**Prototype:** `docs/plans/buying-guide/prototype.dc.html`, the source of the clickable design "EV buying guide". It is reference material, not site code: the markup uses a design tool's template tags, and the logic is the `<script data-dc-script>` block at the end (`checks()`, `judge()`, `renderVals()`). Its seven cars are a snapshot of the site's Speed Dating output for pre-owned, under $60k, range then storage (data of 2026-12-21).

## Goal

Speed Dating ranks models on two specs. The guide takes its top three and answers the next question: **which of these works for this household?** The owner has decided two things:

- Shoppers reach it by clicking through from Speed Dating.
- Its weight is on deciding which EV works, not on handling the dealer.

Everything below is a proposal.

## The flow

| Step | Asks | Shows for each of the three cars |
|---|---|---|
| Entry (Speed Dating results) | | A call to action under the results |
| 1. Your three | Swap any car for another match | Two strengths, two drawbacks |
| 2. Your life | People; kids, teens or adults in row three; cargo; garage depth; towing | Legroom and cargo bars with the limit marked, cars drawn to length in the garage, seats and towing |
| 3. Charging | 240 V, wall outlet or none; daily miles; longest drive; mild or freezing | Hours to put back a day; each charging stop on the longest drive |
| 4. Real cost | Loan or cash, ceiling, down payment, rate, term, insurance quotes | Monthly total against the ceiling; out-the-door range |
| 5. The one | | The pick, why not the others, every check side by side, and which single answers would change the pick |
| 6. Go get it | | Test drive, quotes and signing checklists written for the pick |

A running tally (fits, tight, dealbreaker) for the three cars stays at the top, and counts only the steps reached so far.

## How the pick is made

Order: fewest dealbreakers, then fewest tight spots, then lowest cost. Every check counts the same. If the best car still has a dealbreaker, the guide says none of the three is the one.

| Check | Fits | Tight | Dealbreaker |
|---|---|---|---|
| Seats | more seats than people | seats = people | fewer seats |
| Third row (legroom / headroom, in) | meets both: kids 26/33, teens 30.5/36, adults 32/37 | within 2 in on both | otherwise |
| Cargo behind row three (cu ft) | backpacks 6, groceries 12, stroller and groceries 18 | at least 60% of that | less |
| Garage (depth minus length) | 36 in or more | 12 to 36 in | under 12 in |
| Towing | rated for 3,500 or 5,000 lbs as chosen | | below it |
| Daily charging | 10 h or less | 10 to 14 h | over 14 h |
| No home charging | | 90 min a week or less at a fast charger | over 90 min |
| Longest drive | 40 min of charging or less | more | never |
| Cost | at or under the ceiling (or cash) | up to 10% over | more than 10% over |

Formulas:

- Energy per mile = `battery_kwh / range_mi`; wall energy = that / 0.9. 240 V power = min(`onboard_ac_kw`, 9.6); wall outlet = 1.44 kW.
- Highway range = 90% of `range_mi`, times 0.75 when freezing. First leg uses 100 to 10%, later legs 80 to 10%. A stop takes `dc_fast_charge_10_80_min`, and the last one is prorated.
- Cost = midpoint of `preowned_range`, through the site's OTD formula, less the down payment, amortized; plus electricity at $0.18/kWh and the shopper's own insurance quote.

The limits are rules of thumb chosen for the prototype. None has a source yet.

"What would change the answer" reruns the pick with one answer changed (more people, towing, adults in row three, stroller, budget, winter, wall outlet) and lists the changes that produce a different winner with no dealbreakers.

## Building it in the site

- **Route:** `app/buying-guide/page.tsx` (thin server page with metadata) and a client component in `components/pages/`. Not in the main nav at first; added to the sitemap.
- **Logic:** pure functions in `lib/buying-guide.ts`, beside `lib/speed-dating.ts`. It reuses `eligibleRows`, `rankConfigurations`, `budgetPrice`, `OTD_TAX_RATE` and `OTD_FIXED_FEES`. Limits and rates sit in one constants block.
- **Cars by `id`:** the three configurations travel in the URL by row `id`, with the Speed Dating settings, so a link survives a reload. Unknown ids fall back to the top three.
- **Answers:** in `localStorage`, versioned, never in the URL, because budget and insurance are private. The page must work without it.
- **Data format:** no change to `lib/ev-data.json`, the schema, the validator or the workflows.
- **Visitors with no Speed Dating settings** get its defaults and can swap at step 1.

## Gaps to settle before building

1. New cars: MSRP and destination replace the used range, and leasing applies. Not designed.
2. Missing values: some rows lack `battery_kwh`, third-row legroom or cargo. The prototype never meets one. Proposal: an "unknown" result, shown as such, that never counts as a fit.
3. Ranges are `unverified` for most rows, so the guide must say "rated range", never "EPA".
4. Car-seat anchors: no data. The guide asks shoppers to test their own seats.
5. OTD assumes Pennsylvania tax and fees.
6. Energy prices, the default loan rate and charger costs go stale. They need sources, dates and an owner.

## Tests

- **Unit** (`tests/unit/buying-guide.test.ts`): each check at its limits, missing values, ranking ties, trip stops, 0% loans, and that every listed change really flips the pick.
- **Playwright:** Speed Dating to the pick at desktop and phone width, reload keeps the answers, a bad id falls back, accessibility scan on every step.

## Rollout and rollback

One feature PR for the logic and tests, then one for the page and the Speed Dating link. Removing the link and route undoes it; no data migrates.

## Questions for the reviewer

1. Is "fewest dealbreakers, then tight spots, then cost" a sound way to name one car? Can equal weighting give a misleading pick?
2. Are any formulas or limits wrong, or likely to misstate a vehicle?
3. Does the guide duplicate Speed Dating, Spec & Select or Side-by-Side where it should reuse them?
4. What is missing from the flow for someone choosing between three EVs?
5. Is there a simpler version that answers the same question?
