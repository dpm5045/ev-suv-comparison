# Plan: EV buying guide (`/buying-guide`)

**Status:** approved by the owner on 2027-01-01 and built (`lib/buying-guide.ts`, `components/guide/`, `app/buying-guide/`). Where the build differs from this plan: the guide is in the main menu (the owner moved The Full Monty out to make room); electricity and gas use EIA's 2027 forecast ($0.187/kWh, $3.52); and an "Any price" search starts its cost ceiling at the top budget's level. The charts have no hover labels, because every value is already written beside its bar.

**Prototype:** `docs/plans/buying-guide/prototype.dc.html`, the source of the clickable design "EV buying guide". It is reference material, not site code: the markup uses a design tool's template tags, and the logic is the `<script data-dc-script>` block at the end (`checks()`, `judge()`, `renderVals()`). Its cars are a snapshot of the site's own output, ranked on range then storage (data of 2026-12-21): pre-owned under $60k (61 rows), new under $60k (5) and new $60k to $90k (26). Each set holds the Speed Dating picks plus the other eligible versions.

## Goal

Speed Dating ranks models on two specs. The guide takes its top three and answers the next question: **which of these works for this household?** The owner has decided three things:

- Shoppers reach it by clicking through from Speed Dating.
- Its weight is on deciding which EV works, not on handling the dealer.
- It works for both new-car and pre-owned shoppers (2027-01-01).

Everything below is a proposal.

**New and pre-owned.** The guide keeps the condition and budget chosen in Speed Dating. Steps 2, 3 and 5 are the same for both. What differs:

| | Pre-owned | New |
|---|---|---|
| Cars | rows with a used price range | rows with `availability: new` and `msrp_status: current` |
| Price | midpoint of `preowned_range` | `msrp + destination`, no discount assumed |
| Ways to pay | loan, cash | loan, lease, cash |
| Starting loan rate (average for prime credit, Experian Q2 2026) | 8.8% | 6.15% |
| Closing checklist | battery health report, previous owner's app access | rebates and special rates, markups over sticker, lease terms |

**Leasing.** The site has no lease prices and the guide does not estimate them. Shoppers enter each car's monthly payment and amount due at signing, which is taken to include the first payment, so only the rest is spread over the term (24 or 36 months). A quote belongs to one car and one term, so changing the term asks for new quotes (the old ones come back if the shopper switches back). It is complete only with both numbers, where 0 due at signing is an answer and a blank is not. Lease costs count only when all three cars have a complete quote. Until then only the out-the-door price breaks ties. The guide also turns daily miles into a yearly figure, so the shopper asks for a large enough mileage allowance.

Changing condition or budget starts again with that search's top three, keeps the household answers, and resets the rate and ceiling only if they were never edited, which is recorded explicitly, not inferred from the value. Quotes are kept per row and condition.

## The flow

| Step | Asks | Shows for each of the three cars |
|---|---|---|
| Entry (Speed Dating results) | | A call to action under the results, for new and pre-owned |
| 1. Your three | Swap any car for another model, or pick another version (year, trim, seats) of the same model | Two strengths, two drawbacks |
| 2. Your life | People; kids, teens or adults in row three; cargo; garage depth, door and width; towing | Legroom and cargo bars with the limit marked, cars drawn to length in the garage, seats and towing, with a one-tap switch to a version that seats enough or tows enough |
| 3. Charging | 240 V, wall outlet or none; daily miles; longest drive; mild or freezing | Hours to put back a day (estimate); each charging stop on the longest drive |
| 4. Real cost | Loan, lease (new only) or cash, ceiling, down payment, rate, term, insurance quotes | Loan or lease plus insurance against the ceiling; electricity beside it as an estimate; out-the-door range |
| 5. The one | | The pick, why not the others, every check side by side, and which single answers would change the pick |
| 6. Go get it | | Test drive, quotes and signing checklists written for the pick |

