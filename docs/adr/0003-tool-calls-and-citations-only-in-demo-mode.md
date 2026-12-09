# Tool calls and Citations appear only in Demo mode

In **Live mode** the model gets no tools: no web search and no chart-data tool. It answers from its own knowledge and can still write code, math, Mermaid and ` ```chart ` blocks. **Tool calls**, **Sources** and **Citations** are written into the **Scripted answers** and shown only in **Demo mode**. This is a small demo app, and a search tool returning made-up sources to a real model would make it cite pages that don't exist, which is worse than not citing at all.

## Considered Options

- **A real search API (Tavily, Brave, Exa)**: rejected; needs a server secret paid by the owner (see ADR 0002).
- **Each Provider's built-in web search, billed to the visitor's key**: rejected as out of scope for a simple demo.
- **The mock `searchWeb` tool in both modes, labelled "sample sources"**: rejected; a real model would still cite fake pages as if they were real.
