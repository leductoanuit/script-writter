# Phase 3: UI Progress Feedback

## Context
- Parent plan: [plan.md](./plan.md)
- Depends on: [Phase 2](./phase-02-server-action-update.md)
- Related: `src/components/text-input.tsx`, `src/app/actions/split-text-action.ts`

## Overview
- **Priority**: Medium
- **Status**: Complete
- **Description**: Show users progress when processing multiple chunks

## Key Insights
- Next.js server actions don't support streaming natively — need workaround
- Simplest approach: show estimated chunk count before processing, then a loading state
- Alternative: poll-based progress (overkill for this use case)
- KISS: just show "Processing... (estimated X chunks)" based on text length

## Requirements
**Functional:**
- Before processing: show estimated chunk count if text >15K
- During processing: show "Splitting text... (X chunks)" in loading state
- After: show slides as before
- Character counter: keep existing, no max limit warning needed

**Non-functional:**
- No new API endpoints
- Minimal UI changes

## Architecture
Simple approach — calculate chunk estimate client-side:
```
chunks = Math.ceil(text.length / 15000)
if chunks > 1: show "Splitting text... (~{chunks} chunks)"
else: show "Splitting..." (existing)
```

## Related Code Files
- **Modify**: `src/components/text-input.tsx` — update loading text, remove max length reference

## Implementation Steps
1. In `text-input.tsx`:
   - Calculate `estimatedChunks = Math.ceil(text.length / 15000)`
   - Update button loading text:
     - If `estimatedChunks > 1`: `"Splitting... (~{estimatedChunks} chunks)"`
     - Else: `"Splitting..."` (existing)
   - Update character counter: keep as-is, just show count
   - Remove any "max characters" references if they exist

## Todo
- [ ] Update loading text in `text-input.tsx` to show chunk estimate
- [ ] Verify UI works for both short and long text

## Success Criteria
- Short text (<15K): UI unchanged, shows "Splitting..."
- Long text (>15K): shows estimated chunk count during loading
- Character counter still works

## Risk Assessment
- **Low**: Cosmetic UI change only
- Estimate may differ from actual chunks (off by 1) — acceptable

## Security Considerations
- None (client-side display only)

## Next Steps
- Implementation complete after this phase
- Consider adding progress streaming in future if users request real-time per-chunk updates
