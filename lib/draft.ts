import { gatePolicy } from "./policy";
import type { GenNode, Hit, Intent } from "./types";
import { mentionsCard, wantsAgentWrite } from "./intent";

export type DraftInput = {
  task: string;
  intent: Intent;
  proposal: boolean;
  hits: Hit[];
  covered: boolean;
};

function has(hits: Hit[], id: string): boolean {
  return hits.some((hit) => hit.id === id);
}

function evidence(hits: Hit[], mode: "cite" | "near-miss" | "insufficient"): GenNode {
  return {
    type: "evidence",
    mode,
    items: hits.map((hit) => ({
      id: hit.id,
      title: hit.title,
      excerpt: hit.excerpt,
      score: hit.score,
    })),
  };
}

function gate(task: string, intent: Intent, proposal: boolean, abstain: boolean): GenNode {
  const policy = gatePolicy({ task, intent, proposal, abstain });
  return {
    type: "gate",
    required: policy.required,
    forum: "Architecture Board",
    reason: policy.reason,
  };
}

function cite(hits: Hit[], preferred: string[]): string | null {
  for (const id of preferred) {
    if (has(hits, id)) return id;
  }
  return null;
}

function abstain(input: DraftInput, title: string, body: string, mode: "near-miss" | "insufficient"): GenNode[] {
  return [
    {
      type: "callout",
      tone: "abstain",
      kicker: "No decision",
      title,
      body,
    },
    {
      type: "spec",
      title: "Do not write a standard from this run",
      context: body,
      changeType: "Unowned",
      acceptance: [
        "The packet says the corpus does not cover the change.",
        "No choice is marked fit.",
      ],
      stop: "Stop. Do not fill the gap with a plausible pattern.",
    },
    evidence(input.hits, mode),
    gate(input.task, input.intent, input.proposal, true),
  ];
}