A running tally (fits, tight, dealbreaker) for the three cars stays at the top, and counts only the steps reached so far.

## How the pick is made

Order: fewest dealbreakers, then fewest tight spots, then lowest cost. Every check counts the same, except that an estimate or a missing quote counts neither for nor against a car. If the best car still has a dealbreaker, the guide says none of the three is the one.

| Check | Fits | Tight | Dealbreaker |
|---|---|---|---|
| Seats | more seats than people | seats = people | fewer seats |
| Third row (legroom / headroom, in) | meets both: kids 26/33, teens 30.5/36, adults 32/37 | within 2 in on both | otherwise |
| Cargo behind row three (cu ft) | backpacks 6, groceries 12, stroller and groceries 18 | at least 60% of that | less |
| Garage (depth minus length) | 36 in or more | 12 to 36 in | under 12 in |
| Garage door (opening minus width with mirrors out) | 12 in or more | 0 to 12 in | under 0 |
| Beside the car (garage width for it minus body width, both sides together) | 60 in or more | 36 to 60 in | under 36 in |
| Towing | rated for 3,500 or 5,000 lbs as chosen | | below it |
| Daily charging | shown as an estimate, never decides | | |
| No home charging | | 90 min a week or less at a fast charger | over 90 min |
| Longest drive | 40 min of charging or less | more | never |
| Cost (loan or lease plus insurance, or cash price) | at or under the ceiling (or cash) | up to 10% over | more than 10% over |

Parking counts once, as the worst of the three garage rows. Widths with mirrors are in `lib/mirror-widths.ts`, each with its source. Where nobody publishes one (EV9, IONIQ 9), a door passes only with 12 inches allowed for mirrors on top of the margin; otherwise it is "not known". The limits are rules of thumb.

**Insurance.** It counts only once all three cars have a quote. Until then the three are compared on the loan alone, the cost check reads "Needs quotes", and the pick is worded "So far, it's the ...". A loan that is over the ceiling by itself still counts against a car. Cash buyers are judged on the out-the-door price, so quotes do not affect their pick.

**Battery size.** The glossary calls `battery_kwh` "usually gross or commonly cited pack capacity", so nothing computed from it may change a verdict or the order. Home charging hours and electricity cost are labelled as estimates. They can become real checks once the data has a sourced consumption figure, such as EPA kWh per 100 miles.

**Missing figures.** A null value shows "Not known" and counts like a tight spot, never as a fit. Four used Model X rows have no cargo figure today, and the VinFast VF9 has no third-row measurements.

Formulas:

- Estimates only: energy per mile = `battery_kwh / range_mi`; wall energy = that / 0.9. 240 V power = min(`onboard_ac_kw`, 9.6); wall outlet = 1.44 kW.
- Highway range = 90% of `range_mi`, times 0.75 when freezing. First leg uses 100 to 10%, later legs 80 to 10%. A stop takes `dc_fast_charge_10_80_min`, and the last one is prorated.
- Cost = midpoint of `preowned_range` (used) or `msrp + destination` (new), through the site's OTD formula, less the down payment, amortized; plus the shopper's own insurance quotes. Electricity at $0.187/kWh is shown beside it.

**Charts.** One mark color for every car (checked for color-blind separation and contrast in both themes), because several brand colors match the fits, tight and dealbreaker colors. Brand color stays in the name badge. Every limit is a labelled dashed line, and every charted value is also written out.

The limits are rules of thumb chosen for the prototype. None has a source yet.

"What would change the answer" reruns the pick with one answer changed (more people, towing, adults in row three, stroller, budget, winter, no home charging) and lists the changes that produce a different winner with no dealbreakers.

## Building it in the site

