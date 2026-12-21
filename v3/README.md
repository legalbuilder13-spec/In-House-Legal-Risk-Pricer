# Legal Risk Pricer v3 · Releases A through D

Choose a seller cap comparison, a privacy launch or a marketplace scheduling decision. All examples are fictional. The offline report takes no external actions and never grants legal approval. Use a modern Node.js runtime in the v3 directory. No package installation is required.

## Release D · Follow decisions and outcomes

From the v3 directory run `node bin/register.mjs demo`. Open **register.html** in the printed report directory. The command builds a new fictional register without touching existing assessments, the original v2 register or a live Legal OS.

- **Portfolio** shows two selected $1M exposures that share a single outage. The assumed 10% event gives $200,000 in expected loss and $2M together if it occurs.
- **Review queue** links a revised policy to two matters. Inspect the North draft to see why a better offer changes the economics and why the policy still needs review.
- **Outcomes** separates one event in ten completed windows from five pending records.
- **History** preserves the original choice, later drafts, corrections and restored copies. **Imports** explains accepted, skipped and rejected rows.

[Register guide](REGISTER.md) · [Fictional history](examples/history.json) · [Release D checks](tests/release-d.test.mjs)

Register storage is opt-in. Ordinary comparisons never update it. The [settlement](examples/settlement.json) and [control budget](examples/budget.json) examples are standalone calculations. All demos use synthetic assumptions. Access, retention and legal review still need confirmation before private use.

## Release C · Follow the cost of a decision

Run from `v3`. Each command creates a new offline decision report. Open `decision.html` in the printed folder.

```sh
node bin/pricer.mjs compare examples/inquiry.json
node bin/pricer.mjs compare examples/study.json
node bin/pricer.mjs compare examples/unknown.json
node --test tests/*.test.mjs
```

| Fictional exercise | Try this in the report | What to look for |
|---|---|---|
| [Inquiry](examples/inquiry.json) | Select **Audit only**, then **Audit and training**. Try **Higher stakes**. | Both controls avoid the same cost. The second adds expense without additional savings. A joint change in the adverse rate and loss amount reverses the choice. |
| [Demand study](examples/study.json) | Compare strong and weak demand, then inspect **Simulation**. | The perfect study adds $5,000 after costs. A zero 95th percentile coexists with $200,000 average loss in the worst 5% and a $1M severe path. |
| [Missing rate](examples/unknown.json) | Compare the two explicit stress cases. Restore the original. | Different choices at 1% and 5%. No underlying rate, supported ranking or simulation is supplied by those scenarios. |

Choose an event model only when the ordering of events, overlapping costs or value of a finding matters. The [method and input guide](ADVANCED.md) describes the evidence checks, controls, study design and sampling limits. The case packet is the source of record. Save analysis keeps a draft. Restore in the matching report to repeat the calculations from the original inputs and selected assumptions. Earlier packets work without an advanced section.

This is an implementation candidate. The checks exercise synthetic arithmetic and report behavior. Human review of the underlying assumptions, applicability and usefulness remains open.

## Release B · Compare product and compliance options

```sh
cd v3
node bin/pricer.mjs intake examples/classification.json
node bin/pricer.mjs research examples/privacy.json
node bin/pricer.mjs compare examples/privacy.json
node bin/pricer.mjs compare examples/classification.json
node --test tests/*.test.mjs
```

Each comparison prints a new local folder. Open `decision.html` to inspect the assumptions, select an amount to find the underlying passage, change the figures or impose an exploratory hold. Use **Save analysis** to keep an editable scenario. Restore the JSON in a report generated from the same packet. The original inputs, method and restrictions must match. The report recalculates the result and ignores saved recommendations. Print the legal brief or download the separate business draft. Never share the legal HTML as the business reply.

