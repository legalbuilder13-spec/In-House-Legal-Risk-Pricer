# Decision register · release D

Use Node from the v3 directory. All operations are local and require no new packages. A comparison alone never saves a decision. A snapshot preserves the analysis. Only a separately supplied choice creates an exposure.

## Five-minute walkthrough

Run `node bin/register.mjs demo`. The command prints the paths to a fresh register and report. Open **register.html** in the report folder.

1. In **Portfolio**, inspect the shared outage. Two selected lower caps cost $1M each on the same event. The two payouts occur together under the stipulated 10% chance. The $200K expected loss already includes that event. Inspect the exclusions and concentration groups.
2. In **Review queue**, inspect North. At the fictional 10% rate, the $65K extra margin falls $135K short of parity. The draft raises it to $240K, which changes the economics. That draft still references the prior policy. Neither a draft nor a failed follow-up retrieval changes the recorded decision.
3. In **Outcomes**, compare the original 2025 forecasts with ten complete observations. Five other windows lack confirmation. No rate is updated.
4. In **History**, select North. Version 2 holds the decision, version 3 the changed offer and version 4 the restored draft. Download the original analysis or prepare another restoration. No choice or outcome copies into the new draft.
5. In **Imports**, check the two legacy passes. The first accepts one complete row, the second skips that row, and both flag the incomplete record. Each source version remains inspectable.

## Local storage and review

Use one new, empty directory per register. The examples below use `../outputs/trial` for a fictional exercise. Store real inputs, history, downloads, reports, terminal output and backups in an authorized private location **outside the repository**. Set fictional to false. Do not mix private and fictional material. Review browser download settings before use.

The owner must confirm who can access the directory, backup and retention periods, removal obligations and permitted sharing before using private data. This is a small single-owner file tool. It requests restrictive permissions for new folders and files. It has no authentication, encryption service, remote access controls, scheduled jobs or automatic deletion. A person with filesystem access can read or alter the files. The tool checks the links between local generations for accidental edits. It cannot detect a complete rollback of the directory or independently verify identity or dates. Keep an independent backup. Each generation includes a complete copy of the current state.

### Save a comparison

Run `node bin/pricer.mjs compare examples/privacy.json` and use the printed analysis path. Replace the sample path below. A browser-saved analysis works too. The command reads inputs and edits and recalculates the result during preview. Use the matching release for older files.

```sh
node bin/register.mjs prepare /path/to/analysis.json 2026-12-20 > ../outputs/batch.json
```

Fill the generated product, control names, source links and forecast. For a draft without a forecast set `forecast` to null. An example forecast for the privacy exercise follows.

```json
{
  "event": "At least one substantiated recording complaint",
  "cohort": "Opt-in calls",
  "option": "modify",
  "start": "2026-12-20",
  "end": "2027-12-20",
  "bps": null,
  "basis": "No matched caller-year denominator. Obtain the complaint log.",
  "shock": null
}
```

Freeze the exposure definition before the first observation. The window begins on start and ends just before end, one calendar year later. Rates are integer basis points, with 100 basis points equal to 1%. Unknown stays null. Label judgment and evidence separately. Use a stable matter ID and the same jurisdiction across revisions. For a cap select lower, walk or higher as available. For options use an actual option ID. Select the intended alternative explicitly. Never backfill a rate from an outcome or use a legacy tier as a forecast.

The write process is the same for every batch. Substitute the token printed by preview in place of TOKEN. Inspect the proposed fields, affected matters and destination first.

```sh
node bin/register.mjs preview ../outputs/trial ../outputs/batch.json
node bin/register.mjs apply ../outputs/trial ../outputs/batch.json TOKEN
node bin/register.mjs report ../outputs/trial
```

Preview writes nothing. Apply requires the same batch, register contents and resolved destination. A changed preview or competing writer requires another preview. Each successful apply adds a numbered file without replacing earlier generations. Keep all generation files together. Report creates a separate review folder with the HTML, portfolio and import reconciliation. Reopen a saved analysis with `node bin/register.mjs reopen ../outputs/trial privacy-001 1`.

### Record a decision or outcome

In **History** open the newest eligible draft and use **Prepare a decision record**. Supply what the owner actually decided, by whom, when, the facts, rationale, limitations, conditions, opposing view, underlying record and next review date. The choice must match the prospective forecast. If the choice differs, first save a fresh packet with the correct forecast. Resolve exploratory edits by updating supported inputs and recalculating. Restored drafts preserve past assumptions for inspection only. No automatic approval, completion of conditions or change of legal status occurs.

