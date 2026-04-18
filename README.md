# In-House Legal Risk Pricer

A multi-agent legal risk pricing system for in-house legal teams at tech companies. Takes a scenario — a product feature, marketing initiative, contract position, policy change, or regulatory development — and produces a quantified risk assessment with dollar ranges, probabilities, tiering, and an interactive HTML report.

Built as a [Claude Code skill](https://docs.claude.com/en/docs/claude-code/overview) so a lawyer can run it directly from the command line without vendor tooling or engineering support.

## Why

Traditional legal risk analysis is delivered as narrative memos that leave business teams without the quantified inputs they need to weigh legal exposure against product value. The research required to price a risk accurately — settlement history, AG and federal enforcement patterns, pending legislation, peer company outcomes, political climate — is scattered across dozens of repositories and typically compressed into one lawyer's gut read. This skill brings actuarial discipline to that process: every scenario scored across four dimensions and three complementary formulas, with every score tied to cited research and audited before delivery.

## Architecture

The skill is an orchestrator that coordinates 8 subagents across 4 phases. The orchestrator does not do research or scoring itself — it delegates, consolidates, quality-checks, and assembles the final output.

### The 8 Subagents

**6 parallel research agents** (`agents/`):
1. Settlements & verdicts
2. AG & state regulators
3. Federal enforcement
4. State legislation
5. Industry news / political climate
6. Comparable companies

**2 sequential agents:**

7. Scoring agent — outputs structured JSON across four dimensions (Vulnerability, Damage, Enforcement likelihood, Asymmetry) and three formulas (Expected Value, Structural Exposure, Severity × Likelihood)
8. QA/audit agent — mandatory, audits for arithmetic errors, hallucinated citations, scoring inconsistencies, and framing

### The 4 Phases

**Phase 0 — Intake & Context Load.** Three-layer intake:
- Layer 1 (silent): read CLAUDE.md, memory, attached docs, vulnerability catalog, enforcer profiles
- Layer 2 (interview): structured Q&A across scenario, jurisdiction, defenses, comparables, risk-type probes, calibration
- Layer 3 (brief-back): user confirms the Research Brief before research launches

**Phase 1 — Research.** All 6 research agents launched in parallel. Each hits a mandatory repository list via browser automation, with WebFetch and WebSearch fallbacks. Data gaps reported explicitly, never silently skipped.

**Phase 2 — Scoring.** Research findings consolidated into a dossier and fed to the scoring agent, which outputs structured JSON.

**Phase 3 — QA.** Mandatory audit pass. Orchestrator applies corrections before delivery.

**Phase 4 — Output.** Slack-ready chat summary, interactive HTML report with mitigation modeling and enforcer cascades, and a persistent risk register for portfolio-level comparison.

### Modes

- **Full Assessment** (default): all four phases
- **Quick Price / Triage**: skips Phase 1; scores from vulnerability catalog and enforcer baselines; output banner-labeled
- **Comparison Mode**: Phase 0 identifies multiple scenarios; single run through Phases 1–4 with side-by-side dashboard

## Installation

This is a Claude Code skill. To install:

```bash
git clone https://github.com/legalbuilder13-spec/In-House-Legal-Risk-Pricer.git ~/.claude/skills/legal-risk-pricer-v2
```

Then invoke from any Claude Code session with a prompt like:

- "Price the legal risk of [feature]"
- "Quick price: [scenario]"
- "Compare the risk of [A] vs [B]"

## Repository Layout

```
SKILL.md                       Skill entrypoint and orchestrator instructions
agents/                        Research, scoring, and QA subagent prompts
  agent-1-settlements.md
  agent-2-ag-state.md
  agent-3-federal.md
  agent-4-legislation.md
  agent-5-political-climate.md
  agent-6-comparables.md
  agent-7-scoring.md
  agent-8-qa.md
references/
  enforcer-profiles.md         Enforcer baselines, cascades, damage formulas
  repository-lists.md          Mandatory research repositories per agent
  vulnerability-catalog.md     Vulnerability taxonomy with severity baselines
templates/
  report.html                  Interactive HTML report template
intake/                        Risk-type intake templates
outputs/                       (gitignored) Generated reports and risk register
```

## Guardrails

- Never present damage estimates without citing the basis
- Preserve the company's stated legal positions; frame vulnerabilities as "could be characterized as"
- When in doubt, score higher — underpricing is worse than overpricing
- Flag confidence gaps explicitly
- QA phase is mandatory, never skipped, even in Quick Price mode

## License

Personal project. Not legal advice. Use at your own discretion and always have a licensed attorney review any output before acting on it.
