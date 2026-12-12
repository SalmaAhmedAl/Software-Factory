export const CATALOG: { type: string; use: string }[] = [
  {
    type: "callout",
    use: "The recommendation in one sentence, with a tone: proceed, exception, refuse, or abstain.",
  },
  {
    type: "spec",
    use: "The work definition: context, what done means, and when to stop.",
  },
  {
    type: "evidence",
    use: "Passages retrieved for this run. Never invent an id.",
  },
  {
    type: "stackFit",
    use: "Fit, exception, or reject for each real choice. Cite a retrieved standard on every row.",
  },
  {
    type: "risks",
    use: "A risk and the control that addresses it.",
  },
  {
    type: "adr",
    use: "A proposed decision. Status is proposed or abstained. This factory never marks accepted.",
  },
  {
    type: "steps",
    use: "An ordered plan. Use it for pilots and delivery, not as a second copy of the callout.",
  },
  {
    type: "gate",
    use: "Whether the Architecture Board must see this before anyone builds it.",
  },
  {
    type: "findings",
    use: "The evaluator's verdict. Code adds this after the draft. A model must not write it.",
  },
];
