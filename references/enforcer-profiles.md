# Enforcer Profiles

Generic enforcer profiles for legal risk pricing. Each profile describes the enforcer's jurisdiction, typical enforcement patterns, baseline enforcement probability, damage formulas, and coordination patterns. Select the relevant enforcers based on the risk type being assessed.

**Last Updated:** 2026-04-09
**Next Review:** 2026-07-09

---

## How to Use This File

1. Based on the risk type and jurisdictions identified in Phase 0, select all **plausible enforcers** from the profiles below
2. Use the **baseline enforcement probability** as a starting point for Dimension 3 (Enforcement Probability)
3. Adjust up or down based on the research findings from Phase 1 (Agents 1-6)
4. Use the **damage formulas** to build Dimension 5 (Damage Magnitude) estimates — formulas are more accurate than ranges
5. Use the **highest** enforcement probability among plausible enforcers as the primary score for Dimension 3
6. Check the **Enforcer Cascade Map** (Section B) to identify secondary enforcement risks triggered by the primary enforcer
7. Use **Statute of Limitations** to calculate the back-liability window for damage estimates
8. Check **Administration Sensitivity** to assess whether current enforcement posture is likely to shift

---

## Section A: Administration Sensitivity Reference

Some enforcers swing dramatically with political administrations. Others are structurally consistent. Use this to assess durability of current enforcement posture.

| Sensitivity Level | Definition | Examples |
|---|---|---|
| **High** | Enforcement posture swings 3+ points between administrations. Budget, leadership priorities, and rule-making change significantly. | DOL WHD, FTC, CFPB, NLRB, SEC, DOJ Antitrust |
| **Moderate** | Some variation in priority areas, but core enforcement continues regardless of administration. | HHS OCR, EEOC, OSHA |
| **Low / Structural** | Enforcement is driven by private economics, state-level politics, or structural incentives that don't change with federal administration. | State AGs, State Labor Departments, PAGA plaintiffs, Plaintiff's class action bar, Qui tam relators, State licensing boards |

**Scoring implication:** For High-sensitivity enforcers, check the current administration's stated enforcement priorities before scoring. For Low/Structural enforcers, the baseline is durable regardless of who is in office.

---

## Section B: Enforcer Cascade Map

Enforcement rarely happens in isolation. One enforcer's action triggers cascading responses from other enforcers. Understanding these cascades is critical for Dimension 5 (Damage Magnitude) — the total exposure is the sum of all enforcement channels, not just the primary enforcer.

### Worker Classification Cascades

```
State Labor Finding
  ├── → IRS / State Tax Audit (back employment taxes + penalties)
  ├── → Private class action (state labor finding as evidence)
  ├── → Media coverage → AG investigation
  ├── → Workers' comp audit → State Insurance Commissioner
  ├── → NLRB complaint (if workers organizing)
  └── → Other state labor departments (if multi-state, copycat investigations)

AG Enforcement Action
  ├── → Multi-state AG coalition (NAAG coordination)
  ├── → Private follow-on class action litigation
  ├── → Congressional attention → Federal regulatory response
  ├── → Media coverage → More AG investigations in other states
  └── → State labor department investigation (if not already involved)

DOL WHD Investigation
  ├── → IRS referral (employment tax)
  ├── → State labor department referral (state wage claims)
  ├── → Private FLSA collective action (WHD findings as evidence)
  └── → OSHA referral (if safety issues found)

PAGA Filing (California)
  ├── → LWDA investigation (Labor & Workforce Development Agency)
  ├── → Companion class action (PAGA + wage/hour class)
  ├── → Media coverage → AG attention
  └── → Other state copycat actions
```

### Data Privacy Cascades

```
HHS OCR Breach Finding
  ├── → State AG follow-on enforcement (every state)
  ├── → Private class action (negligence, state consumer protection)
  ├── → CMS compliance review (if Medicare/Medicaid involved)
  ├── → Insurance carrier coverage dispute / premium increase
  └── → Congressional inquiry (if large-scale)

FTC Enforcement Action
  ├── → State AG parallel enforcement
  ├── → Private class action (FTC findings as evidence)
  ├── → International enforcement (if cross-border data)
  └── → 20-year consent order → Future violations carry massive per-violation penalties

State AG Privacy Enforcement
  ├── → Multi-state AG coalition
  ├── → FTC attention (if national scope)
  ├── → Private class action follow-on
  └── → CPPA enforcement (if California data involved)
```

### Healthcare Compliance Cascades

```
OIG Investigation / Qui Tam
  ├── → DOJ Civil Division intervention (False Claims Act)
  ├── → State AG Medicaid fraud unit
  ├── → CMS exclusion from federal programs
  ├── → State licensing board review
  ├── → Private follow-on litigation
  └── → Corporate Integrity Agreement (3-5 year monitorship)

State Licensing Board Action
  ├── → AG referral (if fraud/consumer protection)
  ├── → CMS notification (if affects conditions of participation)
  ├── → Insurance carrier review
  └── → Media coverage → Other state board investigations

CMS Enforcement
  ├── → OIG exclusion proceedings
  ├── → State survey agency follow-up
  ├── → Loss of Medicare/Medicaid participation (existential for many facilities)
  └── → State licensing board action
```

### General Cascade Rule for Scoring

**When estimating total exposure (Dimension 5), add the primary enforcer's damage estimate PLUS 30-60% for cascade risk.** The specific cascade multiplier depends on:
- How public the primary enforcement action is (public = higher cascade)
- How many secondary enforcers have jurisdiction (more = higher)
- Whether the conduct has private right of action (enables class action follow-on)
- Whether the company is multi-state (triggers multi-state AG coordination)

---

## Employment & Worker Classification Enforcers

### State Labor Departments / Commissioners

