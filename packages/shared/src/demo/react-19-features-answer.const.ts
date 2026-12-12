import { STARTER_PROMPTS } from "../chat/starter-suggestions.const";
import type { ScriptedAnswer } from "./scripted-answer.schema";

const SOURCES = [
  {
    title: "React v19 – React",
    url: "https://react.dev/blog/2024/12/05/react-19",
    snippet:
      "React 19 introduces Actions for async transitions, passing ref as a prop without forwardRef, document metadata support, and improved hydration errors.",
  },
  {
    title: "useActionState – React",
    url: "https://react.dev/reference/react/useActionState",
    snippet:
      "useActionState is a React Hook that lets you update state with side effects using Actions, returning the current state, a function that dispatches an Action, and an isPending flag.",
  },
  {
    title: "use – React",
    url: "https://react.dev/reference/react/use",
    snippet:
      "use is a React API that lets you read the value of a resource like a Promise or Context during render, including inside conditionals and loops.",
  },
  {
    title: "useOptimistic – React",
    url: "https://react.dev/reference/react/useOptimistic",
    snippet:
      "useOptimistic is a React Hook that lets you optimistically update the UI while an async action is underway.",
  },
] as const;

const TEXT = `أضاف **React 19** مجموعة من التحسينات العملية لتبسيط إدارة الحالة غير المتزامنة والنماذج وتقليل الشيفرة المتكررة [1]:

## أبرز المميزات

- **الإجراءات (Actions):** تدعم الدوال غير المتزامنة داخل Transitions إدارة حالة الانتظار والأخطاء وتحديث الواجهة تلقائياً دون كتابة حالات يدوية متعددة [1].
- **الخطاف \`useActionState\`:** يبسط التعامل مع نتائج النماذج ويعيد الحالة الحالية ودالة الإجراء وعلم \`isPending\` لمعرفة ما إذا كان الطلب قيد التنفيذ [2].
- **الخطاف \`useOptimistic\`:** يتيح عرض التحديث المتفائل للمستخدم فوراً أثناء تنفيذ الطلب في الخلفية ثم المزامنة عند انتهائه [4].
- **واجهة \`use()\`:** تقرأ قيمة \`Promise\` أو \`Context\` مباشرة أثناء التصيير، ويمكن استدعاؤها داخل الشروط والحلقات على عكس الخطافات التقليدية [3].
- **تمرير \`ref\` كخاصية عادية:** لم تعد المكونات الدالية بحاجة إلى \`forwardRef\`، إذ أصبح بالإمكان استقبال \`ref\` مباشرة ضمن \`props\` مع دعم دالة التنظيف [1].

## مثال عملي بـ TypeScript

\`\`\`tsx
import { useActionState } from "react";

interface SaveState {
  message: string | null;
}

async function saveProfile(
  _previousState: SaveState,
  formData: FormData,
): Promise<SaveState> {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) {
    return { message: "يرجى إدخال الاسم أولاً." };
  }
  return { message: \`تم حفظ الاسم: \${name}\` };
}

export function ProfileForm() {
  const [state, formAction, isPending] = useActionState(saveProfile, {
    message: null,
  });

  return (
    <form action={formAction}>
      <input name="name" placeholder="الاسم" />
      <button type="submit" disabled={isPending}>
        {isPending ? "جارٍ الحفظ…" : "حفظ"}
      </button>
      {state.message ? <p>{state.message}</p> : null}
    </form>
  );
}
\`\`\`

React 19 يجعل بناء النماذج والواجهات التفاعلية أقصر وأوضح بهذه الإضافات، مع تكامل مباشر مع مكونات الخادم و\`Suspense\` [1][2][3].`;

export const REACT_19_FEATURES_ANSWER = {
  id: "react-19-features",
  language: "ar",
  prompt: STARTER_PROMPTS.react19Features,
  keywords: [
    "react 19",
    "useActionState",
    "useOptimistic",
    "مميزات",
    "المصادر",
  ],
  steps: [
    {
      type: "tool-call",
      toolName: "webSearch",
      input: { query: "React 19 new features Actions useActionState docs" },
      result: { sources: [...SOURCES] },
    },
    { type: "text", text: TEXT },
  ],
} satisfies ScriptedAnswer;
