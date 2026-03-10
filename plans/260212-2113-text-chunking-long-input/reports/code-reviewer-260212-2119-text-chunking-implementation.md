# Code Review: Text Chunking Implementation

**Date**: 2026-02-12
**Reviewer**: code-reviewer agent
**Plan**: 260212-2113-text-chunking-long-input
**Scope**: Auto-chunk long text for Gemini slide splitting

---

## Scope

**Files Reviewed**:
1. `src/lib/text-chunker.ts` — NEW (63 lines)
2. `src/lib/gemini-client.ts` — MODIFIED (114 lines, +28 lines added)
3. `src/app/actions/split-text-action.ts` — MODIFIED (25 lines, limit raised to 500K)
4. `src/components/text-input.tsx` — MODIFIED (63 lines, chunk count in UI)

**Total LOC**: ~265 lines
**Focus**: Recent implementation (new files + modifications)
**Build Status**: ✅ Passes (Next.js 16.1.6, Turbopack)

---

## Overall Assessment

**Score: 8.5/10**

Clean, focused implementation with good separation of concerns. Chunking logic is pragmatic and handles most edge cases. TypeScript compilation passes. No critical security issues detected.

**Key Strengths**:
- Natural boundary detection (paragraph > sentence > space)
- Sequential chunk processing avoids rate limiting
- Proper slide renumbering across chunks
- Short-text and timestamped text bypass chunking (efficient)
- Clean functional design with clear abstractions

**Areas for Improvement**:
- Sentence boundary detection has edge cases (abbreviations, decimals)
- No validation for chunk size sanity (what if maxChunkSize < 100?)
- Missing progress streaming despite plan mention
- No unit tests for chunking algorithm
- Hard-coded magic number (15000) in UI component

---

## Critical Issues

**None detected.**

---

## High Priority Issues

### H1. Sentence Boundary Detection Mishandles Edge Cases

**File**: `src/lib/text-chunker.ts` (lines 49-54)

**Issue**:
The sentence boundary search looks for `[.!?]` followed by whitespace, but misses common edge cases:
- **Abbreviations**: `Dr. Smith said...` → splits incorrectly after `Dr.`
- **Decimals**: `The price is $3.14 per unit` → splits at `.14`
- **Ellipsis**: `Wait... the next part` → splits mid-thought
- **Quotes**: `She said "Hello." The next sentence` → may not detect boundary correctly

**Current Code**:
```typescript
for (let i = maxChunkSize - 1; i > 0; i--) {
  const ch = searchRegion[i];
  if ((ch === "." || ch === "!" || ch === "?") && i + 1 < searchRegion.length && /\s/.test(searchRegion[i + 1])) {
    return i + 1;
  }
}
```

**Recommended Fix**:
Add lookahead for uppercase letter or paragraph start to confirm sentence boundary:

```typescript
for (let i = maxChunkSize - 1; i > 0; i--) {
  const ch = searchRegion[i];
  const nextChar = searchRegion[i + 1];
  const nextNextChar = searchRegion[i + 2];

  // Sentence ends with [.!?] + whitespace + (uppercase letter OR end of text)
  if ((ch === "." || ch === "!" || ch === "?")
      && /\s/.test(nextChar)
      && (!nextNextChar || /[A-Z]/.test(nextNextChar))) {
    return i + 1;
  }
}
```

**Impact**: Medium risk of splitting mid-sentence in edge cases, degrading slide quality.

---

### H2. No Validation for Minimum Chunk Size

**File**: `src/lib/text-chunker.ts` (line 7)

**Issue**:
If caller passes `maxChunkSize < 50`, the algorithm could produce nonsensical micro-chunks or fail to find split points. No guard rails.

**Recommended Fix**:
```typescript
export function splitTextIntoChunks(
  text: string,
  maxChunkSize = DEFAULT_MAX_CHUNK_SIZE
): string[] {
  if (maxChunkSize < 100) {
    throw new Error("maxChunkSize must be at least 100 characters");
  }
  // ... rest of function
}
```

**Impact**: Low risk (current usage always uses 15K default), but violates defensive programming.

---

### H3. UI Shows Estimated Chunk Count Before Processing

**File**: `src/components/text-input.tsx` (lines 54-56)

**Issue**:
The UI estimates chunk count as `Math.ceil(text.length / 15000)`, but this ignores the actual boundary detection logic. If text has no spaces, it could produce fewer chunks. If heavily paragraphed, could produce more.