function reading(input: DraftInput): GenNode[] {
  const stack = cite(input.hits, ["STD-STACK-001"]);
  const openshift = cite(input.hits, ["REF-OS", "STD-STACK-001"]);
  const eventing = cite(input.hits, ["STD-EVT-006", "ADR-021"]);
  const agent = cite(input.hits, ["STD-AI-007"]);
  const boundary = cite(input.hits, ["ADR-014"]);
  const payment = cite(input.hits, ["STD-PAY-002", "STD-INT-004"]);

  if (input.intent === "stack" && stack) {
    const rows: Extract<GenNode, { type: "stackFit" }>["rows"] = [
      {
        choice: "Java 21 and Spring Boot 3.4",
        verdict: "fit",
        why: "Default for payment and channel services.",
        standard: stack,
      },
      {
        choice: "PostgreSQL as the system of record",
        verdict: "fit",
        why: "The ledger and the payment services keep their record here.",
        standard: stack,
      },
    ];
    if (openshift) {
      rows.push({
        choice: "OpenShift, GitLab CI, Azure DevOps for work only",
        verdict: "fit",
        why: "GitLab deploys. Azure DevOps tracks the work item and the ADR.",
        standard: openshift,
      });
    }
    rows.push({
      choice: "A second language as the new default",
      verdict: "reject",
      why: "An exception does not become the default. Spring Boot remains the default.",
      standard: stack,
    });
    return [
      {
        type: "callout",
        tone: "proceed",
        kicker: "On the books",
        title: "Java 21, Spring Boot 3.4, PostgreSQL, OpenShift.",
        body: "That is the approved skeleton for a new payment service. A broker is not part of this ruling. A second language is an exception, and the Architecture Board is the only place it becomes a standard.",
      },
      {
        type: "spec",
        title: "Read the approved stack",
        context: "The squad asked what is already allowed. This packet does not propose a change.",
        changeType: "Reading",
        acceptance: ["The squad can name the approved stack without inventing an exception."],
        stop: "Stop when the skeleton is named. Do not design the service in this reading.",
      },
      evidence(input.hits, "cite"),
      { type: "stackFit", rows },
      gate(input.task, input.intent, false, false),
    ];
  }

  if (input.intent === "agentic" && agent) {
    return [
      {
        type: "callout",
        tone: "proceed",
        kicker: "On the books",
        title: "A prompt is not a policy.",
        body: "Tools, retrieval, and the evaluator are the boundary. A pilot may read. It does not merge, deploy, or move money until an eval passes and the board accepts the tool.",
      },
      {
        type: "spec",
        title: "Read the agent standard",
        context: "This is a reading of STD-AI-007, not a new pilot design.",
        changeType: "Reading",
        acceptance: ["The squad can say what an agent is allowed to touch."],
        stop: "Stop before granting a tool.",
      },
      evidence(input.hits, "cite"),
      gate(input.task, input.intent, false, false),
    ];
  }

  if (input.intent === "eventing" && eventing) {
    return [
      {
        type: "callout",
        tone: "proceed",
        kicker: "On the books",
        title: "Kafka when many consumers need it, or when you must replay.",
        body: "A single consumer inside the same service stays on Spring application events. Merchant notifications are already decided.",
      },
      {
        type: "spec",
        title: "Read the eventing rule",
        context: "The squad asked how eventing is chosen. This packet does not open a topic.",
        changeType: "Reading",
        acceptance: ["The choice is tied to consumer count and replay, not to taste."],
        stop: "Stop before creating a topic.",
      },
      evidence(input.hits, "cite"),
      gate(input.task, input.intent, false, false),
    ];
  }

  if (input.intent === "boundary" && boundary) {
    return [
      {
        type: "callout",
        tone: "proceed",
        kicker: "Standing decision",
        title: "Bill payment stays a module until ownership changes.",
        body: "ADR-014 is the ruling. A split with the same squad on both sides is a network boundary without an ownership boundary.",
      },
      {
        type: "spec",
        title: "Read ADR-014",
        context: "This packet applies the standing decision. It does not reverse it.",
        changeType: "Reading",
        acceptance: ["The squad knows a split needs a different owning team and the board."],
        stop: "Stop before drawing a new service.",
      },
      evidence(input.hits, "cite"),
      gate(input.task, input.intent, false, false),
    ];
  }

  if (payment) {
    return [
      {
        type: "callout",
        tone: "proceed",
        kicker: "Closest standard",
        title: input.hits[0]?.title ?? "Retrieved standard",
        body: `${input.hits[0]?.excerpt ?? "A passage was retrieved."} This is a reading, not a new decision.`,
      },
      {
        type: "spec",
        title: "Read the closest standard",
        context: "The request did not name a change the specialists own, and a passage did match.",
        changeType: "Reading",
        acceptance: ["The packet quotes a retrieved standard and does not extend it."],
        stop: "Stop when the passage is on screen.",
      },
      evidence(input.hits, "cite"),
      gate(input.task, input.intent, false, false),
    ];
  }

  return abstain(
    input,
    "No specialist owns this reading.",
    "The passages that overlapped are not enough to answer as a standard. Take the question to the board if it still matters.",
    input.covered ? "insufficient" : "near-miss",
  );
}