- **Route:** `app/buying-guide/page.tsx` (thin server page with metadata) and a client component in `components/pages/`. In the main menu and the sitemap.
- **Logic:** pure functions in `lib/buying-guide.ts`, beside `lib/speed-dating.ts`. It reuses `eligibleRows`, `rankConfigurations`, `budgetPrice`, `OTD_TAX_RATE` and `OTD_FIXED_FEES`. Limits and rates sit in one constants block.
- **Cars by `id`:** the three configurations travel in the URL by row `id`, with the Speed Dating settings, so a link survives a reload. Unknown ids fall back to the top three. The version list for a model comes from `eligibleRows()`, so it respects the budget.
- **Answers:** in `localStorage`, versioned, never in the URL, because budget and insurance are private. The page must work without it.
- **Data format:** no change to `lib/ev-data.json`, the schema, the validator or the workflows.
- **Visitors with no Speed Dating settings** get its defaults and can swap at step 1.

## Gaps to settle before building

1. New-car discounts, rebates and maker-subsidized rates are not in the data. The guide uses full sticker, says so, and lets the shopper change the rate.
2. A sourced consumption figure per row, if charging time and electricity should count toward the pick.
3. Ranges are `unverified` for most rows, so the guide must say "rated range", never "EPA".
4. Car-seat anchors: no data. The guide asks shoppers to test their own seats.
5. OTD assumes Pennsylvania tax and fees.
6. Energy prices, the default loan rate and charger costs go stale. They need sources, dates and an owner.

## Tests

- **Unit** (`tests/unit/buying-guide.test.ts`): each check at its limits, missing values, ranking ties, trip stops, 0% loans, that every listed change really flips the pick, that one or two insurance quotes never change the pick, that one or two lease quotes never do either, that a blank amount due at signing or a changed term keeps the pick provisional, that an edited ceiling survives switching condition even when it equals a default, that a new car's price matches the site's `otd_new`, that changing `battery_kwh` never changes it, and that the version switch meets the seats and towing asked for.
- **Playwright:** Speed Dating to the pick at desktop and phone width, reload keeps the answers, a bad id falls back, the link and the full flow for both conditions, leasing offered only for new cars, accessibility scan on every step.

## Newer versions above the budget

The version list holds only what fits the budget, so a shopper under $60k saw no R1S newer than 2025 and could not tell why. Where a newer model year costs more than the budget, the card now says so, names the year and its lowest price, and offers "Show any price", which keeps the three cars. It says nothing about a year with no price for that condition.

## Rollout and rollback

One feature PR for the logic and tests, then one for the page and the Speed Dating link. Removing the link and route undoes it; no data migrates.

## Review changes

Codex reviewed `1685fa3` and raised four findings. All four were accepted.

| Finding | Change |
|---|---|
| P0: battery figures are usually gross, but fed charging, cost and the pick | Charging hours and electricity are estimates and no longer affect the pick |
| P1: a missing insurance quote counted as $0 | Insurance counts only when all three are quoted; until then the pick is provisional |
| P1: new-car shoppers reach a used-car cost model | First answered by limiting the release to pre-owned. The owner then decided the guide must serve both, so new cars now have their own price, rate, lease option and checklist |
| P2: only one version per model | Version selector, and a one-tap switch when seats or towing fall short |

A second review, of `96ee9eb` (new cars and leasing), raised three P2 findings. All three were accepted.

| Finding | Change |
|---|---|
| Changing the lease term kept quotes from the old term | Quotes are stored per car and term |
| A blank amount due at signing counted as $0 | A lease quote needs both numbers; a typed 0 counts |
| A ceiling equal to a default was treated as never edited | Edits are tracked with a flag |

## Questions for the reviewer

1. Is "fewest dealbreakers, then tight spots, then cost" a sound way to name one car? Can equal weighting give a misleading pick?
2. Are any formulas or limits wrong, or likely to misstate a vehicle?
3. Does the guide duplicate Speed Dating, Spec & Select or Side-by-Side where it should reuse them?
4. What is missing from the flow for someone choosing between three EVs?
5. Is there a simpler version that answers the same question?
