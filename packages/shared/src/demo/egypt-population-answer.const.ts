import { STARTER_PROMPTS } from "../chat/starter-suggestions.const";
import type { ScriptedAnswer } from "./scripted-answer.schema";

const TEXT = `Egypt's population roughly **tripled** in 50 years, from about 38.9 million in 1975 to about 118.4 million in 2025.

\`\`\`chart
{
  "type": "bar",
  "xKey": "year",
  "series": [{ "key": "population", "label": "Population (millions)" }],
  "data": [
    { "year": "1975", "population": 38.9 },
    { "year": "1985", "population": 50.7 },
    { "year": "1995", "population": 65.7 },
    { "year": "2005", "population": 81.1 },
    { "year": "2015", "population": 99.6 },
    { "year": "2025", "population": 118.4 }
  ]
}
\`\`\`

| Decade | Population at the end | Growth in the decade |
| --- | --- | --- |
| 1975–1985 | 50.7 million | 31% |
| 1985–1995 | 65.7 million | 29% |
| 1995–2005 | 81.1 million | 24% |
| 2005–2015 | 99.6 million | 23% |
| 2015–2025 | 118.4 million | 19% |

What stands out:

- **Growth is slowing in relative terms.** The population grew by 31% in the first of these decades and by 19% in the last.
- **Each decade still adds more people than the one before.** Because the base is so much bigger, the last decade’s 19% was about 19 million people, while the 31% of the first one was about 12 million.

Figures are mid-year estimates from the World Bank: [Population, total – Egypt](https://data.worldbank.org/indicator/SP.POP.TOTL?locations=EG).`;

export const EGYPT_POPULATION_ANSWER = {
  id: "egypt-population",
  language: "en",
  prompt: STARTER_PROMPTS.egyptPopulation,
  keywords: [
    "egypt",
    "egyptian",
    "population",
    "chart",
    "graph",
    "census",
    "demographic",
  ],
  steps: [{ type: "text", text: TEXT }],
} satisfies ScriptedAnswer;