- [Privacy exercise](examples/privacy.json) compares raw retention, immediate deletion and a delay. Test $270,000 of implementation cost for deletion. The two leading options tie. Clear its expected loss to see the remaining break-even question.
- [Worker classification exercise](examples/classification.json) compares voluntary selection, automatic assignment and a limited pilot. The supplied packet contains three outcomes, two duplicate reports and two coverage gaps. No annual probability follows from those outcomes.
- [Shared instructions](SKILL.md), [Codex](.agents/skills/legal-risk-pricer-v3/SKILL.md) and [Claude Code](.claude/skills/legal-risk-pricer-v3/SKILL.md) provide the host workflow. Start in v3 and explicitly reference the relevant entry. Host auto-discovery depends on the installation.
- [Research procedure](research/WORKFLOW.md) describes retrieval, passage checks and missing sources. The research command produces a plan only. Live access depends on the host and a confirmed scope. The comparison reads recorded evidence with no network calls.
- [Blind evaluation](evals/review.md) uses a frozen synthetic case in three conditions. `node evals/prepare.mjs` creates local packets only. Do not commit the key or traces.

### Case contract

Use the examples as structural references. Never carry fictional assumptions into real work. Start intake with a topic and partial facts. For comparison use a stable ID, increasing revision, as-of date, common USD 12-month horizon, owner, geographic scope, baseline and at least two mutually exclusive alternatives. Set fictional to false for private work and pass a private output folder outside the checkout. Inputs and downloaded legal files also require private storage.

| Field | Interpretation |
|---|---|
| mode and scope | Quick uses supplied facts with no new legal conclusions. Research requires confirmed scope, brief and a checked primary authority for each eligible option. External access is a separate permission. |
| facts | Record population, position, safeguards, timing, reversibility, objection and reversal. Add data, retention and notice for privacy or choice, compensation and control for classification. Missing material facts hold eligibility. |
| sources | Use canonical IDs, source type, jurisdiction, dates, locator, pinpoint, procedural context, captured passage, checked status and limitations. Use the same matter ID for multiple accounts. Match dates and jurisdiction to the decision. Evidence checks confirm the recorded excerpt, never legal applicability or authenticity. |
| options | Use unique IDs and distinct business categories (launch, redesign, delay, pilot, current, automatic or voluntary). Explain each constraint (eligible, review, policy or prohibited) and identify all decisive evidence in requires. Unsupported, stale, conflicting or missing requirements hold an option. |
| dollars | Each amount is null or a record containing integer cents and source ID. Include the labeled amount in a checked estimate as specified in the research procedure. Separate contribution after timing effects, implementation cost, expected loss before controls and a named severe loss. Never add severe loss to expected loss. |
| controls | Each selected control has an ID, cost, avoided amount and canonical lossId. Shared savings count once per option. Each implementation cost counts once per control. Conflicting savings fail validation. Only use this for complete overlaps. Model partial overlaps separately before supplying a packet. |
| results | Contribution less implementation, control spend and residual expected loss. Unknown values block a full ranking. At least two eligible alternatives with complete economics are needed. Changes to the inputs in the report are exploratory. |

Use `node bin/pricer.mjs refresh old.json new.json private-folder` to generate a new assessment and changes.json from two input revisions. Previous files are retained. Review changed claims and dependencies before relying on the new output. No scheduled updates or register writes occur.

## Release A · Seller caps

Use this local prototype to ask what a higher seller liability cap is worth. The first example is fictional. It uses one possible loss in a year and deliberately leaves its probability unknown.

**[Compare v2 and v3](comparison/README.md)** · [Guided skill](SKILL.md) · [Example input](examples/cap.json) · [Automated checks](tests/release-a.test.mjs)

### Try it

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

### Cap input contract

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

### Interpret the numbers

For the chosen alternative, subtract baseline payout from the proposed payout. Divide net margin difference by this additional exposure to find the annual break-even probability. At a specified annual chance, parity margin equals chance times additional exposure. Subtract parity margin from offered margin to find net economic difference. The scenario table is illustrative. It specifies no distribution or real-world likelihood.

With no additional payout there is no switch point. Negative margin and thresholds above 100% indicate no switch in the feasible range. A policy or legal hold takes priority over all economics. Real negotiations also depend on solvency, appetite for rare losses, nonfinancial terms and enforceability. Seek a separate analysis for multiple claims, differing coverage, recoveries, incremental legal fees or changing likelihood.

This is an offline comparison candidate. No independent source research, live integrations, automated legal decisions, approvals, reserve estimates or claims of validated forecast accuracy are included.