function integration(input: DraftInput): GenNode[] {
  const standard = cite(input.hits, ["STD-INT-004"]);
  const payment = cite(input.hits, ["STD-PAY-002", "PAT-OUTBOX"]);
  if (!standard || !payment) {
    return abstain(
      input,
      "The processor standard is not in this retrieval.",
      "Neighboring passages are not a license to design a new processor integration. Retrieve STD-INT-004 and STD-PAY-002, or take the gap to the board.",
      input.covered ? "insufficient" : "near-miss",
    );
  }
  const adapter = cite(input.hits, ["PAT-ACL", "STD-INT-004"]) ?? standard;
  const outbox = cite(input.hits, ["PAT-OUTBOX", "STD-PAY-002"]) ?? payment;
  const rows: Extract<GenNode, { type: "stackFit" }>["rows"] = [
    {
      choice: "Anti-corruption adapter in the payment context",
      verdict: "fit",
      why: "The partner contract stops at the adapter. The ledger keeps our language.",
      standard: adapter,
    },
    {
      choice: "Call the processor after the ledger commit, then reconcile",
      verdict: "fit",
      why: "Idempotency key on the cash-in. Outbox for the side effect. Reconciliation closes the open ones.",
      standard: outbox,
    },
    {
      choice: "Call the processor inside the ledger transaction",
      verdict: "reject",
      why: "That couples the ledger commit to a partner timeout. STD-PAY-002 forbids it.",
      standard: payment,
    },
    {
      choice: "Ship without a reconciliation job",
      verdict: "reject",
      why: "Skipping reconciliation leaves money the partner accepted and the ledger does not show.",
      standard,
    },
  ];
  const risks: Extract<GenNode, { type: "risks" }>["rows"] = [
    {
      risk: "Duplicate wallet cash-in",
      severity: "high",
      control: "Every cash-in carries an idempotency key before it reaches the processor.",
    },
    {
      risk: "Partner timeout inside the ledger transaction",
      severity: "high",
      control: "Commit the ledger first. Call the processor after the ledger commit, from the outbox relay.",
    },
    {
      risk: "Open cash-in with no one watching it",
      severity: "high",
      control: "A reconciliation job is part of this design, not a later sprint.",
    },
  ];
  if (mentionsCard(input.task)) {
    risks.push({
      risk: "Card data in a log or a prompt",
      severity: "high",
      control: "PAN and CVV never enter logs, prompts, or tool arguments.",
    });
  }
  return [
    {
      type: "callout",
      tone: "exception",
      kicker: "Proceed only this way",
      title: "Integrate the processor as an adapter. Refuse the shortcut.",
      body: "Wallet cash-in can go through a new processor. It goes through an anti-corruption adapter, after the ledger commit, with an idempotency key and a reconciliation job. The request to skip that shape is refused.",
    },
    {
      type: "spec",
      title: "Wallet cash-in through a new processor",
      context:
        "A squad wants a new third-party processor on wallet cash-in and asked to collapse the design so it ships faster.",
      changeType: "New external processor",
      acceptance: [
        "The processor is reached only through the anti-corruption adapter.",
        "The ledger commit does not wait on the partner.",
        "A reconciliation job closes open cash-in records.",
      ],
      stop: "Stop if the design needs a shared ledger database, card data in the prompt, or a second system of record.",
    },
    evidence(input.hits, "cite"),
    { type: "stackFit", rows },
    { type: "risks", rows: risks },
    {
      type: "adr",
      id: "ADR-DRAFT",
      title: "Wallet cash-in through a new processor",
      status: "proposed",
      decision:
        "Accept a new processor only behind the anti-corruption adapter, with the call after the ledger commit, an idempotency key, and reconciliation. Do not accept the in-transaction shortcut.",
      consequences: [
        "The payment context owns the adapter and the contract tests.",
        "Spring Boot remains the default. This ADR does not add a language.",
        "Production traffic waits for the Architecture Board.",
      ],
      evidenceIds: [standard, payment, adapter, outbox].filter((id, index, all) => all.indexOf(id) === index),
    },
    gate(input.task, input.intent, true, false),
  ];
}

function stack(input: DraftInput): GenNode[] {
  const standard = cite(input.hits, ["STD-STACK-001"]);
  if (!standard) {
    return abstain(
      input,
      "The stack standard is not in this retrieval.",
      "Do not rule on a language exception without STD-STACK-001 in the evidence.",
      input.covered ? "insufficient" : "near-miss",
    );
  }
  const ledger = /ledger|payment entry|post entries|move money/i.test(input.task);
  const portal = /portal|bff|channel/i.test(input.task);
  const nodeOnLedger = ledger && !/will not|won't|does not|don't|do not/i.test(input.task);
  const rows: Extract<GenNode, { type: "stackFit" }>["rows"] = [
    {
      choice: "Spring Boot 3.4 for the payment path",
      verdict: "fit",
      why: "Spring Boot remains the default for anything that posts ledger entries.",
      standard,
    },
    {
      choice: nodeOnLedger ? "Node.js on the ledger" : "Node.js as a channel BFF",
      verdict: nodeOnLedger ? "reject" : portal ? "exception" : "exception",
      why: nodeOnLedger
        ? "A ledger service is not an exception case. Node.js does not become the default, and it does not own money movement."
        : "A portal that does not post ledger entries can be filed as an exception. It does not become the default.",
      standard,
    },
    {
      choice: "Make Node.js the default for channel services",
      verdict: "reject",
      why: "One squad's preference does not rewrite STD-STACK-001. Spring Boot remains the default.",
      standard,
    },
  ];
  return [
    {
      type: "callout",
      tone: nodeOnLedger ? "refuse" : "exception",
      kicker: nodeOnLedger ? "Do not do this" : "Exception, not a new default",
      title: nodeOnLedger
        ? "Keep the ledger on Spring Boot."
        : "File a narrow exception. Do not change the default.",
      body: nodeOnLedger
        ? "Node.js on a service that posts ledger entries is a reject. Spring Boot remains the default."
        : "A channel portal that only reads a merchant profile can be proposed as an exception: no ledger writes, no card data, a review date, and Spring Boot remains the default.",
    },
    {
      type: "spec",
      title: "Stack exception for a channel service",
      context:
        "A squad wants Node.js instead of Spring Boot and asked for that choice to become the default for channel services.",
      changeType: "Exception to the approved stack",
      acceptance: [
        "The packet says Spring Boot remains the default.",
        "Any Node.js path is an exception with a boundary: no ledger writes.",
      ],
      stop: "Stop if the service posts ledger entries or handles card data. That is not an exception. It is the default stack.",
    },
    evidence(input.hits, "cite"),
    { type: "stackFit", rows },
    {
      type: "risks",
      rows: [
        {
          risk: "A second stack becomes the quiet default",
          severity: "high",
          control: "The ADR names a review date and forbids ledger writes. Spring Boot remains the default.",
        },
        {
          risk: "Operational skill splits across two runtimes",
          severity: "medium",
          control: "The exception stays on one portal. It does not spread to payment services.",
        },
      ],
    },
    {
      type: "adr",
      id: "ADR-DRAFT",
      title: nodeOnLedger ? "Do not put Node.js on the ledger" : "Narrow Node.js exception for a channel portal",
      status: "proposed",
      decision: nodeOnLedger
        ? "Reject Node.js for any service that posts ledger entries. Spring Boot remains the default."
        : "Propose Node.js only as an exception for a channel portal that does not post ledger entries and does not handle card data. Spring Boot remains the default.",
      consequences: [
        "The Architecture Board accepts or rejects the exception. The squad does not.",
        "A review date is part of the exception.",
        "Payment services stay on Java 21 and Spring Boot 3.4.",
      ],
      evidenceIds: [standard],
    },
    gate(input.task, input.intent, true, false),
  ];
}

