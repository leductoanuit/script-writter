---
title: "Auto-chunk long text for Gemini slide splitting"
description: "Split text >20K chars into chunks at sentence boundaries, process each via Gemini, merge slides"
status: completed
priority: P2
effort: 2h
branch: main
tags: [text-processing, chunking, gemini-api]
created: 2026-02-12
---

# Auto-Chunk Long Text Input

## Problem
`split-text-action.ts` rejects text >20,000 characters. Users with long articles/transcripts cannot use the app.

## Solution
Split long text into ~15K char chunks at paragraph/sentence boundaries, process each chunk via Gemini API, merge resulting slides with sequential numbering.

## Phases

| # | Phase | Status | Effort | File |
|---|-------|--------|--------|------|
| 1 | Text chunking utility | Complete | 30m | [phase-01](./phase-01-text-chunking-utility.md) |
| 2 | Server action + Gemini client update | Complete | 45m | [phase-02](./phase-02-server-action-update.md) |
| 3 | UI progress feedback | Complete | 30m | [phase-03](./phase-03-ui-progress-feedback.md) |

## Architecture

```
User input (any length)
    │
    ├─ Has (MM:SS) timestamps? → parseTimestampSegments() [no limit, local]
    │
    └─ No timestamps
        │
        ├─ ≤15K chars → single Gemini call (existing flow)
        │
        └─ >15K chars → chunk at paragraph/sentence boundaries
              │
              ├─ Chunk 1 → splitTextToSlides() → Slide[]
              ├─ Chunk 2 → splitTextToSlides() → Slide[]
              └─ Chunk N → splitTextToSlides() → Slide[]
                    │
                    └─ Merge & renumber → final Slide[]
```

## Key Decisions
- **Chunk size**: ~15K chars (safe margin under Gemini context limits)
- **Boundary detection**: Split at double newline (paragraph) first, fallback to sentence-ending punctuation
- **Sequential processing**: Process chunks one at a time to avoid rate limiting (reuse existing p-queue pattern if needed)
- **No new dependencies**: Pure string manipulation for chunking
- **Progress via streaming**: Return chunk progress from server action to UI

## Files Modified
- `src/lib/text-chunker.ts` — NEW: chunking utility
- `src/lib/gemini-client.ts` — Add `splitLongTextToSlides()` wrapper
- `src/app/actions/split-text-action.ts` — Remove 20K limit, use chunked processing
- `src/components/text-input.tsx` — Show chunk progress
