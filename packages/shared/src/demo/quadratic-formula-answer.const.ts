import { STARTER_PROMPTS } from "../chat/starter-suggestions.const";
import type { ScriptedAnswer } from "./scripted-answer.schema";

const TEXT = String.raw`The **quadratic formula** solves any equation of the form $ax^2 + bx + c = 0$, as long as $a \neq 0$:

$$
x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}
$$

The part under the square root, $\Delta = b^2 - 4ac$, is called the **discriminant**. Its sign tells you what kind of solutions to expect:

| Discriminant | Solutions | Graph of the parabola |
| --- | --- | --- |
| $\Delta > 0$ | Two different real solutions | Crosses the x-axis twice |
| $\Delta = 0$ | One repeated real solution | Touches the x-axis once |
| $\Delta < 0$ | Two complex solutions | Never reaches the x-axis |

## Solving $2x^2 - 4x - 6 = 0$

**Step 1: Read off the coefficients.** Here $a = 2$, $b = -4$ and $c = -6$.

**Step 2: Compute the discriminant.**

$$
\Delta = (-4)^2 - 4(2)(-6) = 16 + 48 = 64
$$

It is positive, so there are two real solutions.

**Step 3: Put the values into the formula.**

$$
x = \frac{-(-4) \pm \sqrt{64}}{2(2)} = \frac{4 \pm 8}{4}
$$

**Step 4: Take each sign in turn.**

- With the plus sign: $x_1 = \frac{4 + 8}{4} = 3$
- With the minus sign: $x_2 = \frac{4 - 8}{4} = -1$

**Step 5: Check both answers.**

- $2(3)^2 - 4(3) - 6 = 18 - 12 - 6 = 0$
- $2(-1)^2 - 4(-1) - 6 = 2 + 4 - 6 = 0$

So the solutions are $x = 3$ and $x = -1$.`;

export const QUADRATIC_FORMULA_ANSWER = {
  id: "quadratic-formula",
  language: "en",
  prompt: STARTER_PROMPTS.quadraticFormula,
  keywords: ["quadratic", "formula", "equation", "discriminant", "solve"],
  steps: [{ type: "text", text: TEXT }],
} satisfies ScriptedAnswer;
