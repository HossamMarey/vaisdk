import type { Locale } from "@/config/locales.const";

export type OptionKey = "A" | "B" | "C";

export interface OptionMeta {
  key: OptionKey;
  name: string;
  description: string;
  tokenSummary: string;
}

export interface PrototypeLocaleCopy {
  pageTitle: string;
  pageSubtitle: string;
  throwawayNote: string;
  reducedMotionOn: string;
  reducedMotionOff: string;
  reducedMotionOsActive: string;
  replay: string;
  replayAll: string;
  reset: string;
  sendFirst: string;
  flipLocale: string;
  stateLabel: string;
  streamingLabel: string;
  settledLabel: string;
  nav: {
    hero: string;
    locale: string;
    buttons: string;
    messages: string;
  };
  moments: {
    hero: {
      title: string;
      subtitle: string;
      greeting: string;
      composerPlaceholder: string;
      sentMessage: string;
      perchedState: string;
      emptyState: string;
      suggestions: readonly string[];
      options: readonly OptionMeta[];
    };
    locale: {
      title: string;
      subtitle: string;
      brandName: string;
      userPrompt: string;
      assistantSnippet: string;
      composerHint: string;
      options: readonly OptionMeta[];
    };
    buttons: {
      title: string;
      subtitle: string;
      send: string;
      stop: string;
      queue: string;
      draftFilled: string;
      draftEmpty: string;
      options: readonly OptionMeta[];
    };
    messages: {
      title: string;
      subtitle: string;
      userMessage: string;
      assistantWords: readonly string[];
      options: readonly OptionMeta[];
    };
  };
}