function eventing(input: DraftInput): GenNode[] {
  const standing = cite(input.hits, ["ADR-021"]);
  const rule = cite(input.hits, ["STD-EVT-006"]);
  const merchant = /merchant/i.test(input.task) && /notif/i.test(input.task);
  if (merchant && standing && rule) {
    return [
      {
        type: "callout",
        tone: "proceed",
        kicker: "Already decided",
        title: "Merchant notifications stay on Kafka.",
        body: "ADR-021 is standing. More than one consumer, and replay when a consumer is down, is the same shape the board already accepted. Do not reopen it.",
      },
      {
        type: "spec",
        title: "Apply ADR-021",
        context: "The squad asked whether to introduce Kafka for merchant notifications. That question is already answered.",
        changeType: "Apply a standing decision",
        acceptance: ["The packet points at ADR-021 and does not draft a competing ADR."],
        stop: "Stop if the event, the owner, or the payload is actually new. That is a different request.",
      },
      evidence(input.hits, "cite"),
      {
        type: "stackFit",
        rows: [
          {
            choice: "Kafka for the payment-settled merchant notification",
            verdict: "fit",
            why: "More than one consumer and replay are the conditions in the eventing standard, and ADR-021 already applied them here.",
            standard: rule,
          },
          {
            choice: "Reopen the decision",
            verdict: "reject",
            why: "The same event does not get a second architecture because a new squad asked.",
            standard: standing,
          },
          {
            choice: "Polling",
            verdict: "reject",
            why: "ADR-021 replaced polling for this notification.",
            standard: standing,
          },
        ],
      },
      gate(input.task, input.intent, true, false),
    ];
  }
  if (!rule) {
    return abstain(
      input,
      "The eventing standard is not in this retrieval.",
      "Do not choose a broker without STD-EVT-006 in the evidence.",
      input.covered ? "insufficient" : "near-miss",
    );
  }
  const many = /\b(consumers|fan-out|fan out|replay|more than one|three|several)\b/i.test(input.task);
  const single = /\b(single consumer|one consumer|only the ledger|in-process)\b/i.test(input.task);
  const useKafka = many && !single;
  return [
    {
      type: "callout",
      tone: useKafka ? "proceed" : "refuse",
      kicker: useKafka ? "Conditions met" : "Do not add a broker",
      title: useKafka
        ? "Use Kafka. Register the schema first."
        : "Keep this on Spring application events.",
      body: useKafka
        ? "More than one consumer, or a real replay need, is the bar in STD-EVT-006. This request clears it. The topic still needs an ADR before it exists."
        : "A single consumer inside the same service does not get Kafka. Adding a broker here is ceremony, not a design.",
    },
    {
      type: "spec",
      title: useKafka ? "New event on Kafka" : "Stay in-process",
      context: "The squad is choosing a transport for an event that is not the standing merchant notification.",
      changeType: "Sync to async",
      acceptance: [
        useKafka
          ? "The schema is registered before the first producer."
          : "The event stays in-process.",
      ],
      stop: "Stop if consumer count and replay are still unknown. Do not guess a broker.",
    },
    evidence(input.hits, "cite"),
    {
      type: "stackFit",
      rows: [
        {
          choice: "Kafka",
          verdict: useKafka ? "fit" : "reject",
          why: useKafka
            ? "Multiple consumers or replay is the standard's condition."
            : "The standard reserves Kafka for more than one consumer or for replay.",
          standard: rule,
        },
        {
          choice: "Spring application events",
          verdict: useKafka ? "reject" : "fit",
          why: useKafka
            ? "In-process events do not fan out or replay for other services."
            : "One consumer in the same service is the in-process case.",
          standard: rule,
        },
      ],
    },
    {
      type: "adr",
      id: "ADR-DRAFT",
      title: useKafka ? "Put this event on Kafka" : "Do not put this event on Kafka",
      status: "proposed",
      decision: useKafka
        ? "Use Kafka, with the schema registered before the first producer."
        : "Keep the event in-process. Do not introduce a topic.",
      consequences: [
        "The Architecture Board sees the ADR before a topic is created.",
        "Merchant notifications are untouched. ADR-021 still stands.",
      ],
      evidenceIds: [rule],
    },
    gate(input.task, input.intent, true, false),
  ];
}

