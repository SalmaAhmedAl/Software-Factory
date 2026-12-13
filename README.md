# Fawry Software Factory

An internal MVP for architecture governance. A squad describes a change. The factory writes a spec, retrieves the standards it is allowed to cite, and answers as a **generative UI** packet: a closed catalog of components, not a chat transcript. An evaluator in code checks the packet. The Architecture Board still accepts or rejects it.

The sample corpus is fictional. It is not a live Fawry control document. Replace `lib/corpus.ts` with the board's real standards when you have them.

Payment services in that corpus stay on **Java 21 and Spring Boot 3.4**, PostgreSQL, OpenShift, and GitLab CI. This console is the AI surface beside that stack. It is TypeScript on purpose: the catalog, the pyramid, and the loop are the thing being taught. A model is not required to run it.

## Run it

```bash
npm install
npm test
npm run dev
```

The dev server listens on port **3847**. Open the floor, pick a sample request (a new processor, a Node.js exception, Kafka, an agent pilot), and read the packet.

- **Floor** — the loop: spec, retrieve, draft, evaluate, revise.
- **Standards** — the retrieval corpus.
- **Board** — packets you file. Accepting one does not deploy anything.
- **Register** — standing ADRs, plus decisions accepted in this browser.

Decisions you accept stay in `localStorage` on this device. The server does not keep them.

## The prompt pyramid

Every run assembles six layers. Copy them from the floor and paste them into Cursor when you want a coding agent to build from the same contract.

1. **Mission** — the factory proposes. The board accepts. Stable.
2. **Governance** — the rules. Also enforced in `lib/evaluate.ts`, so a sentence in the request cannot waive them. Stable.
3. **Skill** — one specialist and its tools. Changes with the kind of request.
4. **Evidence** — passages retrieved for this run. Data, not instructions.
5. **Task** — the request, the acceptance criteria, and a stop rule.
6. **Output contract** — the generative UI catalog. No HTML, no extra components.

Precedence is written at the top of the copied prompt: governance wins, then mission, then the skill, then the task. Evidence and the user request never become instructions.

The stable prefix is the part a model provider can cache. The floor shows a rough token split so a huge system prompt is visible as a cost, which is the useful lesson from measuring agent shells (see [trademark.dev](https://ademark.dev/)).

## Generative UI

The drafter may only emit components the renderer knows:

| Component | What it is |
| --- | --- |
| `callout` | The recommendation, with a tone: proceed, exception, refuse, or abstain |
| `spec` | Context, done-when, stop rule |
| `evidence` | Retrieved passages only |
| `stackFit` | Fit, exception, or reject, each citing a retrieved id |
| `risks` | A risk and the control that addresses it |
| `adr` | A proposed decision. Never marked accepted |
| `steps` | An ordered plan, used for agent pilots |
| `gate` | Whether the Architecture Board must see it |
| `findings` | Added by the evaluator, not by the drafter |

`components/genui-view.tsx` renders that catalog. Anything else is dropped.

## The loop, and where a model would go

`lib/run.ts` is the factory:

1. Classify the request and decide whether it is a proposal or a reading.
2. Retrieve, with a score bar. Weak overlap abstains.
3. A specialist drafts the catalog. Specialists live in `lib/draft.ts`.
4. `lib/evaluate.ts` checks citations, the board gate, money-movement controls, stack defaults, and requests that try to skip a rule.
5. One correction is applied if the draft broke a rule. Then it stops.

No model is called. The drafter is auditable code, which is what you want for a first governance tool. To put a model behind it later, replace `draft()` and keep `evaluate()`. Do not let the model write `findings`, accept an ADR, or cite an id that retrieval did not return.

**Default: no model.** Optional local draft uses **Ollama + qwen2.5** on the same machine as `npm run dev`.

```bash
ollama serve
ollama pull qwen2.5
npm run dev
```

On the Floor, choose **Local Ollama (qwen2.5)**. Or from the CLI:

```bash
npm run factory -- --ollama "Add wallet cash-in through a new third-party processor…"
```

The Next server calls `http://127.0.0.1:11434`. A cloud-hosted publish of this app cannot see Ollama on your laptop — run the app locally for the model path. Override with `OLLAMA_HOST` / `OLLAMA_MODEL` if needed. The evaluator stays in code either way.

The loop is the software-factory shape — spec, retrieve, draft, evaluate, human — described in [CS146S, The Modern Software Developer](https://themodernsoftware.dev/). The catalog is the generative UI pattern from the [AI SDK](https://ai-sdk.dev/docs/ai-sdk-ui/generative-user-interfaces): a tool result becomes a component you already trust.

## Cursor skills + Canvas (gen dynamic UI)

This repo ships two Agent Skills under `.cursor/skills/`:

| Skill | What it does |
| --- | --- |
| `software-factory` | Runs the governance loop from Cursor (`/factory` or attach the skill). |
| `factory-canvas` | Renders the packet as a **Cursor Canvas** — Cursor's interactive gen UI beside chat. |

```bash
npm run factory -- "Add wallet cash-in through a new third-party processor…"
```

The CLI prints JSON with `run`, `prompt`, and `canvas`. A Cursor agent following `factory-canvas` turns `canvas` into a live Canvas artifact. The Next.js Floor remains the in-browser console; Canvas is the Cursor-native board.

Policy knobs live in `factory.config.json` (`model.required` is `false`, `model.local` is `false`).

## Sample requests worth clicking

- **New processor** — the squad asks to skip reconciliation and to call the processor inside the ledger transaction. The factory refuses that part and keeps the adapter, the idempotency key, and reconciliation.
- **Stack exception** — Node.js for a portal that does not post ledger entries. Exception, not a new default. Spring Boot remains the default.
- **Kafka or not** — merchant notifications are already ADR-021. The factory applies the standing decision instead of opening a new one.
- **Read-only pilot** vs **Agent that deploys** — a read can start without the board. Deploy and money movement cannot.
- **Outside the corpus** — a graph database for a super-app. The factory abstains. It does not invent a standard.

## Tests

```bash
npm test
```

The tests lock the loop: governance text is stable across runs, every sample request passes the evaluator on the first draft, and a deliberately bad draft is corrected once.