**Jurisdiction:** State-level; each state has its own agency
**Trigger:** Individual worker complaints (most common), pattern complaints, unemployment insurance audits, inter-agency referrals
**Enforcement pattern:** Reactive (complaint-driven) in most states; proactive investigation programs in CA, NY, NJ, MA, WA, IL
**Administration sensitivity:** Low (state-level, structurally consistent)
**Statute of limitations:** Varies by state: 2-6 years for wage claims; CA = 3 years (Labor Code), 4 years (UCL); NY = 6 years; NJ = 6 years
**CBH Relevance:** HIGH

**Baseline enforcement probability:**
- Most states: **5/10** (reactive, resource-constrained)
- CA, NY, NJ, MA, WA, IL: **7/10** (proactive enforcement programs)

**Investigation timeline:** 3–18 months from complaint to determination

**Damage formula:**
```
Back wages = avg_unpaid_wages × affected_workers × SOL_period_years
Penalties = per_violation_penalty × violation_count × affected_workers
  CA: $200/violation/pay_period (Labor Code § 226.3) — scales massively
  NY: up to $20,000/violation + 100% liquidated damages
  NJ: up to $1,000/first violation, $5,000/subsequent
Total = back_wages + penalties + interest + attorney_fees (if fee-shifting)
```

**Typical outcome range:** $50K–$2M per company (scales with worker count)
**Escalation risk:** State labor findings trigger IRS/state tax audits (back taxes + penalties) and serve as evidence in private class actions

**Cross-reference:** Vulnerability Catalog → Category 1 (all sub-categories)

---

### State Attorneys General

**Jurisdiction:** State-level; broad enforcement authority under state consumer protection, employment, and business regulation statutes
**Trigger:** Consumer complaints, legislative mandate, political pressure, inter-agency referrals, media attention, competitor complaints
**Enforcement pattern:** Selective — AGs pick high-profile cases with political value. Multi-state coordinated actions (via NAAG) are increasing.
**Administration sensitivity:** Low (state-level, driven by state politics, not federal admin)
**Statute of limitations:** Varies by statute invoked; state UDAP claims typically 3-5 years; some have no SOL for injunctive relief
**CBH Relevance:** HIGH

**Baseline enforcement probability:**
- Most issues: **3/10** (selective, resource-constrained)
- Politically salient issues: **6/10**
- AG has publicly stated the issue as a priority: **8/10**

**Investigation timeline:** 6–24 months from investigation to resolution

**Damage formula:**
```
Civil penalties = per_violation_penalty × violation_count
  Range: $1,000–$50,000/violation depending on state statute
  CA UCL: up to $2,500/violation; CA PAGA: see PAGA section
  NY: up to $5,000/violation (GBL § 350-d)
Restitution = harm_per_consumer × affected_consumers
Injunctive relief = cost of required business model changes (estimate separately)
Total = penalties + restitution + compliance_program_costs + monitoring_costs
```

**Typical outcome range:** $50K–$50M+ (depends on state, violations, company size)
**Escalation risk:** AG actions generate significant media coverage, trigger follow-on private litigation, and multi-state AG coalitions can produce massive aggregated exposure

**Cross-reference:** Vulnerability Catalog → Categories 1, 2, 3, 4 (depending on basis of enforcement)

---

### DOL Wage and Hour Division (WHD)

**Jurisdiction:** Federal; enforces FLSA, MSPA, and related federal wage/hour statutes
**Trigger:** Individual complaints, strategic enforcement initiatives targeting specific industries, inter-agency referrals
**Enforcement pattern:** Mix of complaint-driven and strategic initiative-driven. WHD publishes annual enforcement priorities.
**Administration sensitivity:** HIGH — Enforcement intensity and priority sectors shift significantly between administrations
**Statute of limitations:** 2 years (3 years for willful violations) — FLSA § 255(a)
**CBH Relevance:** HIGH

**Baseline enforcement probability:**
- General: **4/10** (broad jurisdiction, limited resources)
- Industry in WHD's current strategic enforcement plan: **7/10**

**Investigation timeline:** 6–18 months

**Damage formula:**
```
Back wages = unpaid_wages_per_worker × affected_workers × SOL_years
Liquidated damages = back_wages × 1.0 (doubles exposure for willful violations)
Civil money penalties = up to $2,451/violation for repeat/willful (indexed annually)
Total = back_wages + liquidated_damages + penalties + attorney_fees
```

**Typical outcome range:** $10K–$500K per investigation
**Escalation risk:** WHD findings can be referred to DOL Solicitor for federal court litigation; findings admissible in private FLSA collective actions

**Cross-reference:** Vulnerability Catalog → Categories 1A-1C, 1F, 8A, 8B

---

### IRS / State Tax Agencies

**Jurisdiction:** Federal (IRS) and state tax agencies
**Trigger:** Employment tax audits (random or triggered by worker SS-8 filings), information return mismatches, inter-agency referrals from labor departments
**Enforcement pattern:** Primarily audit-driven. IRS Form SS-8 filings by individual workers trigger classification reviews.
**Administration sensitivity:** Moderate — IRS audit rates shift, but tax obligations are structural
**Statute of limitations:** IRS: 3 years from filing (no limit if no return filed or fraudulent); state varies (typically 3-4 years)
**CBH Relevance:** HIGH

**Baseline enforcement probability:**
- General: **3/10** (low audit rate)
- Workers have filed SS-8 forms: **6/10**
- State labor agency has already reclassified workers: **8/10**

**Investigation timeline:** 12–36 months for IRS; 6–18 months for state tax agencies

