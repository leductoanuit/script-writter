# Phase 2: Server Action + Gemini Client Update

## Context
- Parent plan: [plan.md](./plan.md)
- Depends on: [Phase 1](./phase-01-text-chunking-utility.md)
- Related: `src/lib/gemini-client.ts`, `src/app/actions/split-text-action.ts`

## Overview
- **Priority**: High
- **Status**: Complete
- **Description**: Integrate chunking into Gemini client and update server action to remove 20K limit

## Key Insights
- `parseTimestampSegments()` runs locally — no chunking needed for timestamped text
- Only Gemini API path needs chunking
- Slides from each chunk must be renumbered sequentially
- Processing chunks sequentially avoids Gemini rate limits

## Requirements
**Functional:**
- Add `splitLongTextToSlides(text)` in gemini-client that:
  - Checks timestamps first (existing behavior, no change)
  - If no timestamps: chunk text → process each → merge slides
- Update server action: remove `MAX_TEXT_LENGTH = 20000` hard limit
- Add reasonable upper limit (~500K chars) as sanity check
- Return total chunk count alongside slides for UI progress

**Non-functional:**
- Sequential chunk processing (avoid rate limiting)
- Preserve existing single-chunk behavior (no regression)

## Architecture
```
splitTextAction(text)
  → splitLongTextToSlides(text)
    → parseTimestampSegments(text) // try timestamps first
    → splitTextIntoChunks(text)    // from phase 1
    → for each chunk: splitTextToSlides(chunk) // existing Gemini call
    → merge & renumber slides
```

## Related Code Files
- **Modify**: `src/lib/gemini-client.ts` — add `splitLongTextToSlides()`
- **Modify**: `src/app/actions/split-text-action.ts` — remove 20K limit, call new function

## Implementation Steps

### gemini-client.ts
1. Import `splitTextIntoChunks` from `text-chunker.ts`
2. Add new exported function `splitLongTextToSlides(text: string): Promise<Slide[]>`
3. Inside:
   - Check timestamps first (existing `parseTimestampSegments`)
   - If timestamped, return directly
   - Chunk text via `splitTextIntoChunks(text)`
   - If single chunk, call existing `splitTextToSlides(text)` directly
   - If multiple chunks, process each sequentially via `splitTextToSlides(chunk)`
   - Merge all slide arrays, renumber `slideNumber` from 1..N
4. Keep existing `splitTextToSlides` unchanged (still used per-chunk)

### split-text-action.ts
1. Remove `MAX_TEXT_LENGTH = 20000` constant
2. Add `MAX_TEXT_LENGTH = 500000` as sanity limit
3. Change call from `splitTextToSlides(trimmed)` to `splitLongTextToSlides(trimmed)`
4. Import the new function

## Todo
- [ ] Add `splitLongTextToSlides()` to `gemini-client.ts`
- [ ] Update `split-text-action.ts` to use new function and raise limit
- [ ] Verify single-chunk path still works (no regression)

## Success Criteria
- Text <15K: behaves exactly as before (single Gemini call)
- Text >15K: splits into chunks, each processed, slides merged correctly
- Slide numbers are sequential 1..N across all chunks
- No duplicate or missing slide numbers
- Timestamps path still works unchanged

## Risk Assessment
- **Medium**: Gemini API calls per chunk could hit rate limits → mitigate with sequential processing
- Chunk boundary may split a topic mid-thought → acceptable tradeoff, Gemini handles partial context

## Security Considerations
- API key remains server-side (no change)
- Sanity limit prevents abuse (500K char max)

## Next Steps
- Phase 3 adds UI progress feedback
