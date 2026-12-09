# A hand-written streaming Markdown engine with per-Block memoisation

The streaming Markdown renderer is written for this project instead of using a library (Streamdown, `react-markdown`). It is the centrepiece the demo exists to show. Each text stretch of an **Answer** is split into **Blocks**. Only the **Live block** (the last Block of an Answer still streaming) is repaired and re-rendered as tokens arrive. Every **Final block** is memoised by its source text, so it does not render again.

## Consequences

- Blocks are split per text part. When a **Tool call** splits an Answer's text, every Block before it is final.
- A Block's key is its index within its text part. Markdown can still re-parse an earlier Block when later text arrives (for example a list that continues after a blank line). Because memoisation compares source text, that Block renders correctly at the cost of one extra render, and the bench page counts these renders honestly instead of hiding them.
- When the stream ends or is stopped, the Live block becomes final and Repair stops.

## Considered Options

- **Streamdown / `react-markdown` with memoisation on top**: rejected; it would hide the work the demo is meant to show, and gives less control over Repair and layout stability.