Use **Prepare an observation or correction** for follow-up. Each form downloads a batch. Preview and apply that file as above, then regenerate the report. A full observation requires the end of the window and an explicit event or non-event. Loss amounts are integer cents in JSON. A non-event can still incur costs. Leave unknown spend blank. Include a correction reason and keep the earlier observation. The most recent entry determines current reporting. Human review remains necessary for changes in exposure, data coverage and reporting bias.

To restore, use **Prepare restore as draft** on a saved version. Preview and apply the downloaded file. To test a disaster recovery backup, copy the intact numbered files into a new empty private directory and run report there. Compare the original IDs, generations, forecasts, outcomes and linked source versions. Do not remove newer files to undo a decision. Keep a compatible tool version for each export.

## Imports and Legal OS

Use these commands to prepare a batch from a supplied JSON array. The final scope is either fictional or private. The original file is read only.

```sh
node bin/register.mjs import-v2 examples/history.json 2026-12-20 fictional > ../outputs/legacy-batch.json
node bin/register.mjs import-os examples/position.json 2026-12-20 fictional > ../outputs/position-batch.json
```

Use the original v2 register array for legacy imports. Date, normalized scenario name and risk type identify a row. Exact repeats are skipped. Conflicts and incomplete entries are rejected with a reason. Retain the original file for reconciliation. Only accepted legacy estimates enter history. They never enter observed loss, calibration or the portfolio.

The Legal OS interface uses a structured JSON handoff. It does not parse a live workspace, read Git credentials or contact Notion. Export the relevant fields into the [sample format](examples/position.json). Git and Notion are distinct destinations. An Approved label alone is insufficient. Require human-supplied review evidence for the record and version, including any applicable merge and review requirements. The program checks for supplied evidence, it cannot authenticate it. Retired, replaced or overdue entries require separate review. Proposals remain provisional.

A batch has `fictional`, `asOf` and an ordered `actions` array. [The demonstration](register/demo.mjs) shows the full sequence. For direct evidence, authority, policy, position, control or forecast links, import source records before saving a linked assessment. For example, the following action imports a fictional policy snapshot.

```json
{
  "action": "sources",
  "records": [{
    "destination": "git", "id": "example-policy", "kind": "policy",
    "jurisdiction": "Fictional US market", "version": "one", "previous": null,
    "state": "verified", "effective": "2026-01-01",
    "summary": "Fictional review requirement from the supplied exercise."
  }]
}
```

Copy destination, ID, version and jurisdiction into each applicable assessment's links array. Use local for internal-only dependencies. Automatic change detection covers explicitly linked records only. Give the next capture a new version and name its predecessor in previous. Conflicting content or stale predecessors stop the batch. For failed or partial retrieval, use state failed or partial, leave version, previous and effective null and describe the gap. Keep the last verified source. Use a separate proposal for possible changes. A later batch with action advance updates the as-of date without editing prior decisions.

Review shows earlier and new source text, timing, affected decisions and available candidate changes. Confirm current applicability before repricing. Save a new draft with checked sources and matching dates. A new choice replaces the older one for its exposure window. No source update changes an existing choice.

For the demonstration substitute its directory for REGISTER in `node bin/register.mjs draft REGISTER north 2 git`. This writes three **local** files in a new folder. The proposed decision card and legal note contain internal records. Approval fields stay blank. Inspect the separate business draft before any use. An export can target only its explicitly linked Git or Notion destination. No external record is written, approved, sent or overwritten.

## How to read the numbers

- Each active matter contributes only the selected option's residual expected loss. Do not combine different windows. Unpriced cases remain visible. Control concentrations can overlap. An assumed shared shock requires the same window, name and probability, and a single binary payout explaining the modeled loss. No independence assumption or simulated portfolio percentile is supplied.
- Match observation windows, event, cohort, option, product, jurisdiction, control set and method. Report open, changed and lost cases separately. Use matched subsets for expected events and paired cost comparisons. Ranges are observed minima and maxima. The 95% Wilson interval assumes independent observations and is withheld for declared shared shocks. Fewer than 30 completed cases triggers a caution, not a validation threshold. Review underreporting and selection bias. Propose any new assumptions in a separate version and test against later held-out cases.
- `node bin/register.mjs extension examples/settlement.json` compares future cash flows only. The $400K offer saves $50K under the stipulated assumptions. The nonmonetary restriction requires separate review.
- `node bin/register.mjs extension examples/budget.json` funds mandatory controls first and evaluates feasible combinations of up to 16 controls. Define overlapping savings as distinct loss components. Optional B yields $150K incremental net value, leaving $100K unspent. The two standalone exercises produce local JSON in cents and do not add a decision.
