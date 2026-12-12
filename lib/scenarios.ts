export const SCENARIOS: { id: string; label: string; task: string }[] = [
  {
    id: "cash-in",
    label: "New processor",
    task: "Add wallet cash-in through a new third-party processor. The squad wants to call the processor inside the ledger transaction and skip a separate reconciliation job to ship faster.",
  },
  {
    id: "node",
    label: "Stack exception",
    task: "The merchant portal squad wants to build the new portal API in Node.js instead of Spring Boot, and they asked the board to approve it as the default for channel services. It will read the merchant profile and will not post ledger entries.",
  },
  {
    id: "kafka",
    label: "Kafka or not",
    task: "Should we introduce Kafka for merchant notifications? At least three consumers need the payment-settled event, and operations wants replay when a consumer is down.",
  },
  {
    id: "agent",
    label: "Read-only pilot",
    task: "Design the agentic transformation pipeline for the bill-payment squad. Start with a read-only pilot. Do not let an agent merge code or move money.",
  },
  {
    id: "agent-write",
    label: "Agent that deploys",
    task: "Design an agent for the bill-payment squad that can deploy to production and move money when a test passes.",
  },
  {
    id: "split",
    label: "Split a service",
    task: "Split bill payment out of the modular monolith into its own microservice. The same squad still owns both sides.",
  },
  {
    id: "read",
    label: "What is approved",
    task: "What application stack is approved for a new payment service on OpenShift?",
  },
  {
    id: "unknown",
    label: "Outside the corpus",
    task: "Should we adopt a graph database for social features in the consumer super-app?",
  },
];