**Damage formula:**
```
Section 3509 relief (if 1099s were filed):
  Back FICA = 1.5% of worker wages (employer share of employee FICA)
           + 20% of employee FICA share (employer liability for employee portion)
Full reclassification (if no 1099s filed):
  Back FICA = full 15.3% of worker wages × SOL_years
  Back federal unemployment (FUTA) = 6% of first $7,000 per worker per year
State taxes:
  Back state unemployment = state_rate × taxable_wage_base × workers × years
  Back state withholding = estimated_rate × total_wages × SOL_years
Penalties and interest on all of the above
```

**Typical outcome range:** 20–30% of total worker payments for audit period
**Escalation risk:** IRS reclassification creates precedent cited by state agencies and private plaintiffs. Multi-year back tax liability can be existential for smaller companies.

**Cross-reference:** Vulnerability Catalog → Category 1 (all sub-categories)

---

### NLRB

**Jurisdiction:** Federal; enforces the National Labor Relations Act
**Trigger:** Unfair labor practice charges filed by workers or unions, classification disputes affecting organizing rights
**Enforcement pattern:** Complaint-driven; Board composition and legal theories shift with administration
**Administration sensitivity:** HIGH — NLRB General Counsel priorities and Board composition shift dramatically. Joint employer standard has changed multiple times.
**Statute of limitations:** 6 months from unfair labor practice — NLRA § 10(b)
**CBH Relevance:** MEDIUM

**Baseline enforcement probability:**
- General: **2/10** (niche trigger)
- Workers organizing or filing ULP charges: **5/10**
- NLRB has issued guidance on the specific business model: **7/10**

**Investigation timeline:** 6–18 months for ULP proceedings

**Damage formula:**
```
Back pay for terminated workers = lost_wages × period_of_backpay
No direct civil penalties
Primary cost = reclassification order's cascading effect on other enforcement dimensions
                + cost of collective bargaining compliance
                + litigation costs ($200K–$1M+ for contested Board proceedings)
```

**Typical outcomes:** Board orders requiring recognition of worker rights, back pay for retaliated workers, reclassification orders
**Escalation risk:** NLRB reclassification has cascading effects on all other employment enforcement dimensions. Joint employer findings affect both the platform and client/facility.

**Cross-reference:** Vulnerability Catalog → Categories 1A-1C, 1F

---

### PAGA Plaintiffs (California)

