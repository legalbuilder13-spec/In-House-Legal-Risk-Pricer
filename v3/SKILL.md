---
name: legal-risk-pricer-v3
description: Use for an explicit Release A seller liability-cap comparison, break-even concession analysis, or legacy-score replay from supplied facts.
---

# Release A · Seller liability caps

Work from this directory and use the shared calculator. This candidate is separate from the root v2 skill. Do not invoke research agents, open accounts, write to the risk register or send messages.

## Establish the choice

1. Ask whether the customer would sign at the lower cap. If yes, compare the extra net contribution for the higher cap against the extra payout. If no, compare total net contribution with walking away for zero. If unclear, show the two conditional cases separately. Do not count the whole deal as the value of a concession.
2. Confirm the seller, question, decision owner, as-of date, jurisdiction, one-year window and USD. Ask for the clause numbers, proposed and alternative caps, single loss before caps, treatment of that loss and certain costs already deducted from margin. Ask the highest-impact missing question first.
3. Check exclusions, aggregation, supercaps, indemnities, defense spend, insurance and policy limits. If uncertain whether this loss is inside or outside both caps, set coverage to disputed. If the terms differ in more than cap amount, multiple events matter, asymmetric carve-outs apply, or the likelihood changes, stop the affected pricing and identify what needs separate review.
4. Ask for any constraints. A confirmed prohibition excludes the proposal. A policy exception requires escalation. A material open legal question requires review. Use eligible only for a comparison supported by the supplied facts. Never infer clearance.
5. Keep unknowns unknown. An optional percentage is a labeled one-year scenario. Never infer it from v2 ratings, case counts or the break-even point. Ask for a source or explicit judgment for each input. Missing probability permits conditional pricing. Missing loss or applicable contribution blocks the threshold.

## Run and check

- For a demo, run `node bin/pricer.mjs compare examples/cap.json`. For legacy-only input, use the format in `examples/legacy.json` and report gaps only.
- For a new case, confirm the short factual brief. Follow [the input contract](README.md). Create a fresh packet in an authorized private folder outside the repository. Use `fictional: false` for real matters. Record each basis with a document pinpoint, owner or amount rationale and label illustrative assumptions.
- Run `node bin/pricer.mjs compare /absolute/path/to/input.json /absolute/private/output-folder`. If Node or a private destination is unavailable, return the intake and missing steps only. No guessed results.
- Read the saved result. Check the selected alternative, loss, payout difference and margin independently. For a positive difference verify that margin divided by additional payout gives the reported threshold. Resolve discrepancies before presenting numbers.
- Provide counsel the scope, conditions, severe payout, economic switch point, strongest objection and next question. Link the local interactive view. Keep the business draft separate and reviewed before use. Never approve, publish or send on the user's behalf.
