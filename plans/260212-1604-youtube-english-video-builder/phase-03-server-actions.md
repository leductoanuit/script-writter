---
title: Phase 3 - Server Actions
description: Implement server actions for text splitting and API routes for audio generation
---

# Phase 3: Server Actions

## Status: COMPLETE

## Overview
Implementation of server-side actions and API routes for core business logic: text splitting into slides and audio generation.

## Completed Tasks

- [x] Implement split-text-action.ts server action
  - Accept user input text
  - Split text into logical slide segments
  - Use Gemini API for intelligent segmentation
  - Generate unique slide IDs
  - Return array of Slide objects
  - Input validation

- [x] Implement generate-audio API route
  - Accept text and voice parameters
  - Call TTS client for audio generation
  - Handle audio file storage
  - Return audio file path
  - Support concurrent requests via queue

- [x] Add input validation
  - Validate text length and format
  - Validate voice options
  - Validate API parameters
  - Provide user-friendly error messages

- [x] Add error handling
  - Graceful failure for API errors
  - Timeout handling
  - Queue overflow protection
  - Clear error response messages

## Key Deliverables

### src/app/actions/split-text-action.ts
- Server Action for intelligent text splitting
- Uses Gemini API for semantic segmentation
- Returns array of Slide objects
- Input validation and error handling

### src/app/api/generate-audio/route.ts
- POST endpoint for audio generation
- Accepts text and voice parameters
- Calls TTS client for generation
- Returns audio file path or error

## Architecture

```
app/
  actions/
    split-text-action.ts    → Text processing server action
  api/
    generate-audio/
      route.ts              → Audio generation endpoint
```

## Request/Response Contracts

### Text Split Action
**Input:**
```typescript
{
  text: string;
  slideCount?: number;
}
```

**Output:**
```typescript
Array<{
  id: string;
  text: string;
  audioPath?: string;
}>
```

### Audio Generation API
**Request:**
```json
{
  "text": "string",
  "voice": "string",
  "language": "string"
}
```

**Response:**
```json
{
  "audioPath": "string",
  "duration": number,
  "mimeType": "string"
}
```

## Validation
- Server action processes text correctly
- API route handles requests properly
- Input validation catches invalid data
- Error messages are helpful and clear

## Artifacts
- Server action for text splitting implemented
- API route for audio generation implemented
- Input validation integrated
- Error handling in place

## Notes
These components form the business logic layer that orchestrates the AI and TTS services. All requests are validated before reaching the external APIs.
