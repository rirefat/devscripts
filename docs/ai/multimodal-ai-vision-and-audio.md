---
title: 'Multimodal AI: Working with Vision, Audio, and Documents'
date: '2026-12-06'
parent: null
order: 13
author: 'Rafiul Refat'
category: 'AI'
section: 'AI'
tags: ["ai", "multimodal", "vision", "audio", "documents"]
---

## Introduction

Modern AI models are no longer limited to plain text. **Multimodal models** natively process combinations of **text, images, PDFs, audio, and video** inside a single unified architecture. Instead of stitching together fragile pipelines—an OCR engine, a separate layout parser, a transcription service, and then a text LLM—you can pass rich media directly to one model and ask for structured answers.

This guide explains how multimodal inputs work in practice and how to keep quality high while keeping bandwidth, latency, and token costs low.

## Where Multimodal AI Shines in Real Products

| Input Type | High-Value Use Cases | Why Native Multimodality Wins |
| --- | --- | --- |
| **Images & Screenshots** | UI bug diagnosis, receipt scanning, diagram explanation, accessibility alt-text | Understands spatial layout, colors, charts, and visual hierarchy—not just raw text |
| **Complex PDFs** | Invoices, financial reports, multi-column contracts, architecture diagrams | Preserves tables, footnotes, checkboxes, and figures that plain text extractors break |
| **Audio** | Meeting action items, voice notes, support call triage | Captures tone, speaker intent, and domain terms directly without a brittle two-step ASR handoff |
| **Short Video Clips** | Screen-recording bug reports, product demos, onboarding checks | Correlates visual transitions over time with spoken explanations |

## Sending Media Cleanly: Inline vs. File Uploads

Most multimodal APIs accept media in two ways:

1. **Inline Base64**: Best for small payloads (compressed screenshots, small images under ~2–4 MB) where simplicity and low round-trip count matter.
2. **File Upload API (URI reference)**: Best for PDFs, audio recordings, videos, or any asset you plan to reference across multiple turns—upload once and pass only the file URI in subsequent requests.

### Practical Example: Structured Extraction from a Receipt Image

Pairing multimodal vision with a strict JSON schema turns a messy photo into validated application data in one request:

```typescript
import { z } from "zod";

const ReceiptSchema = z.object({
  merchant: z.string(),
  date: z.string().nullable(),
  currency: z.string(),
  totalAmount: z.number(),
  lineItems: z.array(
    z.object({
      description: z.string(),
      quantity: z.number().default(1),
      price: z.number(),
    })
  ),
});

export async function parseReceiptPayload(imageBase64: string, mimeType: string) {
  return {
    contents: [
      {
        role: "user",
        parts: [
          {
            text: "Extract the merchant, date (YYYY-MM-DD), currency, line items, and total from this receipt. Use null if a field is unreadable.",
          },
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
        ],
      },
    ],
  };
}

export type ReceiptData = z.infer<typeof ReceiptSchema>;
```

## Four Practical Ways to Optimize Speed and Cost

Raw media files are much heavier than text. A few lightweight pre-processing steps dramatically improve both speed and accuracy:

1. **Resize images before upload**: A 4000×3000 phone photo rarely reads better than a crisp `1024px`–`1568px` wide WebP/JPEG, yet costs far less bandwidth and fewer vision tokens.
2. **Use high resolution only for dense text**: Keep screenshots of code, small invoices, or dense tables sharp enough for text legibility; aggressively downscale simple photos used only for classification.
3. **Trim silent audio and compress**: Mono 16 kHz audio in MP3/Opus cuts upload size by 5–10x compared to uncompressed WAV with virtually identical speech comprehension.
4. **Always allow `null` for blurry fields**: Instruct the model to return `null` (or `"unreadable"`) instead of guessing faded numbers on receipts or handwritten notes.

## Common Pitfalls to Watch Out For

- **Counting tiny identical objects**: Vision models are strong at layout and semantics, but still make mistakes counting 47 tiny dots or closely packed items—use dedicated CV tools if exact object counting is critical.
- **Sending unvalidated user uploads**: Always validate MIME types, file size caps, and strip sensitive EXIF GPS metadata before storing or forwarding user-uploaded images.
- **Ignoring accessibility**: Never rely solely on visual-only workflows; multimodal AI is also a great way to *generate* helpful draft `alt` text and transcripts for human review.

## Conclusion

Multimodal AI removes layers of fragile media-processing glue code. By resizing assets thoughtfully, choosing file uploads for larger or reused media, and validating extracted fields with strict schemas, you can build intuitive visual, document, and audio features with clean, maintainable code.
