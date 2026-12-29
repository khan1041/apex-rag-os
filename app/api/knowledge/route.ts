

import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";
import { z } from "zod";

const globalForPg = globalThis as unknown as { pgPool?: Pool };

const pool =
  globalForPg.pgPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
  });

if (process.env.NODE_ENV !== "production") {
  globalForPg.pgPool = pool;
}

const marketSchema = z.preprocess((val) => {
  if (typeof val !== "string") return val;
  const normalized = val.trim().toLowerCase();
  if (normalized === "usa") return "USA";
  if (normalized === "australia") return "Australia";
  if (normalized === "italy") return "Italy";
  return val;
}, z.enum(["USA", "Australia", "Italy"]));

const ingestSchema = z.object({
  market: marketSchema.default("USA"),
  title: z.string().trim().min(2).max(200),
  content: z.string().trim().min(5).max(20000),
});

let tableReady = false;

async function ensureKnowledgeTable() {
  if (tableReady) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS knowledge_chunks (
      id TEXT PRIMARY KEY,
      market TEXT NOT NULL DEFAULT 'USA',
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  tableReady = true;
}

export async function GET() {
  try {
    await ensureKnowledgeTable();
    const { rows } = await pool.query(
      `SELECT id, market, title, content, created_at
       FROM knowledge_chunks
       ORDER BY created_at DESC
       LIMIT 100`
    );
    return NextResponse.json({ ok: true, chunks: rows });
  } catch (err) {
    console.error("GET /api/knowledge error:", err);
    return NextResponse.json(
      { error: "Failed to load knowledge chunks" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    await ensureKnowledgeTable();

    const rawBody = await req.json();
    const normalizedInput = {
      market: rawBody?.market,
      title: rawBody?.title ?? rawBody?.documentTitle,
      content: rawBody?.content ?? rawBody?.chunk ?? rawBody?.policyChunk,
    };

    const parsed = ingestSchema.safeParse(normalizedInput);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const id = `kc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const { market, title, content } = parsed.data;

    const { rows } = await pool.query(
      `INSERT INTO knowledge_chunks (id, market, title, content)
       VALUES ($1, $2, $3, $4)
       RETURNING id, market, title, content, created_at`,
      [id, market, title, content]
    );

    return NextResponse.json({ ok: true, chunk: rows[0] }, { status: 201 });
  } catch (err) {
    console.error("POST /api/knowledge error:", err);
    return NextResponse.json(
      { error: "Failed to ingest knowledge chunk" },
      { status: 500 }
    );
  }
}

































