import { crossSiteWriteBlocked } from "@/lib/request-guard";
import { runFactoryAsync, type Drafter } from "@/lib/run";

export async function POST(request: Request) {
  if (crossSiteWriteBlocked(request.headers)) {
    return Response.json({ error: "Cross-site request blocked." }, { status: 403 });
  }

  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > 20_000) {
    return Response.json({ error: "Request is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send the request as JSON." }, { status: 400 });
  }

  const record =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;

  const task = record?.task;
  if (typeof task !== "string" || task.trim().length < 8) {
    return Response.json({ error: "Describe the change in a sentence." }, { status: 400 });
  }
  if (task.length > 2000) {
    return Response.json({ error: "Keep the request under 2000 characters." }, { status: 400 });
  }

  const drafterRaw = record?.drafter;
  const drafter: Drafter =
    drafterRaw === "ollama" || drafterRaw === "deterministic"
      ? drafterRaw
      : "deterministic";

  try {
    const run = await runFactoryAsync(task, { drafter });
    return Response.json({ run });
  } catch (cause) {
    const message =
      cause instanceof Error ? cause.message : "The factory did not answer.";
    return Response.json({ error: message }, { status: 502 });
  }
}