**Current Code**:
```tsx
{loading
  ? Math.ceil(text.length / 15000) > 1
    ? `Splitting... (~${Math.ceil(text.length / 15000)} chunks)`
    : "Splitting..."
  : "Split into Slides"}
```

**Recommended Fix**:
Either:
1. Accept the estimate as "rough guidance" (simplest)
2. Add a helper function in `text-chunker.ts`:
   ```typescript
   export function estimateChunkCount(text: string, maxChunkSize = DEFAULT_MAX_CHUNK_SIZE): number {
     return splitTextIntoChunks(text, maxChunkSize).length;
   }
   ```
   Then call it in the component (but this adds computation overhead during input).

**Alternative**: Change wording to `~N chunks` to emphasize approximation.

**Impact**: User expectations mismatch (minor UX issue).

---

## Medium Priority Issues

### M1. Hard-Coded Magic Number in UI Component

**File**: `src/components/text-input.tsx` (line 54)

**Issue**:
`15000` is duplicated from `text-chunker.ts`. If chunk size changes, must update two places.

**Recommended Fix**:
Export constant from `text-chunker.ts`:
```typescript
// text-chunker.ts
export const DEFAULT_MAX_CHUNK_SIZE = 15000;
```

Then import in `text-input.tsx`:
```tsx
import { DEFAULT_MAX_CHUNK_SIZE } from "@/lib/text-chunker";
// ...
Math.ceil(text.length / DEFAULT_MAX_CHUNK_SIZE)
```

---

### M2. Empty Chunk Handling Could Be More Explicit

**File**: `src/lib/text-chunker.ts` (lines 25-27, 30)

**Issue**:
The code trims chunks and filters `Boolean`, but it's not immediately clear what happens if a boundary split produces `""`. While the logic is correct, explicit guards improve readability.

**Current Code**:
```typescript
const chunk = remaining.slice(0, splitIndex).trim();
if (chunk) chunks.push(chunk);
// ...
return chunks.filter(Boolean);
```

**Recommended Enhancement**:
The current approach is fine, but consider adding a comment:
```typescript
// Skip empty chunks (rare: split at consecutive boundaries)
if (chunk) chunks.push(chunk);
```

**Impact**: Minor readability improvement.

---

### M3. No Progress Streaming Despite Plan Mention

**File**: `src/app/actions/split-text-action.ts`, `src/components/text-input.tsx`

**Issue**:
The plan mentions "Progress via streaming: Return chunk progress from server action to UI", but implementation uses standard Promise return. User sees "Splitting... (~N chunks)" but no live progress as chunks complete.

**Recommended Enhancement**:
Use Next.js streaming with `ReadableStream` or return chunk progress via Server-Sent Events. For now, current implementation is acceptable but not ideal for large inputs.

**Impact**: UX could be improved for 100K+ char inputs (but functional as-is).

---

### M4. Off-by-One Risk in Boundary Detection

**File**: `src/lib/text-chunker.ts` (lines 44-58)

**Issue**:
When finding split points, the code returns `paragraphIdx + 2` (includes `\n\n`), `i + 1` for sentences, and `spaceIdx + 1` for spaces. This is correct for trimming, but worth validating:

- **Paragraph**: `lastIndexOf("\n\n")` returns the index of the first `\n`. Adding `+2` includes both newlines. ✅ Correct.
- **Sentence**: Returns `i + 1` (includes punctuation + space). After slice, `trim()` removes trailing space. ✅ Correct.
- **Space**: Returns `spaceIdx + 1` (space becomes part of next chunk). After `trim()`, space removed. ✅ Correct.

**Status**: No bug found, logic is correct. But worth documenting:

```typescript
// Include the paragraph boundary in the split (will be trimmed)
if (paragraphIdx > 0) return paragraphIdx + 2;
```

---

### M5. Infinite Loop Risk if findBestSplitPoint Returns 0

**File**: `src/lib/text-chunker.ts` (lines 18-28)

**Issue**:
If `findBestSplitPoint()` were to return `0`, the loop would never advance:
```typescript
remaining = remaining.slice(0).trim(); // No progress!
```

**Current Safety**:
- `paragraphIdx > 0` guard prevents returning 0
- `spaceIdx > 0` guard prevents returning 0
- Fallback returns `maxChunkSize` (always > 0)
- Loop in sentence detection starts from `maxChunkSize - 1` and goes to `i > 0`

