---
title: 'Context Engineering and Memory in AI Applications'
date: '2026-12-06'
parent: null
order: 11
author: 'Rafiul Refat'
category: 'AI'
section: 'AI'
tags: ["ai", "context engineering", "memory", "llm", "architecture"]
---

## Introduction

Early AI tutorials focused mostly on writing a clever single-turn prompt. In real products—coding assistants, customer support bots, and research workspaces—the hardest problem is **context engineering**: deciding *which* facts, conversation turns, tool results, and user preferences belong inside the model's context window at each step, and which ones should stay out.

Think of an LLM's context window like a developer's desk. Even if the desk is huge, piling every sticky note, log file, and old email on top of it makes it slower and harder to find the exact detail you need right now.

## Why Context Quality Beats Raw Context Size

Modern LLMs can accept hundreds of thousands of tokens, yet stuffing everything into every request backfires in three predictable ways:

- **Higher latency and cost**: Every extra 10,000 tokens increases Time to First Token (TTFT) and multiplies input billing on every turn of a conversation.
- **Signal dilution**: Irrelevant tool dumps or outdated guesses distract attention away from the current task.
- **Contradictions across turns**: When a user changes their mind mid-chat, old turns can still pull the model toward stale assumptions.

## The Three Types of AI Memory

Designing memory becomes much simpler when you split it into three clear layers:

| Memory Layer | Lifespan | What It Stores | Typical Storage |
| --- | --- | --- | --- |
| **Working Memory (Context Window)** | Current request | System rules, active turns, fresh tool outputs | In-memory prompt array |
| **Episodic Memory (Session History)** | Single conversation | Summarized past turns and task checkpoints | Redis / PostgreSQL |
| **Semantic Memory (User & Domain Facts)** | Weeks to months | User preferences, project conventions, verified facts | Relational DB + Vector Store |

### Practical Example: What Goes Where?

- *"Always reply in TypeScript with strict types"* → **Semantic Memory** (persisted user profile preference).
- *"Earlier in this chat we chose PostgreSQL over MongoDB"* → **Episodic Memory** (rolling conversation summary).
- *"Here is the current error stack trace from `auth.ts`"* → **Working Memory** (fresh input for this turn only).

## Managing Growing Conversations Without Losing Key Facts

If you simply send the full chat history forever, token usage grows quadratically across turns. Three simple patterns keep context lean and accurate:

1. **Sliding Window**: Keep the system prompt plus the last `N` turns (for example, the last 6–10 messages). Fast and predictable, though older decisions drop off.
2. **Rolling Summary + Recent Turns**: Whenever older turns exceed a token budget, summarize them into a compact "Conversation State" block and keep the most recent turns verbatim.
3. **Tool Output Pruning**: Never keep raw 500-line JSON tool responses in history after the model has already extracted the answer—replace old tool outputs with a one-line summary.

### A Clean Rolling Context Builder in JavaScript

```javascript
export async function buildTurnContext({
  systemPrompt,
  userProfile,
  summary,
  recentMessages,
  maxRecentMessages = 8,
  summarizeMessages,
}) {
  let updatedSummary = summary;
  let trimmedMessages = recentMessages;

  if (recentMessages.length > maxRecentMessages) {
    const overflow = recentMessages.slice(0, -maxRecentMessages);
    trimmedMessages = recentMessages.slice(-maxRecentMessages);
    updatedSummary = await summarizeMessages(updatedSummary, overflow);
  }

  const messages = [
    { role: "system", content: systemPrompt },
    ...(userProfile
      ? [{ role: "system", content: `User preferences:\n${userProfile}` }]
      : []),
    ...(updatedSummary
      ? [{ role: "system", content: `Summary of earlier turns:\n${updatedSummary}` }]
      : []),
    ...trimmedMessages,
  ];

  return { messages, summary: updatedSummary, recentMessages: trimmedMessages };
}
```

## Five Constructive Rules for Better Context Engineering

1. **Put static content first**: Keep system instructions and shared guidelines at the top so provider prefix caching saves latency and cost.
2. **Timestamp dynamic facts**: Prefix retrieved records with dates (e.g., `[Updated: 2026-11-20]`) so the model knows which source is newer.
3. **Let users inspect and edit memory**: Never store opaque, hidden memories users cannot view or delete—transparency builds trust and prevents sticky mistakes.
4. **Budget every section**: Reserve explicit token caps for system rules, retrieved docs, conversation history, and generated output.
5. **Log the assembled context**: When debugging a weird model answer, inspect the exact final prompt string—90% of "model bugs" turn out to be missing or noisy context.

## Conclusion

Great AI applications feel intelligent not because they throw giant prompts at the largest model, but because they curate the right information at the right moment. Separating working, episodic, and semantic memory—and trimming noise aggressively—produces faster, cheaper, and dramatically more reliable experiences.