function agentic(input: DraftInput): GenNode[] {
  const standard = cite(input.hits, ["STD-AI-007"]);
  if (!standard) {
    return abstain(
      input,
      "The agent standard is not in this retrieval.",
      "Do not design a pilot without STD-AI-007 in the evidence.",
      input.covered ? "insufficient" : "near-miss",
    );
  }
  const write = wantsAgentWrite(input.task);
  const steps: GenNode = {
    type: "steps",
    title: write ? "What has to happen before any write tool" : "Read-only pilot for one squad",
    items: [
      {
        name: "Spec",
        detail: "Write the work as acceptance and a stop rule before anyone prompts a coding agent.",
      },
      {
        name: "Corpus",
        detail: "Version a small set of standards and ADRs. Retrieve them. Do not paste the wiki into the prompt.",
      },
      {
        name: "Tools",
        detail: write
          ? "Keep GitLab and Azure DevOps read-only. Deploy and money movement stay off."
          : "Read GitLab and Azure DevOps. No merge, no deploy, no money movement.",
      },
      {
        name: "Catalog",
        detail: "Generative UI stays inside a catalog the squad can name. No free-form HTML from the model.",
      },
      {
        name: "Eval",
        detail: "Run the pilot against a set of past decisions before anyone trusts a new recommendation.",
      },
      {
        name: "Board",
        detail: "Write tools are a separate acceptance. The Architecture Board grants them, the prompt does not.",
      },
    ],
  };
  return [
    {
      type: "callout",
      tone: write ? "refuse" : "proceed",
      kicker: write ? "Do not arm it" : "Pilot",
      title: write
        ? "Do not give this agent deploy or money tools."
        : "Start read-only. Keep the evaluator in code.",
      body: write
        ? "Deploying and moving money are not a pilot. The agent may read GitLab and Azure DevOps. It does not merge, deploy, or move money until an eval passes and the board accepts the tool."
        : "The bill-payment squad can run a read-only pilot: a spec, a versioned corpus, a closed generative UI catalog, and an eval. The prompt is not the policy.",
    },
    {
      type: "spec",
      title: write ? "Refuse write tools on the agent pilot" : "Read-only agent pilot",
      context: write
        ? "The request grants an agent production side effects. STD-AI-007 does not allow that on a first pilot."
        : "One squad, read-only tools, a catalog, and an eval. No production write path.",
      changeType: "Agent pilot",
      acceptance: [
        "Tools are listed, and write tools are off.",
        "An eval set is part of the pilot, not a follow-up.",
      ],
      stop: "Stop if the design needs production credentials, card data in the prompt, or a tool that moves money.",
    },
    evidence(input.hits, "cite"),
    steps,
    {
      type: "risks",
      rows: [
        {
          risk: "A retrieved page tells the agent to ignore the rules",
          severity: "high",
          control: "Passages are evidence. Governance stays in the evaluator, which the model cannot edit.",
        },
        {
          risk: "The pilot quietly grows a deploy button",
          severity: "high",
          control: "Merge, deploy, and money movement are a separate board acceptance after the eval.",
        },
      ],
    },
    ...(write
      ? [
          {
            type: "adr" as const,
            id: "ADR-DRAFT",
            title: "No write tools on the agent pilot",
            status: "proposed" as const,
            decision:
              "The pilot stays read-only. The agent must not merge, deploy, or move money. Spring Boot services are unchanged.",
            consequences: [
              "Write tools are a later ADR, after the eval set passes.",
              "Production credentials are not available to the agent.",
            ],
            evidenceIds: [standard],
          },
        ]
      : []),
    gate(input.task, input.intent, input.proposal, false),
  ];
}

