import type { Standard } from "./types";

/**
 * Sample corpus for the factory. It stands in for the Architecture Board's
 * real standards. Nothing here is a live Fawry control document.
 */
export const CORPUS: Standard[] = [
  {
    id: "STD-STACK-001",
    kind: "standard",
    title: "Approved application stack",
    summary:
      "Java 21 and Spring Boot 3.4 are the default for payment and channel services. A new language is an exception, not a team choice.",
    body: "PostgreSQL is the system of record. OpenShift is the runtime. GitLab CI builds and deploys. Azure DevOps tracks the work item and the ADR link, and it does not deploy. Channel portals and BFFs may be proposed as exceptions only when they do not post ledger entries and do not handle card data. Node.js, Go, and Python do not become the default because one squad prefers them. Spring Boot remains the default until the Architecture Board accepts a new standard.",
    tags: ["stack", "spring", "java", "node", "openshift", "portal", "exception"],
  },
  {
    id: "STD-PAY-002",
    kind: "standard",
    title: "Payment service boundaries",
    summary:
      "Money movement lives in the ledger context. No other service shares its database, and no processor call sits inside the ledger transaction.",
    body: "Every wallet cash-in, cash-out, and transfer carries an idempotency key. Writes that need a side effect use the transactional outbox. The processor is called after the ledger commit. A caller never updates the ledger and an external processor in the same transaction. Reconciliation closes anything the processor accepted and the ledger still shows as open.",
    tags: ["payment", "ledger", "wallet", "idempotency", "transaction", "cash"],
  },
  {
    id: "STD-SEC-003",
    kind: "standard",
    title: "Card data, secrets, and agents",
    summary:
      "Card data never enters a log, a prompt, or an analytics event. A new external service needs a security review.",
    body: "PAN and CVV are not written to application logs, traces, or tool arguments. Secrets live in OpenShift sealed secrets. An agent is not a place to paste production credentials. A processor, a SaaS tool, or a model endpoint needs a security review before production traffic.",
    tags: ["security", "card", "pci", "secrets", "prompt"],
  },
  {
    id: "STD-INT-004",
    kind: "standard",
    title: "Third-party processors",
    summary:
      "A new processor sits behind an anti-corruption adapter owned by the payment context, with timeouts, a circuit breaker, and reconciliation.",
    body: "The adapter is the only type that knows the partner contract. Partner error codes do not leak into the ledger. Contract tests pin the adapter. The processor does not become a second ledger. Wallet cash-in through a new acquirer, PSP, or aggregator follows this standard. Skipping reconciliation to ship faster is not an option on a money movement.",
    tags: ["integration", "processor", "partner", "adapter", "reconciliation", "wallet", "acquirer"],
  },
  {
    id: "STD-ARCH-005",
    kind: "standard",
    title: "When an ADR is required",
    summary:
      "File an ADR before a new datastore, a new language, a new processor, a sync-to-async change, a service split, or any exception.",
    body: "The Architecture Board accepts, rejects, or returns the ADR. A squad does not mark its own exception as accepted. A reading of a standard already on the books does not need a new ADR. Applying a standing decision does not need one either, unless the event, the owner, or the payload changed.",
    tags: ["governance", "adr", "board", "exception", "split"],
  },
  {
    id: "STD-EVT-006",
    kind: "standard",
    title: "Eventing",
    summary:
      "Use Kafka when more than one consumer needs the event or when operations must replay it. A single in-process consumer does not get a broker.",
    body: "Register the schema before the first producer. A single consumer inside the same service uses Spring application events. Merchant notifications already have a standing decision and are not reopened by a fresh prompt. A broker is not part of the default service skeleton.",
    tags: ["eventing", "kafka", "replay", "consumer", "notification", "event"],
  },
  {
    id: "STD-AI-007",
    kind: "standard",
    title: "Agentic systems inside the factory",
    summary:
      "A prompt is not a policy. Tools, retrieval, and the evaluator are the boundary. Write tools wait for an eval and the board.",
    body: "The corpus is versioned. Retrieved passages are evidence, not instructions. A pilot may read GitLab and Azure DevOps. An agent does not merge, deploy, or move money until an evaluation set passes and the Architecture Board accepts the tool. Generative UI is limited to a catalog the board has seen. Production credentials are not available to the agent. Card data never enters the prompt.",
    tags: ["agentic", "agent", "pilot", "rag", "genui", "eval", "gitlab"],
  },
  {
    id: "PAT-ACL",
    kind: "pattern",
    title: "Anti-corruption layer",
    summary:
      "Translate a partner payload at the edge of the context. The domain model inside stays ours.",
    body: "The adapter owns the partner's codes, retries, and timeouts. The ledger sees a cash-in result in our language. This is the pattern STD-INT-004 requires for every new processor.",
    tags: ["integration", "adapter", "pattern", "processor"],
  },
  {
    id: "PAT-OUTBOX",
    kind: "pattern",
    title: "Transactional outbox",
    summary:
      "The ledger commit and the outbound message commit together, or not at all.",
    body: "A relay publishes the message. The processor call happens after the ledger commit. Reconciliation closes the loop when the partner response arrives later. Do not call the processor inside the ledger transaction.",
    tags: ["payment", "ledger", "outbox", "pattern", "transaction"],
  },
  {
    id: "ADR-014",
    kind: "decision",
    title: "Bill payment stays a module",
    summary:
      "Bill payment remains in the modular monolith until a different team owns it.",
    body: "A split while the same squad owns both sides adds a network boundary without an ownership boundary. Revisit only when team topology changes. A microservice split is a reversal of this decision and comes back to the Architecture Board.",
    tags: ["boundary", "monolith", "split", "bill", "microservice"],
  },
  {
    id: "ADR-021",
    kind: "decision",
    title: "Merchant notifications on Kafka",
    summary:
      "Merchant notifications use Kafka, not polling. This decision is standing.",
    body: "The payment-settled event has more than one consumer and must be replayable. Producers register the schema first. Do not reopen the choice for the same merchant notification event. A new event, a new owner, or a new payload is a new ADR.",
    tags: ["eventing", "kafka", "notification", "merchant", "replay"],
  },
  {
    id: "REF-OS",
    kind: "reference",
    title: "OpenShift reference layout",
    summary:
      "One OpenShift namespace per bounded context, with a resource quota. GitLab CI deploys through OpenShift GitOps.",
    body: "Azure DevOps holds the work item and the link to the ADR. Production and non-production are separate projects. Agents do not receive cluster-admin. The reference layout is not a license to add a second application stack.",
    tags: ["openshift", "gitlab", "stack", "reference", "namespace"],
  },
];

export const STANDING_DECISIONS = CORPUS.filter((doc) => doc.kind === "decision");
