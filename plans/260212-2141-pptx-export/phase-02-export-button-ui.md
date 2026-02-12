# Phase 2: Export Button UI

## Context
- Parent: [plan.md](./plan.md)
- Depends on: [Phase 1](./phase-01-pptx-export-utility.md)

## Overview
- **Priority**: High
- **Status**: Complete
- **Description**: Add PPTX export button to slide list view

## Requirements
- Button placed near audio generator (after slides, before "Start Over")
- Loading state while generating PPTX
- Error handling if export fails

## Related Code Files
- **Modify**: `src/app/page.tsx` — add export button or component
- **Read**: `src/components/audio-generator.tsx` — reference for button pattern

## Implementation Steps
1. In `src/app/page.tsx`, add "Export PPTX" button between AudioGenerator and "Start Over"
2. Import `exportSlidesToPptx` from pptx-exporter
3. Add loading/error state for export
4. Style: outline button (secondary action), matching existing button styles

## Todo
- [ ] Add export button to page.tsx
- [ ] Wire up to exportSlidesToPptx function

## Success Criteria
- Button visible when slides exist
- Downloads .pptx on click
- Shows loading state during generation
- Error displayed if fails