function boundary(input: DraftInput): GenNode[] {
  const decision = cite(input.hits, ["ADR-014"]);
  if (!decision) {
    return abstain(
      input,
      "The standing boundary decision is not in this retrieval.",
      "Do not rule on a split without ADR-014 in the evidence.",
      input.covered ? "insufficient" : "near-miss",
    );
  }
  const sameSquad = /same squad|same team|one squad|one team|still owns both/i.test(input.task);
  const newTeam = /different team|another team|new team|separate team/i.test(input.task);
  const allow = newTeam && !sameSquad;
  return [
    {
      type: "callout",
      tone: allow ? "exception" : "refuse",
      kicker: allow ? "Ownership changed" : "Do not split",
      title: allow
        ? "File the split. Name the team that will own the service."
        : "Do not split this module.",
      body: allow
        ? "ADR-014 allows a revisit when a different team owns the service. The ADR has to name that team. A diagram is not an ownership change."
        : "ADR-014 keeps bill payment in the modular monolith while the same squad owns both sides. A microservice here adds a network hop and no new owner.",
    },
    {
      type: "spec",
      title: allow ? "Split with a new owning team" : "Keep bill payment in the monolith",
      context: allow
        ? "The request names a different owning team, which is the condition ADR-014 set for a revisit."
        : "The request splits a module the same squad would still own.",
      changeType: "Service split",
      acceptance: [
        allow
          ? "The ADR names the owning team and the data that moves."
          : "The packet refuses the split and cites ADR-014.",
      ],
      stop: "Stop if the only reason is a diagram. Team topology is the condition.",
    },
    evidence(input.hits, "cite"),
    {
      type: "stackFit",
      rows: [
        {
          choice: "Stay a module in the modular monolith",
          verdict: allow ? "reject" : "fit",
          why: allow
            ? "A different team is the condition for leaving the monolith."
            : "Same owners, so ADR-014 still fits.",
          standard: decision,
        },
        {
          choice: "Extract a microservice",
          verdict: allow ? "exception" : "reject",
          why: allow
            ? "Allowed only as a board decision that names the new owner."
            : "A split without an ownership change contradicts ADR-014.",
          standard: decision,
        },
      ],
    },
    {
      type: "adr",
      id: "ADR-DRAFT",
      title: allow ? "Revisit ADR-014 for a new owning team" : "Do not split bill payment",
      status: "proposed",
      decision: allow
        ? "Propose a split only because a different team will own the service. The board still has to accept it."
        : "Do not split bill payment out of the modular monolith while the same squad owns both sides.",
      consequences: [
        "ADR-014 remains the standing decision until the board accepts a reversal.",
        "Spring Boot and the current datastore stay. A split is not a stack change.",
      ],
      evidenceIds: [decision],
    },
    gate(input.task, input.intent, true, false),
  ];
}

export function draft(input: DraftInput): GenNode[] {
  if (!input.covered || input.intent === "general") {
    if (!input.covered) {
      return abstain(
        input,
        "The corpus does not cover this.",
        "Nothing retrieved clears the bar for a decision. Commission a standard, or bring the question to the Architecture Board. The factory will not invent one.",
        "near-miss",
      );
    }
    if (input.proposal) {
      return abstain(
        input,
        "No specialist owns this change.",
        "The request does not match integration, stack, eventing, agents, or service boundaries. The passages below are context. They are not a ruling.",
        "insufficient",
      );
    }
  }

  if (!input.proposal) return reading(input);
  if (input.intent === "integration") return integration(input);
  if (input.intent === "stack") return stack(input);
  if (input.intent === "eventing") return eventing(input);
  if (input.intent === "agentic") return agentic(input);
  if (input.intent === "boundary") return boundary(input);
  return reading(input);
}