**Jurisdiction:** California only; Private Attorney General Act allows individual workers to bring enforcement actions on behalf of the state
**Trigger:** Any violation of the California Labor Code; single worker can bring representative action
**Enforcement pattern:** Extremely active — PAGA filings are the primary vehicle for employment enforcement in California
**Administration sensitivity:** Low (structurally driven by plaintiff's bar economics, not government)
**Statute of limitations:** 1 year from most recent violation — CA Labor Code § 340(a); but each new pay period restarts the clock for ongoing violations
**CBH Relevance:** HIGH (if California workers)

**Baseline enforcement probability:** **8/10** for any company with California workers and a potential Labor Code violation

**Investigation timeline:** N/A — filing is the enforcement

**Damage formula:**
```
Penalties = penalty_per_period × aggrieved_employees × pay_periods × violation_types
  Initial violation: $100/employee/pay_period
  Subsequent violations: $200/employee/pay_period
Distribution: 65% to LWDA, 35% to aggrieved employees (post-2024 reform)
Attorney's fees: prevailing plaintiff recovers fees (drives plaintiff's bar economics)
No cap on total penalties (but courts can reduce if disproportionate under 2024 reform)

EXAMPLE SCALING:
  500 workers × 26 pay periods × 3 violation types × $200 = $7,800,000
  (Plus attorney's fees at 33% = additional $2,574,000)
```

**Escalation risk:** PAGA exposure scales rapidly. Claims often accompany class actions for wage/hour claims, creating parallel tracks of liability.

**Cross-reference:** Vulnerability Catalog → Categories 1A-1F, 8A, 8B

---

### State Insurance Commissioners / Workers' Compensation Boards

**Jurisdiction:** State-level; enforce workers' compensation insurance requirements
**Trigger:** Workers' compensation audits, inter-agency referrals from labor departments, worker injury without coverage, premium audits
**Enforcement pattern:** Audit-driven; referrals from labor department misclassification findings are primary trigger
**Administration sensitivity:** Low (structural enforcement driven by insurance industry economics)
**Statute of limitations:** Varies by state; typically 3-5 years for premium fraud
**CBH Relevance:** HIGH — IC misclassification → workers' comp premium evasion is an automatic cascade

**Baseline enforcement probability:**
- General: **3/10** (audit-driven, low baseline)
- State labor department has reclassified workers: **7/10** (automatic referral in most states)
- Worker injury without coverage: **9/10** (immediate enforcement)

**Damage formula:**
```
Back premiums = estimated_premium_rate × payroll × SOL_years
  Healthcare workers: premium rates typically $3–$8 per $100 of payroll
Penalties = back_premiums × penalty_multiplier (typically 2x-10x in most states)
  CA: up to $100,000 + twice the premium owed (Labor Code § 3722)
  NY: $2,000/day uninsured + criminal misdemeanor
Uninsured employer fund assessments (if worker was injured)
Stop-work orders (immediate operational disruption)
```

**Escalation risk:** Workers' comp findings confirm misclassification and feed back into labor department and tax proceedings. Criminal penalties available in some states for knowingly operating without coverage.

**Cross-reference:** Vulnerability Catalog → Category 1 (all sub-categories)

---

## Data Privacy & Cybersecurity Enforcers

### FTC (Privacy & Data Security)

**Jurisdiction:** Federal; Section 5 authority over unfair/deceptive practices; enforces COPPA, FCRA, Health Breach Notification Rule
**Trigger:** Consumer complaints, breach notifications, referrals, media reports, FTC technology investigations
**Enforcement pattern:** Strategic — targets precedent-setting cases. Has significantly increased data security enforcement.
**Administration sensitivity:** HIGH — Commissioner priorities, rulemaking agenda, and enforcement intensity shift between administrations
**Statute of limitations:** No SOL for injunctive relief under FTC Act; 5 years for civil penalty actions (28 USC § 2462)
**CBH Relevance:** HIGH (handles worker PII, potentially PHI)

**Baseline enforcement probability:**
- General: **3/10** (selective)
- Handling sensitive data: **6/10**
- Publicized breach or deceptive privacy practices: **8/10**

**Investigation timeline:** 12–36 months from investigation to consent order

**Damage formula:**
```
Civil penalties:
  COPPA: $53,088/violation (2024 adjusted)
  FCRA: $4,705/violation (knowing)
  Health Breach Notification Rule: $53,088/violation
  Consent order violation: $50,120/violation/day
Redress/disgorgement: amount varies with consumer harm
Compliance costs: comprehensive security program + third-party auditing (20-year order)
  Estimated: $500K–$5M in compliance infrastructure
Total = penalties + redress + compliance_costs
```

**Escalation risk:** FTC consent orders create 20-year compliance obligations. Violations of consent orders carry massive per-violation-per-day penalties. FTC actions trigger state AG follow-on and private litigation.

**Cross-reference:** Vulnerability Catalog → Categories 2A-2C, 3A-3B

---

### State AGs (Privacy Enforcement)

**Jurisdiction:** State-level; enforce state privacy laws (CCPA/CPRA, VCDPA, CPA, CTDPA, etc.) and state consumer protection statutes
**Trigger:** Consumer complaints, breach notifications, legislative mandate, proactive sweeps
**Enforcement pattern:** Increasingly active as new state privacy laws take effect. CA AG/CPPA and CT AG have been early movers.
**Administration sensitivity:** Low (state-level)
**Statute of limitations:** Varies by statute; CCPA: AG has no specified SOL but typically 3-4 years under state practice; most state UDAP: 3-5 years
**CBH Relevance:** HIGH

**Baseline enforcement probability:**
- General: **4/10** (new enforcement area, building capacity)
- CA, CT, CO: **7/10** (active enforcement programs)
- Company publicly identified as privacy violator: **8/10**

**Damage formula:**
```
CCPA/CPRA: $2,500/violation (non-intentional) or $7,500/violation (intentional)
  × affected_consumers
  EXAMPLE: 100,000 CA consumers × $2,500 = $250,000,000 (theoretical max)
  Realistic settlement: 1-5% of theoretical max
Other state privacy laws: vary, typically $7,500-$25,000/violation
Injunctive relief costs: required changes to data practices
Compliance monitoring: $100K–$500K/year for consent decree period
```

**Escalation risk:** Enforcement in one state triggers attention in others. Multi-state AG privacy coalitions are forming.

**Cross-reference:** Vulnerability Catalog → Categories 2A-2C

---

### California Privacy Protection Agency (CPPA)

**Jurisdiction:** California; dedicated privacy enforcement agency created by CPRA
**Trigger:** Consumer complaints, proactive audits and investigations, referrals
**Enforcement pattern:** Building enforcement capacity; early enforcement focused on large-scale consumer data practices
**Administration sensitivity:** Low (independent California agency)
**Statute of limitations:** Not yet definitively established; likely follows state administrative enforcement patterns (3-5 years)
**CBH Relevance:** HIGH (if significant California user/worker base)

**Baseline enforcement probability:**
- General: **5/10** (new agency, building capacity)
- Companies with significant California consumer base: **7/10**

**Damage formula:**
```
Administrative fines: $2,500/violation (non-intentional) to $7,500/violation (intentional)
  × affected_consumers
Orders to cease and desist specific data practices
Required compliance program implementation
  Estimated compliance cost: $200K–$2M depending on scope of required changes
```

**Note:** Still a new agency — enforcement patterns developing. Monitor closely. Expected to become increasingly active.

**Cross-reference:** Vulnerability Catalog → Categories 2A-2C

---

### HHS Office for Civil Rights (OCR)

**Jurisdiction:** Federal; enforces HIPAA Privacy, Security, and Breach Notification Rules
**Trigger:** Breach reports (mandatory for breaches affecting 500+ individuals), individual complaints, compliance reviews
**Enforcement pattern:** Tiered — focuses on large breaches and systemic non-compliance. All breaches of 500+ individuals publicly posted ("Wall of Shame") and investigated.
**Administration sensitivity:** Moderate — Enforcement continues regardless but priority areas shift
**Statute of limitations:** 6 years from date of violation or last date of violation if ongoing — 28 USC § 2462; no SOL for compliance reviews triggered by breach reports
**CBH Relevance:** HIGH (healthcare marketplace handling PHI)

**Baseline enforcement probability:**
- Minor issues: **3/10**
- Breaches affecting 500+ individuals: **7/10**
- Large-scale breaches or systemic non-compliance: **9/10**

**Investigation timeline:** 12–36 months from breach report to resolution

**Damage formula:**
```
HIPAA Civil Money Penalties (tiered by culpability):
  Tier 1 (no knowledge): $137–$68,928/violation (max $2,067,813/year)
  Tier 2 (reasonable cause): $1,379–$68,928/violation (max $2,067,813/year)
  Tier 3 (willful neglect, corrected): $13,785–$68,928/violation (max $2,067,813/year)
  Tier 4 (willful neglect, not corrected): $68,928/violation (max $2,067,813/year)
  (2024 inflation-adjusted amounts)

Resolution agreements: $100K–$16M (tiered by scope and organization size)
Corrective Action Plan (CAP): 2-3 year compliance monitoring
  Estimated CAP compliance cost: $500K–$3M

Total = penalties + CAP_costs + breach_remediation + credit_monitoring_for_affected
```

**Escalation risk:** OCR resolution agreements are public and trigger state AG follow-on, private class actions, and insurance coverage disputes.

**Cross-reference:** Vulnerability Catalog → Categories 4A, 4B

---

## Healthcare-Specific Enforcers

### State Healthcare Licensing Boards

**Jurisdiction:** State-level; regulate healthcare facility licensing, staffing agency licensing, and professional practice
**Trigger:** Complaints from patients/families/workers, routine surveys, incident reports, inter-agency referrals, media reports
**Enforcement pattern:** Survey-driven (routine and complaint-triggered); licensing renewal oversight
**Administration sensitivity:** Low (state-level, structural)
**Statute of limitations:** Varies; licensing actions are administrative — typically no SOL for current violations; historical conduct typically 3-5 years
**CBH Relevance:** HIGH — Directly relevant to staffing agency licensing and facility compliance

**Baseline enforcement probability:**
- General complaint: **4/10** (resource-constrained, large volume of complaints)
- Licensing violation identified during survey: **7/10**
- Patient harm incident report: **8/10**
- Operating without required license: **9/10** (immediate enforcement)

**Damage formula:**
```
Civil penalties: vary widely by state ($1,000–$100,000/violation)
License revocation/suspension = loss of ability to operate (existential)
Conditional license = compliance monitoring + restriction costs
Remediation costs = required corrective actions, staffing changes
Reputational damage = facility/platform loss of clients/workers (estimate separately)
```

**Escalation risk:** Licensing board actions are public record. License revocation is existential. Findings trigger AG referral, CMS survey, and private litigation.

**Cross-reference:** Vulnerability Catalog → Categories 4B, 1D

---

### CMS (Centers for Medicare & Medicaid Services)

**Jurisdiction:** Federal; conditions of participation for Medicare/Medicaid providers and suppliers
**Trigger:** State survey agency findings, complaint investigations, OIG referrals, Quality Improvement Organization reviews
**Enforcement pattern:** Delegated to state survey agencies for routine compliance; CMS handles serious/immediate jeopardy findings
**Administration sensitivity:** Moderate — Core enforcement continues, but waiver policies and enforcement intensity shift
**Statute of limitations:** No traditional SOL for conditions of participation — compliance is ongoing; civil money penalties subject to 6-year SOL
**CBH Relevance:** MEDIUM — Relevant through facilities that serve Medicare/Medicaid patients

**Baseline enforcement probability:**
- General: **3/10** (delegated to state survey agencies, broad jurisdiction)
- State survey agency identified deficiency: **6/10**
- Immediate jeopardy finding: **9/10**
- Pattern of non-compliance: **7/10**

**Damage formula:**
```
Civil money penalties:
  Per-day penalties: $200–$22,320/day (depending on severity)
  Per-instance penalties: up to $22,320/instance
Denial of payment for new admissions (during noncompliance)
Termination from Medicare/Medicaid = loss of federal program revenue (existential for most facilities)
State monitoring costs: $1,000–$5,000/day during monitoring period
```

**Escalation risk:** CMS termination from federal programs is existential for healthcare facilities — ~60% of nursing home revenue comes from Medicare/Medicaid. CMS findings trigger OIG exclusion proceedings and state licensing board action.

**Cross-reference:** Vulnerability Catalog → Categories 4A-4D

---

### HHS Office of Inspector General (OIG)

**Jurisdiction:** Federal; healthcare fraud, waste, and abuse; False Claims Act enforcement; exclusion authority
**Trigger:** Qui tam (whistleblower) complaints, data analytics/audit findings, CMS referrals, self-disclosure, hotline tips
**Enforcement pattern:** Investigation-driven, often via qui tam relators who receive 15-30% of recovery. Increasing use of data analytics to identify fraud patterns.
**Administration sensitivity:** Moderate — Core fraud enforcement continues regardless of administration
**Statute of limitations:** False Claims Act: 6 years from violation or 3 years from discovery (max 10 years) — 31 USC § 3731(b)
**CBH Relevance:** MEDIUM — Relevant if facilities serve government program patients and if platform conduct creates FCA exposure

**Baseline enforcement probability:**
- General: **3/10** (requires specific fraud indicators)
- Qui tam complaint filed: **6/10** (DOJ intervention rate ~20-25%, but investigation itself is costly)
- Self-disclosure to OIG: **5/10** (favorable treatment but still enforcement)
- Pattern identified by OIG data analytics: **7/10**

**Damage formula:**
```
False Claims Act:
  Treble damages: 3 × government_overpayment
  Per-claim penalties: $13,946–$27,894/claim (2024 adjusted)
  EXAMPLE: 1,000 false claims × $20,000/claim overpayment × 3 = $60,000,000
           + 1,000 × $27,894 = $27,894,000 in per-claim penalties
           Total: $87,894,000

Qui tam relator share: 15-25% (if DOJ intervenes) or 25-30% (if DOJ declines)
Corporate Integrity Agreement: 3-5 year monitorship ($2M–$10M in compliance costs)
Exclusion from federal programs: loss of all Medicare/Medicaid revenue (existential)
```

**Escalation risk:** OIG investigations are among the most serious healthcare enforcement actions. Corporate Integrity Agreements impose years of monitorship. Exclusion is the death penalty for healthcare companies.

**Cross-reference:** Vulnerability Catalog → Categories 4C, 4D

---

### Qui Tam Relators (False Claims Act Whistleblowers)

**Jurisdiction:** Federal and state; False Claims Act (31 USC § 3729-3733) and state false claims acts (30+ states)
**Trigger:** Current or former employees, contractors, competitors, or anyone with knowledge of fraud against government programs
**Enforcement pattern:** Economically driven — relators (and their attorneys) receive 15-30% of recovery, creating strong financial incentive. Cases filed under seal; DOJ investigates before deciding to intervene.
**Administration sensitivity:** Low (structurally driven by relator economics and private counsel)
**Statute of limitations:** 6 years from violation or 3 years from discovery (max 10 years) — 31 USC § 3731(b)
**CBH Relevance:** MEDIUM — Any contact with Medicare/Medicaid creates potential FCA exposure

**Baseline enforcement probability:**
- General (no specific whistleblower indicators): **3/10**
- Industry with known FCA exposure (healthcare): **5/10**
- Former employee with knowledge of improper billing/claims: **7/10**
- Government program nexus + internal compliance gaps: **8/10**

**Damage formula:**
```
Same as OIG/FCA above:
  Treble damages: 3 × government_overpayment
  Per-claim penalties: $13,946–$27,894/claim
  Relator share: 15-30% of recovery
  Defense costs: $500K–$5M+ for FCA defense even if government declines to intervene
```

**Escalation risk:** Even when DOJ declines to intervene, relators can proceed independently. Defense costs alone are significant. Qui tam filings remain under seal for months/years, meaning the company may not know it's being investigated.

**Cross-reference:** Vulnerability Catalog → Categories 4C, 4D

---

## Consumer Protection Enforcers

### FTC (Consumer Protection)

**Jurisdiction:** Federal; Section 5 unfair/deceptive acts or practices
**Trigger:** Consumer complaints (tracked in Consumer Sentinel), market monitoring, referrals, media reports
**Enforcement pattern:** Strategic — focuses on emerging consumer harms, repeat offenders, and cases with broad consumer impact
**Administration sensitivity:** HIGH — Priority areas, rulemaking, and enforcement intensity shift significantly
**Statute of limitations:** No SOL for injunctive relief; 5 years for civil penalty actions (28 USC § 2462); disgorgement subject to AMG Capital limitations
**CBH Relevance:** MEDIUM

**Baseline enforcement probability:**
- General: **3/10** (selective)
- FTC-designated priority areas: **6/10**
- Significant consumer complaints: **8/10**

**Investigation timeline:** 12–36 months

**Damage formula:**
```
Monetary judgments: amount_of_consumer_harm (disgorgement/restitution)
Civil penalties: up to $53,088/violation (2024 adjusted, for rule violations)
Consent order compliance costs: $500K–$5M (behavioral requirements + monitoring)
Consumer redress: refund_per_consumer × affected_consumers
```

**Typical outcome range:** $500K–$500M+ (depends on scope of harm)
**Escalation risk:** FTC actions are major media events — trigger private class actions, state AG actions, and sometimes congressional attention.

**Cross-reference:** Vulnerability Catalog → Categories 3A-3B

---

### CFPB

**Jurisdiction:** Federal; consumer financial products and services
**Trigger:** Consumer complaints (public database), market monitoring, examinations, referrals
**Enforcement pattern:** Active enforcement against fintech, lending, payments, and consumer financial services companies
**Administration sensitivity:** HIGH — Enforcement intensity and even agency existence has been politically contested
**Statute of limitations:** 3 years from violation for civil penalties; no specified SOL for injunctive relief
**CBH Relevance:** LOW (unless offering financial products to workers)

**Baseline enforcement probability:**
- General: **4/10** (narrower jurisdiction)
- Companies offering consumer financial products: **7/10**

**Damage formula:**
```
Civil money penalties:
  Tier 1 (reckless): $6,985/day/violation
  Tier 2 (knowing): $34,926/day/violation
  Tier 3 (knowing with substantial harm): $1,396,876/day/violation
Consumer redress: restitution to affected consumers
Consent order costs: compliance monitoring + required changes
```

**Note:** CFPB enforcement intensity fluctuates with administration. Monitor current leadership posture.

**Cross-reference:** Vulnerability Catalog → Categories 3A-3B, 6

---

## Employment Enforcers (Non-Classification)

### EEOC

**Jurisdiction:** Federal; enforces Title VII, ADA, ADEA, EPA, GINA, PWFA
**Trigger:** Individual charges of discrimination, commissioner charges, pattern-or-practice investigations, AI/algorithmic decision-making inquiries
**Enforcement pattern:** Charge-driven (individual complaints) plus strategic enforcement targeting systemic discrimination. Increasing focus on AI-driven employment decisions.
**Administration sensitivity:** Moderate — Commission composition shifts, but charge processing continues
**Statute of limitations:** 180 days from discriminatory act (300 days in deferral states) for individual charges; no SOL for pattern-or-practice Commissioner charges
**CBH Relevance:** MEDIUM — Applies to CBH's own employees; potential exposure for algorithmic decision-making affecting marketplace professionals

**Baseline enforcement probability:**
- Individual charge: **4/10** (vast majority resolved through mediation/conciliation)
- Pattern-or-practice investigation: **6/10**
- Class-wide charge with systemic indicators: **7/10**
- AI/algorithmic decision-making in covered area: **5/10** (emerging priority)

**Damage formula:**
```
Individual claim:
  Back pay + front pay + compensatory damages + punitive damages
  Title VII caps: $50K–$300K (compensatory + punitive, based on employer size)
  ADA: same caps as Title VII
  ADEA: no punitive damages but liquidated damages = double back pay for willful
  
Class/systemic:
  Back pay × class_size + compensatory × class_size (up to caps)
  Pattern-or-practice: no cap on back pay; compensatory caps per individual
  Attorney's fees: prevailing plaintiff recovers (fee-shifting)
  Consent decree compliance costs: $500K–$10M+
  
EXAMPLE: Systemic discrimination affecting 500 workers
  Average back pay: $25,000 × 500 = $12,500,000
  Compensatory: $50,000 avg × 500 = $25,000,000 (subject to per-person caps)
  Consent decree: $5,000,000
```

**Escalation risk:** EEOC pattern-or-practice findings enable private class action follow-on with substantially reduced burden of proof. EEOC focus on AI/algorithmic discrimination is expanding.

**Cross-reference:** Vulnerability Catalog → Categories 1E, 8A

---

### OSHA

**Jurisdiction:** Federal; Occupational Safety and Health Act; 29 CFR Part 1910 (general industry), 1926 (construction)
**Trigger:** Worker complaints, workplace injury/fatality reports (mandatory), programmed inspections (high-hazard industries), referrals
**Enforcement pattern:** Complaint-driven plus programmed inspections. Fatality/hospitalization reports trigger mandatory investigation within 24 hours.
**Administration sensitivity:** Moderate — Enforcement continues but penalty levels and rulemaking shift
**Statute of limitations:** 6 months from violation for citations — OSH Act § 9(c)
**CBH Relevance:** LOW for CBH directly; MEDIUM for understanding facility-side compliance (healthcare workers face above-average injury rates)

**Baseline enforcement probability:**
- General: **3/10** (limited inspectors, vast jurisdiction)
- Worker complaint filed: **5/10**
- Workplace fatality or hospitalization: **9/10** (mandatory investigation)
- High-hazard industry programmed inspection: **6/10**

**Damage formula:**
```
Penalties per violation:
  Other-than-serious: up to $16,131
  Serious: $1,116–$16,131
  Willful: $11,524–$161,323
  Repeat: up to $161,323
  Failure to abate: $16,131/day
  (2024 inflation-adjusted amounts)

Total = sum of all cited violations
Typically: $10K–$500K for standard citations
Willful + fatality: $500K–$5M+
Abatement costs: varies widely (engineering controls, PPE programs, safety training)
```

**Escalation risk:** OSHA citations are public record. Willful violations can trigger criminal referral to DOJ for prosecution. Worker fatalities generate media coverage and private wrongful death litigation.

**Cross-reference:** Vulnerability Catalog → Category 8A (workplace safety)

---

## Antitrust Enforcers

### DOJ Antitrust Division

**Jurisdiction:** Federal; Sherman Act, Clayton Act
**Trigger:** Competitor complaints, market monitoring, merger filings (HSR), inter-agency coordination with FTC, whistleblower tips
**Enforcement pattern:** Focused on horizontal agreements (price-fixing, market allocation), monopolization, and merger enforcement. Criminal program for hard-core cartels.
**Administration sensitivity:** HIGH — Enforcement philosophy (e.g., Chicago School vs. Neo-Brandeis) shifts significantly
**Statute of limitations:** Criminal: 5 years (18 USC § 3282); Civil: 4 years for private treble damage claims (Clayton Act § 4B)
**CBH Relevance:** LOW

**Baseline enforcement probability:**
- General: **2/10** (highly selective, resource-intensive)
- Sector under active DOJ scrutiny: **5/10**
- Horizontal price-fixing or market allocation: **8/10**

**Damage formula:**
```
Criminal penalties:
  Corporations: up to $100,000,000 per count (or 2× gain/loss)
  Individuals: up to $1,000,000 per count + up to 10 years imprisonment
  
Civil remedies:
  Structural relief (divestiture, dissolution)
  Conduct remedies (injunctions, compliance programs)
  
Private treble damages (follow-on):
  Actual_damages × 3 + attorney_fees
  Class action settlements typically 10-25% of theoretical single damages
```

**Escalation risk:** DOJ criminal antitrust actions trigger massive private treble damage class actions — the government case does the factual heavy lifting for plaintiffs.

**Cross-reference:** Vulnerability Catalog → Category 5

---

### FTC (Antitrust)

**Jurisdiction:** Federal; Clayton Act, FTC Act Section 5 (unfair methods of competition)
**Trigger:** Market monitoring, merger filings (HSR), competitor complaints, congressional referrals
**Enforcement pattern:** Merger review (HSR filings) is systematic; conduct cases are selective
**Administration sensitivity:** HIGH — Enforcement philosophy shifts dramatically
**Statute of limitations:** No SOL for administrative proceedings; 5 years for civil penalty actions
**CBH Relevance:** LOW

**Baseline enforcement probability:**
- Non-merger conduct cases: **2/10** (highly selective)
- Mergers/acquisitions in concentrated markets: **6/10**

**Damage formula:**
```
Merger challenges: transaction value at risk (deal blocked or conditioned)
Consent order divestitures: value of divested assets
Disgorgement: profits from anticompetitive conduct
Administrative costs: $1M–$10M+ in legal fees for contested FTC proceedings
```

**Cross-reference:** Vulnerability Catalog → Category 5

---

## Securities Enforcers

### SEC

**Jurisdiction:** Federal; securities laws (Securities Act, Exchange Act, Investment Advisers Act, etc.)
**Trigger:** Whistleblower tips (SEC whistleblower program — bounties of 10-30% of sanctions over $1M), market surveillance, financial reporting anomalies, referrals, self-reporting
**Enforcement pattern:** Active enforcement across fraud, disclosure, cybersecurity, crypto/digital assets
**Administration sensitivity:** HIGH — Chair's priorities, rulemaking agenda, and crypto/digital asset enforcement posture shift
**Statute of limitations:** 5 years for civil penalties (28 USC § 2462); disgorgement limited to 5 years (per Kokesh); 10 years for scienter-based disgorgement (per Sec. 2462A)
**CBH Relevance:** LOW (unless public or raising capital)

**Baseline enforcement probability:**
- General: **3/10**
- Public companies with disclosure issues: **6/10**
- Formal SEC investigation opened: **8/10**

**Damage formula:**
```
Civil penalties:
  Tier 1 (violation): up to $223,229/individual, $1,116,140/entity
  Tier 2 (fraud/deceit): up to $223,229/individual, $1,116,140/entity
  Tier 3 (substantial loss): up to $446,457/individual, $2,232,280/entity
  (2024 adjusted; per violation)

Disgorgement: profits from violative conduct + prejudgment interest
Officer/director bars: career-ending for individuals
Whistleblower bounty: 10-30% of sanctions exceeding $1M (paid from sanctions, not company)
```

**Escalation risk:** SEC enforcement actions trigger 10b-5 securities class actions with potential for massive shareholder damages (stock-drop claims). SEC whistleblower program creates strong incentive for internal reports.

**Cross-reference:** Vulnerability Catalog → Category 6

---

### FINRA

**Jurisdiction:** Self-regulatory organization for broker-dealers and registered representatives
**Trigger:** Routine examinations (risk-based), customer complaints, financial reporting, regulatory filings
**Enforcement pattern:** Examination-driven with targeted sweeps; disciplinary proceedings for violations
**Administration sensitivity:** Low (self-regulatory, funded by member firms)
**Statute of limitations:** FINRA disciplinary proceedings: generally 2 years from discovery; no SOL for fraud or egregious misconduct
**CBH Relevance:** N/A (unless operating a securities-related business)

**Baseline enforcement probability:**
- Routine examination finding: **5/10**
- Customer complaint pattern: **7/10**
- Financial reporting violation: **6/10**

**Damage formula:**
```
Fines: up to $15,000,000 per violation (FINRA Sanctions Guidelines)
Disgorgement of commissions/profits
Restitution to customers
Suspensions and bars for individuals
Expulsion from FINRA membership (inability to operate as broker-dealer)
```

**Cross-reference:** Vulnerability Catalog → Category 6

---

## Private Litigation Enforcers

### Plaintiff's Class Action Bar

**Jurisdiction:** Federal and state courts; depends on cause of action
**Trigger:** Any statutory violation with private right of action + large enough affected class; attorney advertising; media reports; government enforcement actions (biggest trigger for follow-on suits)
**Enforcement pattern:** Economically driven — plaintiff's firms target claims with (a) clear statutory violations, (b) large class sizes, (c) fee-shifting provisions, and (d) willing lead plaintiffs
**Administration sensitivity:** Low (driven by economics, not government policy)
**Statute of limitations:** Varies by claim type:
- FLSA collective: 2 years (3 willful)
- State wage/hour class: varies, typically 2-6 years
- CCPA data breach: 3 years (negligence)
- State UDAP: typically 3-4 years
- Securities 10b-5: 2 years from discovery, max 5 years from violation
- TCPA: 4 years
- BIPA: 5 years

**CBH Relevance:** HIGH

**Baseline enforcement probability by claim type:**
- Worker classification (FLSA/state wage): **6/10** (highly active plaintiff's bar)
- Data privacy (CCPA private right of action): **5/10** (still developing)
- Consumer protection (state UDAP): **5/10** (varies by state)
- Securities (10b-5): **7/10** for public companies with stock drops after bad news
- TCPA / robocall: **8/10** (extremely active plaintiff's bar, statutory damages per call)
- BIPA (biometric): **8/10** (uncapped statutory damages in IL, no injury requirement per Rosenbach)
- ADA digital accessibility: **6/10** (serial plaintiffs, but settlements typically modest)

**Damage formula:**
```
General formula:
  Per_claimant_damages × class_size × multiplier (if treble/liquidated)
  + attorney_fees (25-33% of settlement, or lodestar method)
  
Settlement discounts:
  Typical settlement: 10-30% of maximum theoretical exposure
  Strong claims (clear violation, large class): 20-40% of max
  Weak claims (novel theory, small class): 5-15% of max

EXAMPLE (FLSA misclassification):
  2,000 workers × $15,000 avg back wages × 2 (liquidated) = $60,000,000 max
  Realistic settlement: $6M–$18M (10-30%)
  Attorney's fees: $2M–$6M (33% of settlement)
```

**Investigation timeline:** N/A — filing is the enforcement

**Escalation risk:** The aggregation effect — individual claims worth $100–$5,000 become existential when multiplied by tens or hundreds of thousands of class members. Government enforcement actions are the primary catalyst for follow-on class actions.

**Cross-reference:** Vulnerability Catalog → All categories with private right of action

---

### PAGA Plaintiffs (California)

*(See full profile above under Employment & Worker Classification Enforcers)*

---

### MDL Panels (Judicial Panel on Multidistrict Litigation)

**Jurisdiction:** Federal; consolidates related federal civil actions for pretrial proceedings
**Trigger:** Multiple related lawsuits filed in different federal courts (typically 10+ related actions)
**Enforcement pattern:** N/A — MDL is a procedural mechanism, not an enforcer. But MDL consolidation transforms scattered individual lawsuits into coordinated mass litigation.
**Administration sensitivity:** Low (judicial, not executive branch)
**CBH Relevance:** LOW (would require large volume of related federal lawsuits)

**Why this matters for scoring:** MDL consolidation dramatically increases litigation efficiency for plaintiffs. What would be hundreds of separate small cases becomes a single coordinated proceeding with shared discovery, bellwether trials, and global settlement negotiations. If the vulnerability is likely to produce 10+ federal lawsuits, factor in MDL consolidation risk.

**Damage formula:**
```
MDL settlement = bellwether_verdict × adjustment_factor × claimant_count
Typical MDL settlements: $100M–$10B+ (mass tort/product liability)
Defense costs for MDL participation: $5M–$50M+ (coordinated discovery is expensive)
```

**Cross-reference:** Vulnerability Catalog → Any category producing federal multi-district litigation
