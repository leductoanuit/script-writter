---
title: "PPTX Export for Canva workflow"
description: "Export slides as PPTX file for visual editing in Canva, then export as YouTube video"
status: complete
priority: P2
effort: 1h
branch: main
tags: [pptx, export, canva]
created: 2026-02-12
---

# PPTX Export

## Problem
Users want to edit slides visually in Canva before exporting as YouTube video. App currently only outputs ZIP with JSON + WAV.

## Solution
Add client-side PPTX export using `pptxgenjs`. Each slide = centered text on white background. User uploads to Canva for design polish.

## Phases

| # | Phase | Status | Effort | File |
|---|-------|--------|--------|------|
| 1 | Install pptxgenjs + create export utility | Complete | 30m | [phase-01](./phase-01-pptx-export-utility.md) |
| 2 | Add export button to UI | Complete | 30m | [phase-02](./phase-02-export-button-ui.md) |

## Architecture

```
Slide[] (client state)
    │
    └─ pptxgenjs (client-side)
        ├─ For each slide: white bg, centered text, notes with timing
        └─ Download .pptx → Upload to Canva → Edit → Export MP4
```

## Files
- `src/lib/pptx-exporter.ts` — NEW: PPTX generation utility
- `src/components/slide-list.tsx` — ADD: export button
