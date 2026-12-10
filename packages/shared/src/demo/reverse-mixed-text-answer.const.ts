import { STARTER_PROMPTS } from "../chat/starter-suggestions.const";
import type { ScriptedAnswer } from "./scripted-answer.schema";

const TEXT = `لعكس نص يخلط العربية بالإنجليزية دون أن يتلف، لا تعكس وحدات التخزين واحدة واحدة، بل اعكس **الحروف كما يراها القارئ**. يسمّي معيار Unicode هذه الوحدة *grapheme cluster*، أي الحرف ومعه كل ما يلتصق به، مثل التشكيل.

## الدالة

\`\`\`ts
function reverseText(text: string): string {
  const segmenter = new Intl.Segmenter("ar", { granularity: "grapheme" });
  const graphemes = Array.from(segmenter.segment(text), (part) => part.segment);

  return graphemes.reverse().join("");
}

reverseText("مرحبا React 19"); // "91 tcaeR ابحرم"
\`\`\`

## كيف تعمل؟

1. يقسّم \`Intl.Segmenter\` النص إلى حروف كاملة، فتبقى الفتحة أو الشدّة مع حرفها، ويبقى الرمز التعبيري (emoji) قطعة واحدة.
2. يجمع \`Array.from\` هذه القطع في مصفوفة.
3. يعكس \`reverse\` ترتيبها، ثم يعيدها \`join\` نصًا واحدًا.

## لماذا لا تكفي \`split("")\`؟

الطريقة الشائعة \`text.split("").reverse().join("")\` تقطع النص إلى وحدات UTF-16 بحجم 16 بت، لا إلى حروف:

| النص | مع \`split("")\` | مع \`reverseText\` |
| --- | --- | --- |
| \`مَرْحَبًا\` | تنتقل الحركات إلى حروف أخرى | تبقى كل حركة على حرفها |
| \`👨‍👩‍👧\` | ينكسر الرمز ويظهر تالفًا | يبقى الرمز كما هو |

## انتبه إلى اتجاه النص

يُخزَّن النص في الذاكرة بالترتيب الذي يُكتب به، أمّا ترتيب ظهوره على الشاشة فتحدده خوارزمية Unicode ثنائية الاتجاه (Bidirectional Algorithm). والدالة تعكس ترتيب التخزين، فتصبح كلمة \`React\` هي \`tcaeR\` والعدد \`19\` هو \`91\`، ثم تقرر الخوارزمية أين يظهر كل جزء.

إذا أردت أن تبقى الكلمات الإنجليزية والأرقام مقروءة، فاعكس ترتيب الكلمات بدلًا من الحروف:

\`\`\`ts
const reverseWords = (text: string): string => text.split(" ").reverse().join(" ");

reverseWords("مرحبا React 19"); // "19 React مرحبا"
\`\`\`

\`Intl.Segmenter\` متاحة في كل المتصفحات الحديثة منذ أبريل 2024. التفاصيل في [توثيق MDN](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter).`;

export const REVERSE_MIXED_TEXT_ANSWER = {
  id: "reverse-mixed-text",
  language: "ar",
  prompt: STARTER_PROMPTS.reverseMixedText,
  keywords: ["عكس", "اعكس", "معكوس", "نص", "دالة", "مختلط", "إنجليزي"],
  steps: [{ type: "text", text: TEXT }],
} satisfies ScriptedAnswer;