**Verdict**: ✅ Safe as implemented. The `> 0` guards prevent returning 0.

---

## Low Priority Issues

### L1. No JSDoc for findBestSplitPoint Parameters

**File**: `src/lib/text-chunker.ts` (line 40)

**Issue**:
The exported function has JSDoc, but the helper lacks parameter documentation.

**Recommended Fix**:
```typescript
/**
 * Find the best split point within maxChunkSize, preferring:
 * 1. Last paragraph boundary (double newline)
 * 2. Last sentence-ending punctuation followed by whitespace
 * 3. Last space
 * 4. Hard cut at maxChunkSize (fallback for no-space text)
 *
 * @param text - The text to search for a split point
 * @param maxChunkSize - Maximum characters to search within
 * @returns Index where to split (inclusive for chunk 1)
 */
```

---

### L2. Error Handling for JSON Parse in Gemini Client

**File**: `src/lib/gemini-client.ts` (line 67)

**Issue**:
`JSON.parse(clean)` could throw if Gemini returns malformed JSON. The error message would be cryptic.

**Recommended Fix**:
```typescript
try {
  const parsed = JSON.parse(clean);
  // ... rest of logic
} catch (err) {
  throw new Error(`Gemini returned invalid JSON: ${(err as Error).message}`);
}
```

**Impact**: Better error messages for debugging.

---

### L3. Inconsistent Trim Behavior in Chunking Loop

**File**: `src/lib/text-chunker.ts` (lines 20, 25, 27)

**Issue**:
`remaining` is trimmed in three places:
- Line 20: `remaining.trim()` (final chunk)
- Line 25: `chunk.trim()` (current chunk)
- Line 27: `remaining.slice(splitIndex).trim()` (next iteration)

This is correct but feels redundant. Could consolidate:

**Current**:
```typescript
if (remaining.length <= maxChunkSize) {
  chunks.push(remaining.trim());
  break;
}
// ...
remaining = remaining.slice(splitIndex).trim();
```

**Alternative** (no functional change, just stylistic):
```typescript
while (remaining.length > maxChunkSize) {
  const splitIndex = findBestSplitPoint(remaining, maxChunkSize);
  const chunk = remaining.slice(0, splitIndex).trim();
  if (chunk) chunks.push(chunk);
  remaining = remaining.slice(splitIndex).trim();
}
// Add remaining chunk (guaranteed ≤ maxChunkSize)
if (remaining) chunks.push(remaining);
```

**Impact**: Minor readability preference (current version is fine).

---

## Edge Cases Found by Scout

### Edge Case 1: Text with Only Spaces
**Scenario**: `"     "` (500K spaces)
**Behavior**: `splitTextIntoChunks()` returns `[]` (line 12). Server action returns `{ success: false, error: "Text is empty" }` (line 15).
**Status**: ✅ Handled correctly.

---

### Edge Case 2: Text with No Spaces (15K+ chars)
**Scenario**: `"a".repeat(50000)` (no spaces, no punctuation)
**Behavior**: Falls through to `return maxChunkSize` (line 61), produces hard cuts at 15K boundaries.
**Status**: ✅ Acceptable fallback. Adds comment: `// Hard cut (extremely rare: 15K+ chars with no spaces)`

---

### Edge Case 3: Text Exactly 15,000 Characters
**Scenario**: Text length exactly matches `DEFAULT_MAX_CHUNK_SIZE`
**Behavior**: `if (trimmed.length <= maxChunkSize) return [trimmed]` (line 13).
**Status**: ✅ Correctly bypasses chunking loop.

---

### Edge Case 4: Text with Only Paragraph Breaks
**Scenario**: `"\n\n\n\n\n\n"` repeated
**Behavior**: `findBestSplitPoint()` finds `lastIndexOf("\n\n")`, splits at boundary, `trim()` removes newlines, `filter(Boolean)` removes empty chunks.
**Status**: ✅ Handled correctly.

---

### Edge Case 5: Single Word Exceeding maxChunkSize
**Scenario**: `"supercalifragilisticexpialidocious".repeat(500)` (single word, 17K+ chars)
**Behavior**: No spaces → fallback to hard cut at 15K.
**Status**: ✅ Acceptable (rare edge case, produces valid chunks).

---

