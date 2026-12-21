# Release A comparison

Baseline commit [b6d113ec4889dfdb1e93073e020158ef18909046](https://github.com/legalbuilder13-spec/In-House-Legal-Risk-Pricer/tree/b6d113ec4889dfdb1e93073e020158ef18909046).
Run `node comparison/replay.mjs` from v3 in a clone with this commit. The pinned file inventory is in [baseline.txt](baseline.txt).

## Same legacy packet

Both calculations receive [the same fictional scores and damage range](../examples/legacy.json).
The replay extracts the original score, tier and consensus functions from Git and runs them with zero mitigation changes.
Scores are 9 for vulnerability, 2 for detection, 2 for enforcement and 6 for adverse outcome. Damage is $10M–$20M.

| Output | v2 report calculation | Release A |
|---|---|---|
| Formula scores | 2, 65, 25 | No conversion from scores |
| Consensus | LOW | Hold for review |
| Estimated loss | $240,000–$480,000 | Unknown |

### Candidate response

~~~text
LEGAL DRAFT · Fictional exercise · 2026-12-20 · release-a.1
legacy-001 / revision 1

Legacy stress range $10,000,000 to $20,000,000
Keep the downside visible. The ratings alone cannot establish likelihood or clearance.
Define the actual choice and time horizon.
Check which clauses cover the loss.
Obtain evidence for event frequency independently of the four ratings.
~~~

## Separate commercial demonstration

The v2 report requires ratings. The commercial packet supplies dollar terms and no ratings, so only the candidate runs here.
The input is [cap.json](../examples/cap.json), with one change per row after the first. The last row shows capped and uncapped cases in order.

| Scenario | Status | Break-even annual chance |
|---|---|---|
| Lower cap available | comparison | 3.25% |
| Higher loss | comparison | 1.625% |
| Lower cap unavailable | comparison | 8% |
| Unresolved carve-out | review | 3.25% / none |

These are arithmetic and missing-data checks. Neither the full v2 agent workflow nor a blind legal-quality evaluation ran. No measured improvement in forecast accuracy is claimed.
