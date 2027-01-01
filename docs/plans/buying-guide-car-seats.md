# Plan: car seats and bike racks in the buying guide

**Status:** built in PR 117 so the owner has a preview to react to; merging is the owner's decision.

**Codex's review of this plan** made three points, all accepted:

1. *Results must match the seating layout tested.* A test now covers only the seat count and model years it speaks for (`covers`). EV9 and IONIQ 9 versions with seven seats, and EV9s with the Relaxation seats, read "Not known". Its code review added that an IIHS anchor rating carried across years says nothing about legroom, and the R1S was redesigned for 2025. So a test covers its own year, plus the 2025 EV9, where Cars.com says "little has changed". Other years of the same layout show the earlier result as background, not scored.
2. *The rear-facing test sat behind the front passenger.* A second rear-facing seat, behind the driver, is "Not known" for every car.
3. *A B is not always a fit.* A B or C is now tight, and the guide says what the problem was.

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

- **Questions:** "Rear-facing car seats, infant or toddler" and "Forward-facing seats and boosters", 0 to 3 each, starting at none. The check appears once one is above 0. The total can't exceed the passengers.
- **Where the seats go:** rear-facing first, two to the second row (no tested car fit three across), the rest in the third.

| Seat | Result used |
|---|---|
| First rear-facing, behind the front passenger | Lower of infant seat and rear-facing convertible |
| Second rear-facing, behind the driver | Not known |
| Third rear-facing | Not known |
| Forward-facing or booster, second row | Lower of the two second-row grades |
| Forward-facing or booster, third row | Lower of the two third-row grades |
| Someone has to sit behind a rear-facing seat in the third row | Tight where the test reported it: the EV9 leaves "practically no third-row legroom" |
| More car seats than the rows can hold | Dealbreaker |
| Anyone in the third row past a car seat | Third-row entry; "Not known" on trims without the power seat that was graded |

- **Verdicts:** A fits, B or C is tight, D or F is a dealbreaker. Anything untested is "Not known", which counts like a tight spot, as every missing figure in the guide does.
- **Older designs:** the Model X (2019) and Model Y (2021) tests are linked as background and never scored.
- **Panel:** "Car seats, tested": each seat's place, grade and finding, whether three fit across, the lower anchors, and the source.
- **Step 5:** a "Car seats" row and a "You add an infant seat" flip.
- **Step 6:** install your own seat and sit in front of it; try the third row with seats in; try three across on a bench; look up the VIN for recalls, with the VISTIQ's third-row recall named.

### Bike rack (steps 2 and 6)

- The question becomes "What goes on the hitch?", with "Bike rack" between "Nothing" and "Small trailer".
- **It never counts for or against a car.** The check shows "Ask the dealer" with the maker's limit where one is published (the Model Y's 160 lbs). The towing rating is not used.
- Step 6 adds: ask whether this car has a factory hitch receiver, ask for its limit for a rack (not a trailer) and weigh that against the rack plus bikes, and check that the liftgate opens with the rack on.

### Data and logic

- `lib/car-seats.ts` holds the tests as sourced constants, like those in `lib/buying-guide.ts`, each with `url`, `verified_on` and a quoted `evidence`. Tests describe a layout, not a trim, so they don't belong on the rows of `ev-data.json`. A unit test fails if a record lacks a source, covers years without support, or matches no row.
- The answers stay in `localStorage` with defaults, so stored answers keep working. Nothing new goes in the URL.

## Tests

- Unit: sources, which versions a test covers, grades to verdicts, placement, a second rear-facing seat, more seats than passengers, and that a bike rack never changes the pick.
- Browser: both questions through to the checklist at 1280 and 320 pixels, by keyboard, with an accessibility scan and no overflow.

## Limits

1. Seven of the 13 models have no test of the current car, and the tests that exist cover one or two model years. So car seats will often read "Not known".
2. One tester's seats and heights. A bulkier infant seat than the KeyFit 30 may fit worse. The page says which seats were used.
3. The grades belong to Cars.com. We cite and link them, and don't copy its text beyond short quotes.