export const PROTOTYPE_COPY: Record<Locale, PrototypeLocaleCopy> = {
  en: {
    pageTitle: "Signature Moments Prototype",
    pageSubtitle:
      "Throwaway comparison for spec 100 (calm but alive). Pick one option per moment in English, Arabic, and reduced motion.",
    throwawayNote: "Throwaway prototype · issue 108",
    reducedMotionOn: "Reduced motion: On",
    reducedMotionOff: "Reduced motion: Off",
    reducedMotionOsActive: "OS reduced motion active",
    replay: "Replay",
    replayAll: "Replay all",
    reset: "Reset",
    sendFirst: "Send & fly",
    flipLocale: "Flip EN ↔ AR",
    stateLabel: "State",
    streamingLabel: "Streaming",
    settledLabel: "Settled",
    nav: {
      hero: "1. Empty Hero",
      locale: "2. Locale Switch",
      buttons: "3. Send / Stop / Queue",
      messages: "4. Message & Caret",
    },
    moments: {
      hero: {
        title: "1. Hero in an Empty Conversation",
        subtitle:
          "Greeting, large Hoopoe Mascot stand-in, Starter suggestions revealing from inline-start, and the fly-down to the composer on first send.",
        greeting: "What would you like to explore today?",
        composerPlaceholder: "Ask anything…",
        sentMessage: "Explain how Arabic typography handles line height",
        perchedState: "Perched on composer",
        emptyState: "Empty hero",
        suggestions: [
          "Compare Arabic and Latin line heights",
          "Summarize the latest web performance budget",
          "Draft a bilingual release note",
          "Explain streaming Markdown blocks",
        ],
        options: [
          {
            key: "A",
            name: "Gentle Perch & Stagger",
            description:
              "Quiet editorial entrance with gentle spring perch, soft fade greeting, inline-start stagger, and a flight-spring arc to the composer.",
            tokenSummary:
              "springs.gentle · durations.enter · durations.stagger · springs.flight",
          },
          {
            key: "B",
            name: "Word Arrival & Banked Swoop",
            description:
              "Greeting reveals word by word (Arabic-safe) with a lively crest settle, then banks on a curved hero-duration swoop onto the composer.",
            tokenSummary:
              "springs.flight · durations.stagger · durations.hero · easings.enter",
          },
          {
            key: "C",
            name: "Horizon Unfold & Direct Glide",
            description:
              "Zero-overshoot architectural scale settle, crisp inline-start glides, and a clean diagonal gentle-spring landing on first send.",
            tokenSummary:
              "durations.enter · easings.enter · durations.stagger · springs.gentle",
          },
        ],
      },
      locale: {
        title: "2. UI Locale Switch (RTL ↔ LTR)",
        subtitle:
          "In-place flip without remounting (ADR 0010). Watch how the interface and the perched Mascot announce the new reading direction.",
        brandName: "Sahm",
        userPrompt: "How does bidirectional Markdown work?",
        assistantSnippet:
          "Each paragraph picks its own direction from its opening words.",
        composerHint: "Ask a follow-up…",
        options: [
          {
            key: "A",
            name: "Soft Cross-Fade & Directional Nudge",
            description:
              "Brief directional nudge and gentle opacity settle on the chrome while the Hoopoe hops across to the new inline-end perch.",
            tokenSummary: "durations.enter · easings.enter · springs.flight",
          },
          {
            key: "B",
            name: "Tactile Mirror Sweep",
            description:
              "Header and messages glide from the new inline-start with a snappy directional arrow flip and an arched Hoopoe hop.",
            tokenSummary: "springs.gentle · springs.snappy · durations.enter",
          },
          {
            key: "C",
            name: "Quiet Text Settle, Live Mascot Flight",
            description:
              "Chrome stays completely steady with a micro opacity soften so reading never swims; only the Hoopoe flies across to signal the flip.",
            tokenSummary: "durations.micro · easings.standard · springs.flight",
          },
        ],
      },
      buttons: {
        title: "3. Send Button → Stop or Queue",
        subtitle:
          "The main circular button stays the same DOM element so keyboard focus survives. Typing while streaming reveals Queue + outlined Stop.",
        send: "Send",
        stop: "Stop",
        queue: "Queue",
        draftFilled: "Follow up on citations…",
        draftEmpty: "Ask anything…",
        options: [
          {
            key: "A",
            name: "Snappy Icon Morph & Slide-Out Stop",
            description:
              "Crisp snappy-spring icon scale swap inside the primary circle; outlined Stop slides out from inline-end when Queue appears.",
            tokenSummary: "springs.snappy",
          },
          {
            key: "B",
            name: "Directional Shift & Tactile Detent",
            description:
              "Subtle press detent on the primary circle with directional icon entry; outlined Stop glides beside it on a gentle spring.",
            tokenSummary: "springs.snappy · durations.micro · springs.gentle",
          },
          {
            key: "C",
            name: "Calm Cross-Fade & Paired Split",
            description:
              "Zero scale or rotation bounce; icons cross-fade cleanly on micro timing while the outlined Stop unfurls smoothly beside Queue.",
            tokenSummary: "durations.micro · durations.enter · easings.enter",
          },
        ],
      },
      messages: {
        title: "4. New Message Entering & Streaming Caret",
        subtitle:
          "Transform and opacity only (safe for virtualised rows). Streaming caret animates purely in CSS so only the live block re-renders.",
        userMessage: "Why does Sahm animate only transform and opacity?",
        assistantWords: [
          "Virtualised",
          "rows",
          "measure",
          "their",
          "height",
          "to",
          "keep",
          "stick-to-bottom",
          "steady.",
          "Moving",
          "only",
          "transform",
          "and",
          "opacity",
          "keeps",
          "streaming",
          "calm",
          "at",
          "sixty",
          "frames",
          "per",
          "second.",
        ],
        options: [
          {
            key: "A",
            name: "Soft Rise & Breathing Pill Caret",
            description:
              "Gentle vertical rise on arrival paired with a slim cobalt pill caret that breathes smoothly across one loop duration.",
            tokenSummary: "durations.enter · easings.enter · durations.loop",
          },
          {
            key: "B",
            name: "Inline-Start Slide & Cobalt Pulse Dot",
            description:
              "User bubble enters from inline-end and answer from inline-start, followed by an inline cobalt dot pulsing softly while streaming.",
            tokenSummary: "springs.gentle · durations.enter · durations.loop",
          },
          {
            key: "C",
            name: "Spring Pop Bubble & Hairline Cursor",
            description:
              "Snappy corner-anchored user bubble with an in-place micro fade for the answer and a crisp editorial hairline cursor.",
            tokenSummary: "springs.snappy · durations.micro · durations.loop",
          },
        ],
      },
    },
  },
  ar: {
    pageTitle: "نموذج اللحظات المميّزة",
    pageSubtitle:
      "مقارنة تجريبية لمواصفة 100 (هادئ لكن حيّ). اختر خياراً لكل لحظة بالعربية والإنجليزية ومع تقليل الحركة.",
    throwawayNote: "نموذج تجريبي · تذكرة 108",
    reducedMotionOn: "تقليل الحركة: مفعّل",
    reducedMotionOff: "تقليل الحركة: متوقف",
    reducedMotionOsActive: "تقليل حركة النظام مفعّل",
    replay: "إعادة",
    replayAll: "إعادة الكل",
    reset: "إعادة ضبط",
    sendFirst: "إرسال وطيران",
    flipLocale: "تبديل عربي ↔ EN",
    stateLabel: "الحالة",
    streamingLabel: "يبثّ الآن",
    settledLabel: "مكتمل",
    nav: {
      hero: "1. واجهة البداية",
      locale: "2. تبديل اللغة",
      buttons: "3. إرسال / إيقاف / قائمة",
      messages: "4. الرسائل والمؤشّر",
    },
    moments: {
      hero: {
        title: "1. واجهة البداية في محادثة فارغة",
        subtitle:
          "التحية، مجسّم الهدهد الكبير، ظهور الاقتراحات بالتتابع من بداية السطر، والطيران إلى حقل الإدخال عند أول إرسال.",
        greeting: "عمّ تودّ أن نبحث اليوم؟",
        composerPlaceholder: "اسأل عن أي شيء…",
        sentMessage: "اشرح كيف تتعامل الطباعة العربية مع ارتفاع السطر",
        perchedState: "جاثم على حقل الإدخال",
        emptyState: "واجهة البداية",
        suggestions: [
          "قارن ارتفاع السطر بين العربية واللاتينية",
          "لخّص ميزانية أداء الويب الحديثة",
          "اكتب ملاحظة إصدار ثنائية اللغة",
          "اشرح بثّ كتل ماركداون التدريجي",
        ],
        options: [
          {
            key: "A",
            name: "هبوط هادئ وتتابع سلس",
            description:
              "دخول تحريري هادئ مع استقرار ناعم للهدهد، تلاشي التحية، تتابع من بداية السطر، وقوس طيران مرن نحو حقل الإدخال.",
            tokenSummary:
              "springs.gentle · durations.enter · durations.stagger · springs.flight",
          },
          {
            key: "B",
            name: "ظهور كلمة بكلمة وانقضاض مقوّس",
            description:
              "تظهر التحية كلمة بكلمة (دون تقطيع الحروف العربية) مع استقرار حيوي للتاج، ثم يطير الهدهد بقوس واضح إلى حقل الإدخال.",
            tokenSummary:
              "springs.flight · durations.stagger · durations.hero · easings.enter",
          },
          {
            key: "C",
            name: "انفتاح معماري وانزلاق مباشر",
            description:
              "استقرار دقيق بلا ارتداد، انزلاق أفقي من بداية السطر، وهبوط قطري هادئ ومباشر عند أول إرسال.",
            tokenSummary:
              "durations.enter · easings.enter · durations.stagger · springs.gentle",
          },
        ],
      },
      locale: {
        title: "2. تبديل لغة الواجهة (RTL ↔ LTR)",
        subtitle:
          "تبديل في المكان دون إعادة تحميل المكوّنات (ADR 0010). راقب كيف تعلن الواجهة والهدهد عن اتجاه القراءة الجديد.",
        brandName: "سهم",
        userPrompt: "كيف يعمل ماركداون ثنائي الاتجاه؟",
        assistantSnippet: "تحدّد كل فقرة اتجاهها تلقائياً من كلماتها الأولى.",
        composerHint: "اطرح سؤالاً متابعاً…",
        options: [
          {
            key: "A",
            name: "تلاشٍ ناعم وإزاحة اتجاهية",
            description:
              "إزاحة خفيفة وتلاشٍ ناعم للواجهة بينما يقفز الهدهد إلى الطرف المقابل من حقل الإدخال.",
            tokenSummary: "durations.enter · easings.enter · springs.flight",
          },
          {
            key: "B",
            name: "انزلاق مرآتي ملموس",
            description:
              "تنزلق العناصر من بداية السطر الجديدة مع انعكاس سريع لسهم الإرسال وقوس قفز للهدهد.",
            tokenSummary: "springs.gentle · springs.snappy · durations.enter",
          },
          {
            key: "C",
            name: "ثبات النص وطيران الهدهد فقط",
            description:
              "تبقى الواجهة ثابتة تماماً مع تهدئة طفيفة للشفافية حتى لا تضطرب القراءة، ويطير الهدهد وحده ليعلن تغيّر الاتجاه.",
            tokenSummary: "durations.micro · easings.standard · springs.flight",
          },
        ],
      },
      buttons: {
        title: "3. تحوّل زر الإرسال إلى إيقاف أو قائمة انتظار",
        subtitle:
          "يبقى الزر الدائري الرئيسي نفس العنصر للحفاظ على تركيز لوحة المفاتيح. الكتابة أثناء البثّ تُظهر زر الإضافة للقائمة بجانب الإيقاف.",
        send: "إرسال",
        stop: "إيقاف",
        queue: "إضافة للقائمة",
        draftFilled: "سؤال متابع حول المصادر…",
        draftEmpty: "اسأل عن أي شيء…",
        options: [
          {
            key: "A",
            name: "تحوّل نابض وانزلاق زر الإيقاف",
            description:
              "تبديل حاد وسريع للأيقونة داخل الدائرة الرئيسية مع انزلاق زر الإيقاف المحدّد من الخلف عند ظهور قائمة الانتظار.",
            tokenSummary: "springs.snappy",
          },
          {
            key: "B",
            name: "دخول اتجاهي ونبضة لمس",
            description:
              "انضغاطة لمسية دقيقة على الزر الرئيسي مع دخول اتجاهي للأيقونة، وانزلاق ناعم لزر الإيقاف بجانبه.",
            tokenSummary: "springs.snappy · durations.micro · springs.gentle",
          },
          {
            key: "C",
            name: "تلاشٍ هادئ وانقسام متّزن",
            description:
              "بلا تكبير أو دوران؛ تتلاشى الأيقونات بسلاسة ضمن زمن micro بينما ينكشف زر الإيقاف بهدوء بجانب زر القائمة.",
            tokenSummary: "durations.micro · durations.enter · easings.enter",
          },
        ],
      },
      messages: {
        title: "4. دخول رسالة جديدة ومؤشّر البثّ",
        subtitle:
          "تحريك transform و opacity فقط حفاظاً على ثبات القائمة الافتراضية. مؤشّر البثّ يعمل بـ CSS فقط ليبقى التحديث محصوراً بالكتلة الحيّة.",
        userMessage: "لماذا يحرّك سهم transform و opacity فقط؟",
        assistantWords: [
          "القائمة",
          "الافتراضية",
          "تقيس",
          "ارتفاع",
          "كل",
          "رسالة",
          "للحفاظ",
          "على",
          "ثبات",
          "التمرير",
          "للأسفل.",
          "تحريك",
          "الموضع",
          "والشفافية",
          "فقط",
          "يبقي",
          "البثّ",
          "هادئاً",
          "وسلساً",
          "تماماً.",
        ],
        options: [
          {
            key: "A",
            name: "ارتفاع ناعم ومؤشّر شريطي يتنفّس",
            description:
              "ارتفاع عمودي لطيف عند الوصول مع مؤشّر عمودي رفيع بلون سهم يتنفّس بسلاسة خلال دورة loop.",
            tokenSummary: "durations.enter · easings.enter · durations.loop",
          },
          {
            key: "B",
            name: "انزلاق من بداية السطر ونقطة نابضة",
            description:
              "تدخل رسالة المستخدم من نهاية السطر والإجابة من بدايته، وتظهر نقطة زرقاء تنبض بهدوء أثناء البثّ.",
            tokenSummary: "springs.gentle · durations.enter · durations.loop",
          },
          {
            key: "C",
            name: "فقاعة نابضة ومؤشّر خطّي دقيق",
            description:
              "تستقر فقاعة المستخدم بنبضة سريعة وتظهر الإجابة في مكانها بتلاشٍ خاطف مع مؤشّر خطّي تحريري واضح.",
            tokenSummary: "springs.snappy · durations.micro · durations.loop",
          },
        ],
      },
    },
  },
};
