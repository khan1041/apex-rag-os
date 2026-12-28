# LeadPulse OS

Human-in-the-Loop Agentic AI Lead Management & Ops Console built with Next.js, TypeScript, Prisma, Neon PostgreSQL (`pgvector`), LangChain, and OpenRouter.

## Overview

LeadPulse OS ingests leads across markets (USA, Australia, Italy), deduplicates them, runs RAG-assisted triage and draft reply generation, holds outbound messages behind a human approval gate, and records model execution telemetry.

## Tech Stack

Next.js, TypeScript, Zod, Tailwind CSS, shadcn/ui, Lucide React, Node.js, LangChain, OpenRouter, Prisma, PostgreSQL (`pgvector`), `jose`

## Core Features

- **Lead Triage & Deduplication:** Blocks duplicate submissions via `dedupeKey` and scores leads by market, budget, and timeline.
- **RAG & Human-in-the-Loop Approval:** Retrieves reference context from `pgvector` and keeps draft replies in `pending_approval` until an operator approves.
- **RBAC & Sessions:** Role-based access (`ADMIN`, `AGENT`) using `jose` session management.
- **Execution Logs (`/logs`):** Tracks model used, latency, HTTP status, and whether `local_fallback` occurred.

## Project Structure

- `app/` — App Router pages (`/login`, `/inbox`, `/knowledge`, `/logs`) and API routes
- `components/` — UI components and Ops shell
- `lib/` — Auth (`auth.ts`), database (`db.ts`, `pg.ts`), RAG agent (`rag-agent.ts`), utilities
- `prisma/` — `schema.prisma`, `seed-users.ts`, and `vector-init.sql`
- `generated/prisma/` — Generated Prisma Client output (aligned with `prisma.config.mjs` and `tsconfig.json`)

## Local Setup

1. Install dependencies:
   ```powershell
   npm install
