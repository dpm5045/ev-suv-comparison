# New rows: availability, price status and range label need no web quote

Status: approved by the owner 2026-12-18 after Codex plan review; built in PR 1 (rules only)

## Problem

The data contract (`scripts/validate-diff.mjs`, "Added rows") requires a full provenance record whose `evidence` quotes the stored value for **every** published, non-blank field of a new row. Three of those fields are not facts a web page states. They are the site's own metadata about the row, and they are required:

| Field | Typical value | Why no page states it |
|---|---|---|
| `availability` | `new` | our sales-status enum |
| `msrp_status` | `current` | our price-meaning enum |
| `range_basis` | `unverified` | our label for how far a range is verified (`epa` is forbidden by `checkState`) |

`availability` and `msrp_status` are never null, and `range_basis` is required whenever `range_mi` is a number. So a new row cannot pass without a contrived quote. A local run on a draft of the 2027 Mercedes-Benz EQS SUV rows confirmed this: `evidence-missing` on these fields, alongside the factual ones that real sources can cover. The Data Agent hit the same wall on 2026-12-15 (PR #100, "For a person") and left the EQS SUV and Escalade IQ 2027 rows undone. Every model-year roll-over will hit it.

On **existing** rows the contract already treats these three fields specially. `availability` changes are reviewed; `msrp_status` must move with `availability` or `msrp`; `range_basis` is tied to the range and its source. None of them is quote-checked. Only the added-row path lacks that treatment.

## Change

1. **Schema (`scripts/schema/ev-data.schema.mjs`):** export `ROW_METADATA = ['availability', 'msrp_status', 'range_basis']`, with a comment saying these are values the site assigns, not values a source states.
2. **Contract, added rows only (`scripts/validate-diff.mjs`):**
   - In the added-rows loop, skip `evidence()` for `ROW_METADATA` fields.
   - Instead, call `need(id, f, null, r[f], 'set by the site on a new row (no source states it): check it')`.
   - Keep `isBlank()` handling as it is.
   - Leave the separate pass over new or edited provenance records untouched. A record someone adds anyway for one of these fields is still checked in full.
   - Every other published field keeps its current treatment. That includes `sae_level`, `self_driving_tier` and `adas_hardware_gen`: they are nullable, so a new row without a source for them stores `null`.
3. **Unchanged guards:**
   - The full-state rules in `checkState` still constrain the three values: `msrp-status-fit`, `msrp-null-unknown`, `range-basis` (required with a numeric range, null otherwise), `range-basis-epa` (forbidden), `accepted-basis` (`manufacturer_estimate` needs an `accepted.json` entry) and `tbd-on-sale`.
   - A new row is always flagged `@add` and labelled `needs-owner-review`, so no bot PR adding a row can merge itself.
4. **Review report:** `renderReport` lists only the first 300 review items (and 300 changes). When it truncates, it prints an explicit line ("N more review items not shown") rather than silently dropping them. *Built differently:* CI doesn't keep the JSON report (and it holds only counts), so the line points to `node scripts/validate-diff.mjs --base … --head … --all`, a new flag that prints every row. The changes table gets the same line.
5. **Docs:**
   - **`.claude/commands/add-vehicle.md` and `refresh.md` (data contract section):** a new row needs a record, with evidence for the new model year, for every non-blank factual field. The three metadata fields need none; the owner checks them in review. `availability` stays `needs_review` (or `announced`) for rows added by the refresh commands. When the owner asks for a row by hand, it may be set from what the maker's site shows, and it is called out in the PR.
   - **Fallbacks:** unsourced nullable fields become `null`, and `range_mi`/`hp` may be `TBD` only on `announced`/`needs_review` rows. If a required field (`self_driving`, `charging_type`, `car_software`, `audio`, `center_display`, `driver_profiles`) has no source, the row is deferred, not added.
   - **`.claude/commands/refresh-ci.md`:** same rules for the unattended agent. It must stop copying previous-model-year specs into a new row without a source for the new year, and it defers incomplete rows to "For a person".
6. **Tests (`scripts/refresh/test/contract.test.mjs`):**
   - Tighten the existing "every published value needs a source" test (it only asserts more than ten missing records). Assert the **exact** set of fields reported `evidence-missing`: every published non-blank field except the three metadata fields.
   - A new row with full records for its facts and none for the metadata fields passes, and the review lists `@add` plus each metadata field.
   - A new row with an invalid record for a metadata field (wrong value) still fails.
   - A new row without a record for `self_driving_tier` or `sae_level` (non-null) still fails `evidence-missing`.
   - Protected fields on a new row still need evidence and are listed for review.
   - `range_basis: "epa"` still fails; `manufacturer_estimate` without an `accepted.json` entry still fails; a `msrp_status` that doesn't fit `availability` still fails.
   - The report shows the truncation line past 300 review items.

## Rollout

- **PR 1, rules only** (schema, contract, report, tests, docs; no data). Gate files may change only in a PR that changes no data, and the contract judges every PR with the base revision's rules, so the rules must land first.
- **PR 2, data:** the 2027 EQS 400 4MATIC and EQS 550 4MATIC rows, judged by the new rules.
  - Every factual field is sourced from mbusa.com (model spec pages, feature pages, and class data for the $1,450 delivery fee) or media.mbusa.com (the 2027 pricing release).
  - Car and Driver is used only where Mercedes is silent and the field allows press sources.
  - `range_mi` comes from fueleconomy.gov, which returned 503 on 2026-12-17. If it is still down, the rows wait.
  - `sae_level`, `self_driving_tier` and `adas_*` are `null` unless a source states them. In Speed Dating's self-driving ranking, these rows will rank as unrated until that is decided separately (see Open question).
- **Rollback:** revert PR 1. Rows added under it stay valid: the full-state rules never required records for these fields, and records are only checked when added or edited.

## Alternatives considered

- **Also exempt `sae_level`, `self_driving_tier` and `adas_hardware_gen`** (the first draft). Codex flagged it, and the plan now agrees. These are nullable, published classifications that drive rankings. Exempting them would let an unsourced claim (e.g. "SAE Level 4") publish with nothing but the owner's eye on it, and it isn't needed to unblock rows.
- **Copy metadata from the same trim's previous model year and accept it only if equal.** This breaks for new trims, renamed trims (the EQS 400/550 renamed 450+/580 in 2026) and new vehicles.
- **Contrived quotes.** These defeat the contract; rejected.
- **Mark the three fields `published: false`.** That also changes existing-row edits and what the site claims to source. Too broad.

## Open question for the owner (separate decision)

New-model-year rows will usually have `self_driving_tier: null` because no page states our tier names. This affects Speed Dating's self-driving preference. Two possible follow-ups:
- (a) a reviewed carry-over rule: the same vehicle, same driver-assist system name, and same hardware as the previous year;
- (b) set the tier by hand in a follow-up PR with a source for the underlying capability (e.g. the maker's page for hands-free or lane-change assist).

## Risks

- A wrong metadata value on a new row (e.g. `availability: new` for a car not yet sold) is caught only by the owner's review. Existing-row `availability` changes already work this way, and the review table now names each value explicitly.
