---
name: factory-canvas
description: Render a Fawry Software Factory generative UI packet as a Cursor Canvas (interactive React beside chat). Use after /factory, software-factory, or whenever the user wants the decision packet as Cursor gen dynamic UI instead of only the Next.js Floor.
---

# Factory Canvas

Cursor's **gen dynamic UI** is Canvases: a live `.canvas.tsx` artifact beside chat. This skill maps the factory's closed catalog (`GenNode`) onto Canvas primitives. No local model. No `fetch`. Embed the packet data inline.

## When to use

- After `scripts/factory-run.ts` (or `runFactory`) returns a packet
- User asks for a Canvas, board view in Cursor, or "show it as gen UI in Cursor"
- Pair with the `software-factory` skill

## Workflow

1. Read the canvas authoring skill at `~/.cursor/skills-cursor/canvas/SKILL.md` and the SDK at `~/.cursor/skills-cursor/canvas/sdk/index.d.ts`.
2. Take the `canvas` object from `factory-run` output, or map `FactoryRun.nodes` with the rules below.
3. Call `WriteCanvas` with a full self-contained module. Import **only** from `cursor/canvas`.
4. Give the user the canvas URL from the tool result.

## Map GenNode → Canvas

| GenNode | Canvas building blocks |
| --- | --- |
| `callout` | `Callout` with tone: proceed→`success`, exception→`warning`, refuse→`danger`, abstain→`neutral`. Title as heading; body as text. |
| `spec` | Open `Stack` with `H2` title, body text for context, `Table` or bullet list for acceptance, stop rule as muted text. |
| `evidence` | `Table` of id / title / score / excerpt. Caption the mode (cite, near-miss, insufficient). |
| `stackFit` | `Table` of choice / verdict / why / standard. Tone rows: fit success, exception warning, reject danger. |
| `risks` | `Table` of risk / severity / control. |
| `adr` | `Card` with id + title, status `Pill` (proposed / abstained), decision text, consequences list, evidence ids. |
| `steps` | `TodoList` or numbered `Stack` — status all pending; these are plans, not live tasks unless the user asks. |
| `gate` | `Callout` — required→`warning`, not required→`neutral`. |
| `findings` | `Callout` for rollup verdict + `Table` of rule / level / message. |

## Layout

- Title the canvas with the callout title or "Factory packet".
- Top row: verdict `Pill` + intent label + skill name + whether revised.
- Then callout, then gate, then evidence, then the rest in packet order.
- Flat, minimal. Theme colors from `useHostTheme()` only. No gradients, emojis, or decorative shadows.
- Never invent nodes. If a section has no data, omit it.

## Example shape (illustrative)

```tsx
import { Callout, H1, Pill, Row, Stack, Table, Text, useHostTheme } from "cursor/canvas";

export default function FactoryPacketCanvas() {
  const theme = useHostTheme();
  return (
    <Stack gap={16}>
      <Row gap={8} align="center">
        <H1>Keep the ledger transaction closed</H1>
        <Pill tone="success">pass</Pill>
      </Row>
      <Callout tone="danger" title="Do not call the processor inside the ledger transaction">
        …
      </Callout>
      {/* embed the rest of the packet inline */}
    </Stack>
  );
}
```

Prefer the real packet from `scripts/factory-run.ts` over inventing sample copy.

## Anti-patterns

- Dumping the pyramid prompt as the only UI (put the prompt in a collapsible section if needed)
- Rendering raw HTML or inventing components outside the catalog
- Marking an ADR as accepted in the canvas
- Calling `fetch` or reading files from the canvas module
