# Plan: car seats and bike racks in the buying guide

**Status:** proposal, waiting for the owner's go-ahead. Nothing is built.

## Goal

The owner's words (2027-01-01): "'What will you tow?' Can you add bike rack?", "can we work in car seat into the buyers guide?" and "Not just anchor but how well does it fit bulky infant car seats. [...] The buyers guide is to anticipate the daily needs of a family, i.e. main audience for three-row EVs."

So the guide should answer what a family with young children finds out in the first week:

1. **Infant seat:** with a bulky rear-facing seat in the second row, does the parent in front still have legroom?
2. **Second or third child:** where does the next car seat go, and does it fit there?
3. **School run:** can a child still reach the third row once the second row holds car seats?
4. **Stroller:** already covered by "What has to fit behind it?" in step 2.
5. **Bikes:** can the car carry a rack?

## What can be sourced

**Car seats: a consistent published test.** Cars.com's Car Seat Check installs the same infant seat (Chicco KeyFit 30), convertible (Graco Contender 65) and booster (Graco TurboBooster) in each car, with the front seat set for a 6-foot driver and a shorter passenger, and grades each fit A to F. An A for the infant seat means it "doesn't impact driver or front-passenger legroom". cars.com is on the approved source list.

| Model (test year) | Infant seat | Rear-facing convertible | Third-row entry | Forward-facing seat in row 3 | Booster in row 3 | Three across |
|---|---|---|---|---|---|---|
| [Kia EV9](https://www.cars.com/articles/how-do-car-seats-fit-in-a-2024-kia-ev9-484686) (2024, carried to 2025) | A | A | C | B | C | No, captain's chairs tested |
| [Hyundai IONIQ 9](https://www.cars.com/articles/how-do-car-seats-fit-in-a-2026-hyundai-ioniq-9-512644) (2026) | A | A | B | B | C | No, captain's chairs tested |
| [Rivian R1S](https://www.cars.com/articles/how-do-car-seats-fit-in-a-2024-rivian-r1s-486190) (2024) | B, front seat moved forward | B | B | B | B | No, bench |
| [Volvo EX90](https://www.cars.com/articles/how-do-car-seats-fit-in-a-2025-volvo-ex90-515653) (2025) | A | A | B | B | B | No, bench; narrower seats "would likely fit" |
| [Volkswagen ID. Buzz](https://www.cars.com/articles/how-do-car-seats-fit-in-a-2025-volkswagen-id-buzz-505728) (2025) | A | A | A | A | B | No, captain's chairs tested |
| [Cadillac Escalade IQ](https://cars.com/articles/how-do-car-seats-fit-in-a-2026-cadillac-escalade-iq-520539/) (2026) | A | A | A | B, no lower anchors in row 3 | B | No, captain's chairs |

**No test of the current car found:** Tesla Model X (tested in [2018](https://www.cars.com/articles/how-do-car-seats-fit-in-a-2019-tesla-model-x-412225), before its 2021 interior), Tesla Model Y 3-Row ([2021](https://www.cars.com/articles/how-do-car-seats-fit-in-a-2021-tesla-model-y-436721), before its redesign; third row graded D), Model Y L, Cadillac VISTIQ, Lucid Gravity, Mercedes-Benz EQS SUV and VinFast VF9.

**Anchors.** IIHS lists the seats with full LATCH hardware: [EV9](https://www.iihs.org/ratings/vehicle/kia/ev9/2024) four, [IONIQ 9](https://iihs.org/ratings/vehicle/hyundai/ioniq-9-4-door-suv/2026) four, [R1S](https://www.iihs.org/ratings/vehicle/rivian/r1s/2026) four, [EX90](https://www.iihs.org/ratings/vehicle/volvo/ex90/2026) four, [ID. Buzz](https://www.iihs.org/ratings/vehicle/volkswagen/id.buzz-minivan/2025) five.

**Recall.** Every VISTIQ was recalled in 2026 because its power-folding third row can trap a child ([Edmunds](https://www.edmunds.com/car-news/cadillac-vistiq-third-row-recall.html)).

**Bike racks: almost nothing comparable.** Towing capacity is the wrong measure, because a rack's weight hangs further out than a trailer's. Tesla says so and publishes a separate limit for the Model Y: [160 lbs, rack included](https://www.tesla.com/ownersmanual/modely/en_ca/GUID-F5C80FF5-8DE3-4750-8BAF-0DCC0CFA0C5C.html), and only with the factory tow package. We found no rack limit for the other models. Scoring Tesla alone would penalize the one maker that publishes its limit.

## Design

### Car seats (step 2)

- **Question:** "Who rides in a car seat?" with two counters, 0 to 3 each: "Rear-facing (infant or toddler)" and "Forward-facing or booster". Both start at 0, and the check appears only when one is above 0. The total can't exceed the number of people less the driver.
- **Where the seats go:** the guide fills the second row first with rear-facing seats, then forward-facing ones, two to a row, because no tested car fit three across. The rest go in the third row.
- **The check, "Car seats":** the worst result among the placements that apply.

| Situation | Grade used |
|---|---|
| Any rear-facing seat in row 2 | Infant seat and rear-facing convertible, the lower |
| A forward-facing seat or booster in row 3 | Forward-facing seat and booster in row 3, the lower |
| Anyone in row 3 | Third-row entry |
| A rear-facing seat pushed to row 3 | Not known: the test doesn't cover it |
| More than four car seats | Not known |

- **Grades to verdicts:** A or B fits, C is tight, D or F is a dealbreaker. A B is described in words ("taller front passengers may want more room"), because Cars.com defines it as one issue, not a poor fit. Forward-facing seats and boosters in row 2 are graded A or B everywhere and decide nothing.
- **No test of the current car:** "Not known". That counts like a tight spot, as every missing figure in the guide does. Older tests are linked as background and never scored.
- **Reaching the third row with car seats in row 2:** six-seat versions leave a gap between the second-row chairs; most seven-seat versions have a bench, where a car seat has to come out or slide. The guide says which applies. It needs a sourced second-row layout per version, because the seat count alone misleads (the seven-seat Escalade IQ has two second-row chairs). Text only, not scored.
- **Panel:** "Car seats, tested", one block per car: the infant-seat finding in a sentence, third-row entry, the number of LATCH positions, and a link to the test with its year. Grades are credited to Cars.com.
- **Step 5:** a "Car seats" row, and a "You add an infant seat" flip under "What would change the answer".
- **Step 6, test drive:** bring your own seat; install it behind the front passenger and sit in front of it; try reaching the third row with it in place; try three across if you need it. For every car: check the VIN for open recalls at nhtsa.gov. For the VISTIQ: ask for proof the third-row recall is done.

### Bike rack (steps 2 and 6)

- The question becomes "What goes on the hitch?", with "Bike rack" between "Nothing" and "Small trailer".
- **It never counts for or against a car.** The check shows "Ask the dealer" with the maker's limit where one is published (the Model Y's 160 lbs). The towing rating is not used.
- Step 6 adds: ask whether this car has a factory hitch receiver, ask for its limit for a rack (not a trailer) and weigh that against the rack plus bikes, and check that the liftgate opens with the rack on.

### Data

- New `lib/car-seat-tests.json`, keyed by vehicle and the model years each test covers. Tests describe a model, not a trim, so they don't belong on the rows of `ev-data.json`. Each record holds the grades, the tested seat layout, the anchor count, and for each source a `source_url`, `verified_on` and quoted `evidence`.
- `npm run validate` checks that vehicles and years exist in `ev-data.json`, grades are A to F, and no record lacks a source.
- A test covers a later model year only if the car was not redesigned. The record states the years.

### Logic and privacy

- Pure functions in `lib/buying-guide.ts`. The two counters join the answers in `localStorage` with defaults, so stored answers keep working. Nothing new goes in the URL.

## Tests

- Unit: each grade to its verdict; placement of one to five seats; rear-facing seats pushed to row 3; untested cars never fit; older tests never score; the check is absent with no car seats; the bike rack never changes the pick; every record has a source.
- Browser: counters by keyboard and on a phone, no overflow, axe on step 2 with car seats set, and a bike rack carried through to the checklist.

## Limits

1. Seven of the 13 models have no test of the current car, so car seats will often read "Not known".
2. One tester's seats and heights. A bulkier infant seat than the KeyFit 30 may fit worse. The page says which seats were used.
3. The grades belong to Cars.com. We cite and link them, and don't copy its text beyond short quotes.