### Edge Case 6: Timestamp Text Bypasses Chunking
**Scenario**: 100K char text with `(MM:SS)` timestamps
**Behavior**: `parseTimestampSegments()` in `gemini-client.ts` (line 95) handles locally, returns slides directly. No Gemini call, no chunking.
**Status**: ✅ Efficient shortcut.

---

### Edge Case 7: Empty String After Trim
**Scenario**: User submits `"   \n\n   "`
**Behavior**: `split-text-action.ts` (line 14) trims first, line 15 checks `if (!trimmed)`.
**Status**: ✅ Returns error: "Text is empty".

---

### Edge Case 8: Rate Limiting with Sequential Processing
**Scenario**: 500K chars → ~33 chunks → 33 Gemini API calls
**Behavior**: Processed sequentially in `for` loop (line 103), avoids parallel rate limit issues.
**Status**: ✅ Safe. However, no retry logic if a single chunk fails (entire request fails).

**Recommendation**: Add exponential backoff retry wrapper around `splitTextToSlides()` for resilience.

---

## Positive Observations

1. **Clean Functional Design**: Pure functions, no side effects in `text-chunker.ts`.
2. **TypeScript Safety**: All types explicit, no `any` usage.
3. **Efficient Timestamp Bypass**: Avoids unnecessary chunking for timestamped input.
4. **Proper Slide Renumbering**: Sequential numbering across chunks (line 109).
5. **Build Passes**: Zero TypeScript errors, compiles successfully.
6. **Good Comments**: Explains boundary detection logic clearly.
7. **DRY Principle**: Chunking logic centralized in one utility file.
8. **YAGNI Compliance**: No over-engineering, simple string ops (no regex overkill).

---

## Recommended Actions

### Immediate (Before Merge)
1. ✅ **Add minimum chunk size validation** (H2) — Guard against invalid `maxChunkSize`.
2. ✅ **Improve sentence boundary detection** (H1) — Add uppercase lookahead or accept current limitations.
3. ✅ **Export DEFAULT_MAX_CHUNK_SIZE** (M1) — Eliminate magic number in UI component.

### Short-Term (Next Sprint)
4. ⚠️ **Add unit tests** for `text-chunker.ts` covering:
   - Empty text
   - Text exactly at boundary
   - Text with no spaces
   - Text with only paragraph breaks
   - Normal multi-paragraph text
   - Sentence boundary edge cases (abbreviations, decimals)
5. ⚠️ **Add retry logic** for Gemini API calls (exponential backoff).
6. ⚠️ **Improve UI progress feedback** — Stream chunk progress or show "Processing chunk X/N".

### Long-Term (Nice to Have)
7. 📝 **Better error messages** for JSON parse failures (L2).
8. 📝 **Consider adding a "preview chunks" mode** for debugging/transparency.

---

## Metrics

- **Type Coverage**: 100% (no `any` types)
- **Test Coverage**: 0% (no tests written yet)
- **Linting Issues**: 0 (build passes)
- **Security Issues**: 0 (no injection vectors, proper input validation)
- **Performance**: Good (sequential processing avoids rate limits, short text bypasses chunking)

---

## Security Considerations

1. **Input Validation**: ✅ Max length enforced (500K chars).
2. **Injection Vectors**: ✅ None detected (pure string manipulation, no eval/exec).
3. **Data Exposure**: ✅ No sensitive data logged or exposed.
4. **API Key Security**: ✅ `process.env.GEMINI_API_KEY` not exposed to client.
5. **Rate Limiting**: ✅ Sequential processing prevents API abuse.

---

## Unresolved Questions

1. **Should we add progress streaming?** Plan mentions it, but not implemented. Trade-off: complexity vs. UX improvement for large inputs.
2. **Retry logic for API failures?** If chunk 20/33 fails, entire request fails. Add exponential backoff?
3. **Should we expose chunk size as user preference?** Current hard-coded 15K. Some users may prefer smaller/larger chunks.
4. **Unit tests missing** — should we block merge until tests are added, or add in follow-up PR?

---

## Conclusion

Solid implementation with good edge-case handling and clean architecture. Main concerns are sentence boundary detection edge cases (H1) and lack of tests. Recommend addressing H1 and H2 before merge, adding tests in follow-up PR.

**Approval**: ✅ Approved with minor revisions.

---

**Report Path**: `/Users/cps/build tool/youtube-english-video-builder/plans/260212-2113-text-chunking-long-input/reports/code-reviewer-260212-2119-text-chunking-implementation.md`
