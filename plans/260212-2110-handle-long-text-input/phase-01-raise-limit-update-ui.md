# Phase 1: Raise Limit & Update UI

## Context
- Parent plan: [plan.md](./plan.md)
- Docs: [README.md](../../README.md)

## Overview
- **Priority:** P2
- **Status:** pending
- **Description:** Raise text input limit from 20k to 100k chars and update UI to show the limit

## Key Insights
- Gemini 2.5 Flash supports 1M tokens (~4M chars). 100k chars = ~25k tokens = 2.5% capacity.
- Timestamp path is local parsing — no API constraint at all.
- TTS processes each slide individually (1-3 sentences), unaffected by total input length.

## Requirements
- **Functional:** Accept text up to 100,000 characters
- **Non-functional:** No performance regression for normal-length texts

## Related Code Files
- `src/app/actions/split-text-action.ts` — change `MAX_TEXT_LENGTH` constant
- `src/components/text-input.tsx` — display remaining chars / limit indicator

## Implementation Steps
1. In `split-text-action.ts`: change `MAX_TEXT_LENGTH = 20000` → `MAX_TEXT_LENGTH = 100000`
2. In `text-input.tsx`: update character counter to show `{text.length} / 100,000 characters`
3. Add visual warning when approaching limit (>90k chars)
4. Compile check with `npx tsc --noEmit`

## Todo
- [ ] Raise MAX_TEXT_LENGTH to 100000
- [ ] Update UI character counter with limit display
- [ ] Add near-limit warning color
- [ ] Verify TypeScript compiles

## Success Criteria
- Text >20k chars accepted and processed correctly
- Character counter shows limit
- Warning appears when near limit

## Risk Assessment
- **Low risk:** Gemini handles 100k chars easily (2.5% of capacity)
- **Mitigation:** If quality degrades for very long texts, add chunking in a future phase

## Next Steps
- Monitor user feedback for texts >50k chars
- Add chunking phase if quality issues reported
