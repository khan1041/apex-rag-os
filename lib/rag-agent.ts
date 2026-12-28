
import { z } from "zod";
import { ChatOpenRouter } from "@langchain/openrouter";
import { pgPool } from "@/lib/pg";

export const RagOutputSchema = z.object({
  tier: z.enum(["hot", "warm", "cold"]),
  score: z.number().min(0).max(100),
  summary: z.string().min(1).max(320),
  draftReply: z.string().min(1).max(600),
  nextAction: z.string().min(1).max(160),
  usedTitles: z.array(z.string()).max(5),
});

export type LeadAgentInput = {
  name: string;
  market: "USA" | "Australia" | "Italy";
  locale: "en" | "it";
  budget: number;
  timeline: string;
  message: string;
};

function fallbackDraftTriage(input: LeadAgentInput) {
  const isHot = input.budget >= 250000 || input.timeline.toLowerCase().includes("now");
  const tier: "hot" | "warm" | "cold" = isHot ? "hot" : input.budget > 0 ? "warm" : "cold";
  const draftReply =
    input.locale === "it"
      ? `Ciao ${input.name}, grazie per averci contattato per il mercato ${input.market}. Un nostro consulente verificherà i dettagli e le confermerà la disponibilità.`
      : `Hi ${input.name}, thanks for reaching out regarding ${input.market}. Our team is reviewing your timeline and will confirm next steps shortly.`;

  return {
    tier,
    score: isHot ? 86 : 62,
    summary: `${input.market} inbound lead (${input.timeline || "unspecified timeline"}) in fallback mode.`,
    draftReply,
    nextAction: "Review context in /knowledge and approve reply",
    usedTitles: ["Fallback Policy Guardrail"],
  };
}

export async function embedText(text: string): Promise<number[]> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("Missing OPENROUTER_API_KEY");

  const res = await fetch("https://openrouter.ai/api/v1/embeddings", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.EMBEDDING_MODEL || "openai/text-embedding-3-small",
      input: text.slice(0, 4000),
    }),
  });

  if (!res.ok) throw new Error(`Embedding failed (${res.status})`);
  const json = (await res.json()) as { data?: Array<{ embedding?: number[] }> };
  const vec = json.data?.[0]?.embedding;
  if (!vec || vec.length !== 1536) throw new Error("Expected 1536-dim embedding");
  return vec;
}

export async function runRagAgent(input: LeadAgentInput) {
  const t0 = Date.now();
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    return {
      data: fallbackDraftTriage(input),
      citations: [] as Array<{ title: string; distance: number }>,
      meta: {
        modelUsed: "local_fallback",
        fallbackUsed: true,
        latencyMs: Date.now() - t0,
        httpStatus: 200,
        lastError: "OPENROUTER_API_KEY not configured yet",
      },
    };
  }

  let citations: Array<{ title: string; distance: number }> = [];
  let contextBlock = "No retrieved docs.";

  if (process.env.DATABASE_URL) {
    try {
      const vec = await embedText(`${input.timeline} ${input.budget} ${input.message}`);
      const literal = `[${vec.join(",")}]`;
      const { rows } = await pgPool.query<{ title: string; content: string; distance: number }>(
        `SELECT title, content, (embedding <=> $1::vector) AS distance
         FROM knowledge_chunks
         WHERE market = $2
         ORDER BY embedding <=> $1::vector
         LIMIT 3`,
        [literal, input.market]
      );
      citations = rows.map((r) => ({ title: r.title, distance: Number(r.distance.toFixed(3)) }));
      if (rows.length > 0) {
        contextBlock = rows.map((r, i) => `[Doc ${i + 1}: ${r.title}]\n${r.content}`).join("\n\n");
      }
    } catch {
      // Keep going if KB query fails
    }
  }

  const prompt = [
    "Grounded RAG triage agent. Draft reply in Italian if locale=it, else English.",
    "Never invent pricing/availability outside Context.",
    `Context:\n${contextBlock}`,
    `Lead:\n${JSON.stringify(input)}`,
  ].join("\n\n");

  const primary = process.env.PRIMARY_MODEL || "openai/gpt-4o-mini";
  const fallback = process.env.FALLBACK_MODEL || "google/gemini-2.0-flash-001";

  const invoke = (model: string) =>
    new ChatOpenRouter({
      apiKey,
      model,
      temperature: 0.2,
      maxRetries: 1,
      timeout: 15000,
    })
      .withStructuredOutput(RagOutputSchema)
      .invoke(prompt);

  try {
    const data = await invoke(primary);
    return {
      data,
      citations,
      meta: { modelUsed: primary, fallbackUsed: false, latencyMs: Date.now() - t0, httpStatus: 200, lastError: "" },
    };
  } catch (err) {
    const data = await invoke(fallback);
    return {
      data,
      citations,
      meta: {
        modelUsed: fallback,
        fallbackUsed: true,
        latencyMs: Date.now() - t0,
        httpStatus: 200,
        lastError: err instanceof Error ? err.message.slice(0, 200) : "primary_failed",
      },
    };
  }
}


