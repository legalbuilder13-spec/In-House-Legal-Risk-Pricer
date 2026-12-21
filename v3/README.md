# Legal Risk Pricer v3 · Release A

Use this local prototype to ask what a higher seller liability cap is worth. The first example is fictional. It uses one possible loss in a year and deliberately leaves its probability unknown.

**[Compare v2 and v3](comparison/README.md)** · [Guided skill](SKILL.md) · [Example input](examples/cap.json) · [Automated checks](tests/release-a.test.mjs)

## Try it

From the repository root in a full Git clone, use a modern Node.js runtime (tested with Node 26). There are no packages to install.

```sh
cd v3
node bin/pricer.mjs compare examples/cap.json
node --test tests/*.test.mjs
node comparison/replay.mjs
```

Open `decision.html` in the new folder printed by the first command. Each run creates its own folder under the repository’s ignored `outputs/` directory by default. It also creates `legal-brief.txt`, `business-draft.txt` and `analysis.json`. The report runs locally with no external resources. The legal report and JSON include the given facts and source notes. Only the separate business text is intended for business review.

For the guided workflow, explicitly ask your coding assistant to read `v3/SKILL.md` and use Release A. Leave the root v2 skill installed as it is. The v3 folder alone contains the standalone evaluator and templates. The comparison and its test require Git history including the original commit. No agents or API calls run as part of these commands.

### Two-minute walkthrough

1. The proposed $5M cap adds $2M of payout on the assumed $3M loss compared with the $1M cap. $65K of extra margin breaks even at 3.25%. The actual frequency is unknown.
2. Enter **5** in annual chance. The parity amount is $100K, leaving a $35K gap. Clear the field and see the selected scenario disappear.
3. Raise loss to **6000000**. Additional payout stops at $4M. The threshold falls to 1.625%.
4. Reset and select **Walk away**. The tool now compares $240K of total net margin with the $3M payout. The threshold is 8%.
5. Reset and select **Carve-out unresolved**. Review the conditional results. The guidance switches to a hold. Change the amount, then reset or reload to restore the original packet.

**Save analysis** downloads a local JSON snapshot with the original and exploratory inputs. **Save business draft** downloads only a separate text reply. **Print legal brief** prints the current analysis. Edits do not change the original document or create a decision. To replay saved edits, review the JSON `input` record, update its evidence and revision, and save that object alone as the next input. Never treat an exploratory edit as a verified fact.

## Input contract

Start from [cap.json](examples/cap.json). Every listed key must be present. Extra keys fail validation. Use null for allowed unknowns. Store real inputs and results outside this repository. Choose an authorized private folder and set `fictional` to false. The CLI then requires a destination outside the checkout. The browser downloads to your browser’s configured location, so check that location before using private data.

| Key | Meaning |
|---|---|
| type, id, revision, fictional | Use cap, a stable reference, a positive integer and a boolean. The legacy example is a separate input shape. |
| asOf, owner, question, jurisdiction | YYYY-MM-DD, business decision owner, decision and scope. Supplied facts only. |
| currency, months, role | USD, 12, seller. One possible loss, same amount and same chance for both signing options. |
| baseline | lower for signing at the smaller cap, walk for a zero-value fallback. |
| coverage | capped applies the minimum of loss and cap. uncapped applies the full loss under either signing option. disputed shows both cases pending review. |
| constraint | eligible allows economic comparison. review holds. policy escalates. prohibited excludes the proposal. This refers to the proposed option only. Verify the baseline independently. |
| lowerCapCents, higherCapCents | Nonnegative lower cap and positive proposed cap in integer cents. Lower cap can be null when walking away. |
| lossCents | Single loss before caps, nonnegative cents or null. |
| extraMarginCents, dealMarginCents | Incremental margin and total deal margin respectively, net of all certain costs. Signed integer cents or null. Only the applicable margin enters the comparison. |
| probabilityPct | Optional illustrative annual percentage from 0 to 100 with at most four decimal places. Enter 5 for 5%. null means unknown. |
| basis | Six notes covering caps, loss, margin, coverage, constraint and probability. State the supporting passage, business estimate, counsel judgment, example assumption or missing fact. These are supplied notes and are not independently verified. |

The browser takes dollars. JSON monetary fields ending in Cents use integer cents up to $10B magnitude. Legacy damage fields are whole dollars. The calculator uses exact integer products for scenario comparisons and rounds half cents away from zero in reported amounts. Thresholds use unrounded inputs. Displayed percentages may be approximate.

## Interpret the numbers

For the chosen alternative, subtract baseline payout from the proposed payout. Divide net margin difference by this additional exposure to find the annual break-even probability. At a specified annual chance, parity margin equals chance times additional exposure. Subtract parity margin from offered margin to find net economic difference. The scenario table is illustrative. It specifies no distribution or real-world likelihood.

With no additional payout there is no switch point. Negative margin and thresholds above 100% indicate no switch in the feasible range. A policy or legal hold takes priority over all economics. Real negotiations also depend on solvency, appetite for rare losses, nonfinancial terms and enforceability. Seek a separate analysis for multiple claims, differing coverage, recoveries, incremental legal fees or changing likelihood.

This is an offline comparison candidate. No independent source research, live integrations, automated legal decisions, approvals, reserve estimates or claims of validated forecast accuracy are included.
