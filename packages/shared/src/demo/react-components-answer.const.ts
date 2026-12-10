import { STARTER_PROMPTS } from "../chat/starter-suggestions.const";
import type { ScriptedAnswer } from "./scripted-answer.schema";

const TEXT = `**Server Components** render on the server, and their code never reaches the browser. **Client Components** are the React you already know: their code is sent to the browser, so they can hold state and respond to clicks.

| | Server Component | Client Component |
| --- | --- | --- |
| How you get one | The default, no directive needed | \`"use client"\` at the top of the file |
| Where it runs | On the server, at build time or per request | In the browser (frameworks like Next.js also pre-render it on the server) |
| JavaScript sent to the browser | None for the component itself | The component and everything it imports |
| \`useState\`, \`useEffect\` | Not available | Available |
| Event handlers such as \`onClick\` | Not available | Available |
| \`async\` / \`await\` while rendering | Yes | No |
| Direct access to a database or files | Yes | No, it has to call an API |
| Browser APIs such as \`localStorage\` | No | Yes |

## Code example

A product page loads its data on the server and hands one small interactive piece to the browser.

\`\`\`tsx
// app/products/[id]/page.tsx — a Server Component
import { getProduct } from "./get-product";
import { LikeButton } from "./like-button";

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const product = await getProduct(id); // runs only on the server

  return (
    <article>
      <h1>{product.name}</h1>
      <p>{product.description}</p>
      <LikeButton productName={product.name} />
    </article>
  );
}
\`\`\`

\`\`\`tsx
// app/products/[id]/like-button.tsx — a Client Component
"use client";

import { useState } from "react";

export function LikeButton({ productName }: { productName: string }) {
  const [isLiked, setIsLiked] = useState(false);

  return (
    <button type="button" onClick={() => setIsLiked(!isLiked)}>
      {isLiked ? "Liked" : "Like"} {productName}
    </button>
  );
}
\`\`\`

## Which one should you use?

1. **Start with a Server Component.** It ships less JavaScript and can fetch data right where it's used.
2. **Switch to a Client Component** when you need state, effects, event handlers or a browser API.
3. **Put \`"use client"\` as low in the tree as you can.** Here only the button is a Client Component, not the whole page.

Two rules catch people out:

- Props passed from a Server Component to a Client Component must be serializable. Strings, numbers and plain objects are fine; ordinary functions and class instances are not.
- A Client Component can't import a Server Component, but it can receive one as \`children\`.

Read more in the React docs: [Server Components](https://react.dev/reference/rsc/server-components) and [\`'use client'\`](https://react.dev/reference/rsc/use-client).`;

export const REACT_COMPONENTS_ANSWER = {
  id: "react-components",
  language: "en",
  prompt: STARTER_PROMPTS.reactComponents,
  keywords: [
    "react",
    "component",
    "server component",
    "client component",
    "use client",
    "rsc",
    "hydration",
  ],
  steps: [{ type: "text", text: TEXT }],
} satisfies ScriptedAnswer;
