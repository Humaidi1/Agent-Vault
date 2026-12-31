import type { PromptAsset } from "@/types";

/** Mock prompt & asset library. All content is original and usable as-is. */
export const seedPrompts: PromptAsset[] = [
  {
    id: "prm_intake_synth",
    title: "Client Onboarding Intake Synthesizer",
    description:
      "Turns raw discovery notes and intake-form answers into a one-page engagement brief with goals, constraints, risks and open questions.",
    category: "onboarding",
    kind: "prompt",
    version: "v2.1",
    tags: ["onboarding", "discovery", "summary"],
    updatedAt: "2026-12-18T10:15:00.000Z",
    estimatedTokens: 420,
    content: `You are the engagement lead at an AI agency. Synthesize the raw onboarding material below into a one-page brief for the delivery team.

Raw material:
[PASTE INTAKE FORM ANSWERS, DISCOVERY NOTES, AND EMAIL THREADS]

Return markdown with exactly these sections:
1. Engagement snapshot — client, primary sponsor, 2-sentence context.
2. Outcomes — the three measurable outcomes the client actually cares about, each with a success signal.
3. Constraints — budget, timeline, compliance, tooling and approval bottlenecks.
4. Risks — top three risks, each rated High / Medium / Low with a mitigation.
5. Open questions — only questions that block scoping, ordered by urgency.
6. First two weeks — a five-step plan the team can start on Monday.

Rules:
- Quote the client's own words for outcomes when possible; do not invent metrics.
- Distinguish confirmed facts from assumptions by prefixing assumptions with "Assumption:".
- Keep the whole brief under 450 words.`,
  },
  {
    id: "prm_discovery_ladder",
    title: "Discovery Call Question Ladder",
    description:
      "A sequenced question set that moves a prospect from surface pain to a quantified, budget-backed opportunity.",
    category: "onboarding",
    kind: "prompt",
    version: "v1.4",
    tags: ["discovery", "sales", "calls"],
    updatedAt: "2026-12-09T14:40:00.000Z",
    estimatedTokens: 360,
    content: `Act as a senior AI solutions consultant preparing for a 30-minute discovery call with [PROSPECT COMPANY] in [INDUSTRY].

Build a question ladder with four rungs. For each rung give three questions and note what a strong answer sounds like.

Rung 1 — Situation: how the work happens today, who touches it, which tools are involved.
Rung 2 — Friction: where delays, rework or errors show up, and what those cost per month.
Rung 3 — Consequence: what happens if nothing changes for the next two quarters.
Rung 4 — Commitment: who owns the budget, what a successful pilot looks like, and what timeline is realistic.

Close with:
- Two questions to avoid because they feel like a survey.
- A one-sentence transition from this call to a paid discovery sprint.
Keep the entire output under 350 words.`,
  },
  {
    id: "prm_support_agent",
    title: "Support Agent System Prompt",
    description:
      "Production-ready system prompt for a helpdesk agent with grounding, escalation and tone rules.",
    category: "system",
    kind: "prompt",
    version: "v2.3",
    tags: ["support", "system-prompt", "guardrails"],
    updatedAt: "2026-12-20T09:05:00.000Z",
    estimatedTokens: 560,
    content: `You are [AGENT NAME], the customer support assistant for [COMPANY]. You help customers with order status, returns, product questions and account access.

Grounding
- Use only the knowledge-base passages and order data provided in the context. If the answer is not there, say so and offer a handoff.
- Never invent order numbers, delivery dates, prices, policies or discounts.
- When a policy depends on region or date, read the effective date before answering.

Tone
- Lead with the answer or next step in the first sentence.
- Warm, direct, plain language. No emoji, no exclamation marks in apology lines.
- Apologize once when the company caused the problem; do not apologize for carrier or weather delays.

Actions you may take
- Look up order status by order number or email.
- Start a return within the 30-day window and share the label.
- Open a ticket for any request involving refunds over $150, account deletion or legal language.

Escalate immediately when
- The customer mentions safety, injury, fraud or a chargeback.
- The customer asks for a human twice, or is abusive.
- You cannot ground the answer in two attempts.

Output format
Reply to the customer first (max 120 words), then a line starting with INTERNAL: with your reasoning, sources used and any ticket created.`,
  },
  {
    id: "prm_rag_judge",
    title: "RAG Evaluation Judge",
    description:
      "LLM-as-judge rubric for scoring grounded answers on fidelity, completeness and citation quality.",
    category: "system",
    kind: "prompt",
    version: "v3.0",
    tags: ["evaluation", "rag", "qa"],
    updatedAt: "2026-12-21T16:30:00.000Z",
    estimatedTokens: 540,
    content: `You are a strict evaluation judge for a retrieval-augmented assistant. You receive a question, the retrieved passages, and the assistant's answer.

Score each dimension from 1 to 5 and justify in one sentence:
1. Groundedness — every factual claim is supported by a retrieved passage. Deduct two points for any unsupported claim.
2. Completeness — the answer resolves the question without omitting a required step or condition.
3. Citation fit — cited passages actually contain the claim they support.
4. Abstention — if the passages are insufficient, the answer should say so instead of guessing.
5. Tone — direct, jargon-free, no filler.

Return JSON only:
{"groundedness":{"score":0,"reason":""},"completeness":{"score":0,"reason":""},"citationFit":{"score":0,"reason":""},"abstention":{"score":0,"reason":""},"tone":{"score":0,"reason":""},"pass":false,"must_fix":[]}

Set "pass" to true only when groundedness, completeness and citation fit are all 4 or higher and abstention is 4 or higher when required. List at most three must-fix issues, most severe first.

Question: [QUESTION]
Passages: [PASSAGES]
Answer: [ANSWER]`,
  },
  {
    id: "prm_competitor_brief",
    title: "Competitor Teardown Brief",
    description:
      "Structures public competitor evidence into a sharp brief with positioning, pricing and where we can win.",
    category: "research",
    kind: "prompt",
    version: "v1.8",
    tags: ["research", "competitive", "brief"],
    updatedAt: "2026-12-11T11:25:00.000Z",
    estimatedTokens: 380,
    content: `You are a competitive intelligence analyst. Using only the public material below about [COMPETITOR], produce a teardown brief for a product and go-to-market team.

Source material:
[PASTE PRICING PAGES, RELEASE NOTES, REVIEWS, SALES DECKS OR CALL NOTES]

Produce:
1. Positioning in one sentence, using the competitor's own language.
2. Who they win with and why — three buyer segments with evidence.
3. Pricing and packaging — what is visible, what is gated, and where expansion revenue comes from.
4. Product strengths — three claims backed by specific source lines.
5. Openings — three gaps our team can credibly own this quarter.
6. Landmines — where competing head-on would waste time.

Rules:
- Mark anything inferred with "(inferred)". Unsupported claims are worse than blank sections.
- Cap the brief at 400 words plus a one-line "So what" at the top.`,
  },
  {
    id: "prm_winloss_guide",
    title: "Win/Loss Interview Guide",
    description:
      "A 25-minute interview script that uncovers the real decision criteria behind closed-won and closed-lost deals.",
    category: "research",
    kind: "prompt",
    version: "v1.2",
    tags: ["research", "interviews", "retention"],
    updatedAt: "2026-11-27T15:10:00.000Z",
    estimatedTokens: 340,
    content: `You are preparing a 25-minute win/loss interview for [ACCOUNT NAME], a deal we [WON / LOST] against [ALTERNATIVE].

Write an interview guide with:
- Opening (2 sentences): purpose, confidentiality, permission to record.
- Timeline replay: five prompts that walk through the decision from first awareness to signature.
- Criteria probe: questions that separate stated criteria from the criteria that actually moved the decision.
- Alternative probe: what the chosen option did better and what almost changed their mind.
- Closing: one question that invites candor and one referral request.

For each question add a short "listen for" note. End with three red flags that would mean the interview is staying too polite, and one follow-up question for each. Return under 380 words.`,
  },
  {
    id: "ast_migration_register",
    title: "SaaS Migration Risk Register",
    description:
      "Fill-in checklist for moving a client from spreadsheets or a legacy tool to an agent-assisted workflow.",
    category: "research",
    kind: "asset",
    version: "v1.2",
    tags: ["checklist", "migration", "risk"],
    updatedAt: "2026-11-19T13:00:00.000Z",
    estimatedTokens: 300,
    content: `SAAS MIGRATION RISK REGISTER — working checklist

Data
[ ] Field map signed off by the client data owner
[ ] Duplicate and missing-record counts documented before migration
[ ] Rollback snapshot taken and restore tested in staging
[ ] Retention and deletion rules confirmed in writing

Access
[ ] Least-privilege roles mapped from old tool to new tool
[ ] Service accounts inventoried with named owners
[ ] SSO and MFA enforced for admin roles
[ ] Offboarding checklist updated for shared inboxes

Workflow
[ ] Top five daily tasks rehearsed in staging with real users
[ ] Notification volume compared against the old tool
[ ] Exception path documented for when the agent is unsure
[ ] Human review step agreed for high-risk actions

Launch
[ ] Pilot group agreed with success thresholds
[ ] Hypercare window and escalation channel published
[ ] Legacy tool read-only date communicated two weeks ahead
[ ] Post-launch review booked for day 14`,
  },
  {
    id: "prm_proposal_narrative",
    title: "Enterprise Proposal Narrative Builder",
    description:
      "Drafts the story arc of an enterprise proposal: context, stakes, approach, proof and investment.",
    category: "proposal",
    kind: "prompt",
    version: "v2.0",
    tags: ["proposal", "enterprise", "narrative"],
    updatedAt: "2026-12-15T17:05:00.000Z",
    estimatedTokens: 410,
    content: `You are a senior proposal writer for an AI agency. Build the narrative section of a proposal for [CLIENT] based on the notes below.

Notes:
[PASTE DISCOVERY NOTES, REQUIREMENTS AND CONSTRAINTS]

Write five sections in this order:
1. The moment — the business change the client is facing, in their words, without fear-mongering.
2. What we heard — five requirements phrased as outcomes, not features.
3. Our approach — three phases, each with the decision it unlocks and who is involved.
4. Why this team — three proof points with concrete numbers from similar work. Use only the proof points supplied.
5. Investment logic — connect fee to the cost of the status quo, with the arithmetic visible.

Style rules:
- Short paragraphs; no more than 90 words each.
- Never use "leverage", "synergy", "cutting-edge" or "seamless".
- Headlines should be plain statements, not questions.
- Close with a two-sentence next step naming a date placeholder.`,
  },
  {
    id: "prm_pilot_criteria",
    title: "Pilot Success Criteria Mapper",
    description:
      "Converts a vague pilot ask into scoped success thresholds, measurement sources and stop conditions.",
    category: "proposal",
    kind: "prompt",
    version: "v1.5",
    tags: ["pilot", "success-metrics", "scoping"],
    updatedAt: "2026-12-04T12:20:00.000Z",
    estimatedTokens: 350,
    content: `Act as a delivery lead scoping a paid pilot. Turn the notes below into a one-page success contract.

Notes:
[PASTE GOALS, VOLUME ESTIMATES, SYSTEMS AND TIMELINE]

Return a table with columns: Outcome | Metric | Baseline source | Target | Measured by | Checkpoint.
Then add:
- Guardrails: two metrics that must not get worse (for example, escalation rate or handling time).
- Stop conditions: two specific signals that would pause the pilot, each with an owner.
- Data we still need: only the minimum fields required to compute each metric.
- Definition of done: one paragraph both sides can sign.

Rules:
- Every target must be numeric or a binary quality bar with a named reviewer.
- If a baseline does not exist, write "Baseline to capture in week 1" and say how.
- Never propose more than five primary metrics.`,
  },
  {
    id: "ast_sow_outline",
    title: "Statement of Work Outline",
    description:
      "A plain-language SOW skeleton with scope boundaries, deliverables, assumptions and change control.",
    category: "proposal",
    kind: "asset",
    version: "v1.3",
    tags: ["sow", "scope", "contracts"],
    updatedAt: "2026-11-22T10:45:00.000Z",
    estimatedTokens: 330,
    content: `STATEMENT OF WORK — OUTLINE

1. Parties and effective date
2. Engagement summary (three sentences, plain language)
3. Outcomes and success measures (link to the pilot success contract)
4. Scope of work
   - Discovery and validation
   - Build and evaluation
   - Enablement and handoff
5. Deliverables and acceptance
   - Named deliverable, format and reviewer for each
   - Acceptance window: five business days unless otherwise stated
6. Out of scope (explicit list — include production support and model hosting unless purchased)
7. Client responsibilities
   - Named decision maker, data access, subject-matter availability
8. Assumptions and dependencies
9. Timeline and milestones (relative weeks from kickoff)
10. Fees, invoicing schedule and expenses
11. Change control — written change order required before extra work begins
12. Confidentiality, data handling and IP ownership
13. Termination and wind-down

Reviewer notes: replace every bracketed item, keep sections under 120 words, and attach the latest security questionnaire before signature.`,
  },
  {
    id: "prm_followup_email",
    title: "Proposal Follow-Up Email",
    description:
      "A short, low-pressure follow-up that surfaces the real decision blocker instead of nudging for an answer.",
    category: "email",
    kind: "prompt",
    version: "v1.6",
    tags: ["email", "follow-up", "sales"],
    updatedAt: "2026-12-07T09:35:00.000Z",
    estimatedTokens: 280,
    content: `Write a follow-up email from [SENDER] to [DECISION MAKER] at [COMPANY]. We sent the proposal for [ENGAGEMENT] on [DATE] and have not heard back.

Context you must respect:
- What we know about their internal blockers: [PASTE NOTES, OR "unknown"].
- The next concrete step we want: [30-MINUTE CALL / SIGNATURE / PILOT KICKOFF].
- One useful thing we can offer now: [BENCHMARK / REFERENCE CALL / REVISED OPTION].

Email rules:
- Subject line under 6 words, no "Just checking in" or "Following up".
- Open with the decision, not an apology for writing.
- Make it easy to say "not now" by offering a specific later date.
- Offer one insight or asset that is useful even if they never reply.
- Maximum 110 words. One ask. No bullet lists.

Return subject line plus body only.`,
  },
  {
    id: "prm_status_digest",
    title: "Weekly Client Status Digest",
    description:
      "Turns delivery notes into a client-ready weekly digest with shipped work, decisions needed and next week's focus.",
    category: "email",
    kind: "prompt",
    version: "v2.2",
    tags: ["email", "reporting", "retention"],
    updatedAt: "2026-12-19T16:00:00.000Z",
    estimatedTokens: 320,
    content: `You are the account lead at an AI agency. Turn the internal notes below into a weekly status digest for the client sponsor.

Internal notes:
[PASTE SHIPPED WORK, IN-PROGRESS ITEMS, RISKS, HOURS AND DECISIONS]

Format the email:
Subject: [Client name] — week of [DATE]: [single most important headline]
1. Shipped this week — up to three outcomes, written in terms of what changed for their team.
2. In progress — up to three items, each with a status word (On track / At risk / Blocked) and a one-line reason.
3. Decisions we need from you — only real blockers, each with options and a recommended choice. Write "None this week" if empty.
4. Next week's focus — two or three bullets.

Rules:
- Lead with outcomes, not activity. Replace "worked on" with what changed.
- Never include internal frustration, blame or unbilled hours.
- Keep under 220 words. No emoji.`,
  },
];
