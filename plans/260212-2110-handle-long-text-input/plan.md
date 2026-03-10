---
title: "Handle Long Text Input (>20k chars)"
description: "Raise text input limit and add chunking for very long texts"
status: pending
priority: P2
effort: 30m
branch: main
tags: [text-processing, gemini, ux]
created: 2026-02-12
---

# Handle Long Text Input

## Problem
`split-text-action.ts` enforces a hard 20,000 character limit. Users with long texts (book chapters, full subtitle files) are blocked.

## Constraints Analysis

| Component | Actual Limit | Current Limit | Gap |
|-----------|-------------|---------------|-----|
| Gemini 2.5 Flash (text split) | ~4M chars (1M tokens) | 20k chars | Massive headroom |
| Timestamp path (local) | Unlimited | 20k chars | Unnecessary limit |
| Gemini TTS (per slide) | ~128k chars (32k tokens) | N/A | Each slide is 1-3 sentences, never an issue |

## Approach

**Simple raise** — increase limit to 100,000 chars (~25k tokens, well within Gemini's 1M). No chunking needed at this scale.

**Why not chunk?** YAGNI. 100k chars is only 2.5% of Gemini's capacity. Quality degradation unlikely. Add chunking later if users report issues with very long texts.

## Phases

| # | Phase | Status | Effort |
|---|-------|--------|--------|
| 1 | [Raise limit & update UI](./phase-01-raise-limit-update-ui.md) | pending | 15m |

## Files to Modify
- `src/app/actions/split-text-action.ts` — raise MAX_TEXT_LENGTH
- `src/components/text-input.tsx` — show limit in UI
