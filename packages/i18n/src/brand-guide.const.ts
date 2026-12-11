export const BRAND_GUIDE_COPY = {
  en: {
    pageTitle: "Brand style guide",
    pageSummary:
      "Every color, typeface, spacing step, radius, and component token rendered live from DESIGN.md.",
    switchLocaleLabel: "العربية",
    nav: {
      colors: "Colors",
      typography: "Typography",
      spacing: "Spacing",
      radius: "Radius",
      components: "Components",
    },
    counts: {
      colors: "colors",
      typography: "type styles",
      spacing: "spacing tokens",
      radius: "radii",
      components: "components",
    },
    colors: {
      heading: "Color palette",
      description:
        "Light and dark tokens shown side by side with computed WCAG 2.1 contrast ratios against their paired foreground or surface.",
      lightLabel: "Light",
      darkLabel: "Dark",
      noDarkVariant: "Light only",
      pairedWithPrefix: "vs",
      specimenLetters: "Aa",
      groups: {
        actions: "Primary & interactive",
        surfaces: "Surfaces & borders",
        ink: "Text & ink",
        accents: "Accent & citations",
        semantic: "Semantic status",
        codeAndDisabled: "Code & disabled",
        other: "Additional colors",
      },
    },
    typography: {
      heading: "Typography scale",
      description:
        "Paired Latin and Arabic type scales with optical size and line-height balance, plus a direction-locked monospace code face.",
      latinLabel: "Latin",
      arabicLabel: "Arabic",
      codeLabel: "Monospace (LTR)",
      sizeLabel: "Size",
      weightLabel: "Weight",
      lineHeightLabel: "Line height",
      trackingLabel: "Tracking",
      specimens: {
        display: "Clarity at streaming speed",
        "display-ar": "وضوح فوري مع كل إجابة",
        "heading-lg": "Bilingual answer architecture",
        "heading-lg-ar": "بنية إجابات ثنائية اللغة",
        "heading-md": "Cited sources and structured reasoning",
        "heading-md-ar": "مصادر موثقة وتحليل منظم",
        "heading-sm": "Compact section and card titles",
        "heading-sm-ar": "عناوين مختصرة للأقسام والبطاقات",
        "body-lg":
          "Sahm streams answers directly on the page so prose, tables, math, and diagrams remain readable as tokens arrive.",
        "body-lg-ar":
          "يعرض سهم الإجابات مباشرة على الصفحة لتبقى النصوص والجداول والمعادلات واضحة أثناء التدفق الفوري.",
        "body-md":
          "Each paragraph takes the text direction most of its first words have, so an Arabic sentence that opens with an English term still reads naturally.",
        "body-md-ar":
          "تأخذ كل فقرة الاتجاه الذي تنتمي إليه معظم كلماتها الأولى، فتبقى الجملة العربية التي تبدأ بمصطلح إنجليزي سلسة في قراءتها.",
        "body-sm":
          "Secondary metadata, tool-call summaries, and menu descriptions stay legible at compact proportions.",
        "body-sm-ar":
          "البيانات الوصفية وملخصات الأدوات وأوصاف القوائم تبقى واضحة ومقروءة بأحجام متناسقة.",
        label: "Model selector, action labels, and inline citations",
        "label-ar": "اختيار النموذج وتسميات الأزرار ومؤشرات المصادر",
        code: "const ratio = getContrastRatio(tokens.colors['on-primary'], tokens.colors.primary);",
      },
    },
    spacingAndRadius: {
      heading: "Spacing and radius",
      description:
        "Logical spacing steps, workspace proportions, and corner radii shared across web and mobile.",
      spacingScaleTitle: "Spacing scale",
      layoutDimensionsTitle: "Layout proportions",
      radiusScaleTitle: "Corner radii",
      pillLabel: "Pill",
    },
    components: {
      heading: "Component tokens",
      description:
        "Resolved component tokens rendered with their interactive and semantic states.",
      states: {
        default: "Default",
        hover: "Hover",
        pressed: "Pressed",
        disabled: "Disabled",
        active: "Active",
        current: "Current",
      },
      props: {
        background: "Background",
        text: "Text",
        radius: "Radius",
        padding: "Padding",
        height: "Height",
        width: "Width",
        typography: "Type",
      },
      samples: {
        primaryButton: "Send message",
        ghostButton: "New conversation",
        userMessage:
          "Compare streaming Markdown parsing strategies for Arabic and English.",
        assistantMessage:
          "Split incoming text into final blocks and one live block so only the trailing paragraph re-renders as tokens arrive.",
        composerPlaceholder: "Ask Sahm anything...",
        queuedMessage: "Summarize the latency numbers for both parsers.",
        findQuery: "streaming",
        findSentenceBefore: "Fast ",
        findSentenceMatch: "streaming",
        findSentenceMiddle: " keeps answers smooth, and ",
        findSentenceCurrent: "streaming",
        findSentenceAfter: " highlights jump right to the current match.",
        popoverSectionOptional: "Optional",
        popoverSectionModels: "Models",
        popoverItemWebSearch: "Web search",
        popoverItemDefaultModel: "Standard model",
        popoverItemActiveModel: "Reasoning model",
        toolCallTitle: "Web search",
        toolCallStatus: "3 sources found",
        toolCallQuery: "streaming markdown architecture",
        sourceChipLabel: "1",
        sourceChipHost: "w3.org",
        sourceTitle: "W3C Bidirectional Text Algorithm",
        sourceSnippet:
          "Guidelines for isolating mixed-direction inline text with bdi elements.",
        sourceSecondTitle: "Unicode Technical Report #9",
        sourceContextBefore: "Inline citations isolate numbers in both scripts",
        codeBlockLanguage: "TypeScript",
        codeBlockSnippet:
          "export const direction = locale === 'ar' ? 'rtl' : 'ltr';",
        sheetTriggerLabel: "Open settings dialog",
        sheetTitle: "AI settings",
        sheetBody:
          "Configure your provider, model, and reasoning effort directly in this browser.",
      },
    },
  },
  ar: {
    pageTitle: "دليل الهوية البصرية",
    pageSummary:
      "جميع رموز الألوان والخطوط والمسافات والزوايا والمكوّنات معروضة مباشرة من ملف DESIGN.md.",
    switchLocaleLabel: "English",
    nav: {
      colors: "الألوان",
      typography: "الخطوط",
      spacing: "المسافات",
      radius: "الزوايا",
      components: "المكوّنات",
    },
    counts: {
      colors: "لوناً",
      typography: "نمطاً خطياً",
      spacing: "قيمة مسافة",
      radius: "زوايا",
      components: "مكوّناً",
    },
    colors: {
      heading: "لوحة الألوان",
      description:
        "ألوان الوضع الفاتح والداكن جنباً إلى جنب مع نسب التباين المحسوبة وفق معيار WCAG 2.1.",
      lightLabel: "فاتح",
      darkLabel: "داكن",
      noDarkVariant: "فاتح فقط",
      pairedWithPrefix: "مع",
      specimenLetters: "أب",
      groups: {
        actions: "الأساسي والتفاعلي",
        surfaces: "الأسطح والحدود",
        ink: "النصوص والحبر",
        accents: "التمييز والمصادر",
        semantic: "الحالات الدلالية",
        codeAndDisabled: "الشيفرة والمعطّل",
        other: "ألوان إضافية",
      },
    },
    typography: {
      heading: "سلّم الخطوط",
      description:
        "خطوط عربية ولاتينية متوازنة بصرياً مع ارتفاع أسطر مريح للتشكيل، وخط ثابت العرض للشيفرة.",
      latinLabel: "لاتيني",
      arabicLabel: "عربي",
      codeLabel: "شيفرة (يسار لليمين)",
      sizeLabel: "الحجم",
      weightLabel: "السُمك",
      lineHeightLabel: "ارتفاع السطر",
      trackingLabel: "التباعد",
      specimens: {
        display: "Clarity at streaming speed",
        "display-ar": "وضوح فوري مع كل إجابة",
        "heading-lg": "Bilingual answer architecture",
        "heading-lg-ar": "بنية إجابات ثنائية اللغة",
        "heading-md": "Cited sources and structured reasoning",
        "heading-md-ar": "مصادر موثقة وتحليل منظم",
        "heading-sm": "Compact section and card titles",
        "heading-sm-ar": "عناوين مختصرة للأقسام والبطاقات",
        "body-lg":
          "Sahm streams answers directly on the page so prose, tables, math, and diagrams remain readable as tokens arrive.",
        "body-lg-ar":
          "يعرض سهم الإجابات مباشرة على الصفحة لتبقى النصوص والجداول والمعادلات واضحة أثناء التدفق الفوري.",
        "body-md":
          "Each paragraph takes the text direction most of its first words have, so an Arabic sentence that opens with an English term still reads naturally.",
        "body-md-ar":
          "تأخذ كل فقرة الاتجاه الذي تنتمي إليه معظم كلماتها الأولى، فتبقى الجملة العربية التي تبدأ بمصطلح إنجليزي سلسة في قراءتها.",
        "body-sm":
          "Secondary metadata, tool-call summaries, and menu descriptions stay legible at compact proportions.",
        "body-sm-ar":
          "البيانات الوصفية وملخصات الأدوات وأوصاف القوائم تبقى واضحة ومقروءة بأحجام متناسقة.",
        label: "Model selector, action labels, and inline citations",
        "label-ar": "اختيار النموذج وتسميات الأزرار ومؤشرات المصادر",
        code: "const ratio = getContrastRatio(tokens.colors['on-primary'], tokens.colors.primary);",
      },
    },
    spacingAndRadius: {
      heading: "المسافات والزوايا",
      description:
        "تدرّج المسافات المنطقية وأبعاد مساحة العمل واستدارة الزوايا المشتركة بين الويب والجوال.",
      spacingScaleTitle: "تدرّج المسافات",
      layoutDimensionsTitle: "أبعاد التخطيط",
      radiusScaleTitle: "استدارة الزوايا",
      pillLabel: "دائري كامل",
    },
    components: {
      heading: "رموز المكوّنات",
      description:
        "رموز المكوّنات المحسوبة مع حالاتها التفاعلية والدلالية كما تظهر في الواجهة.",
      states: {
        default: "افتراضي",
        hover: "تمرير",
        pressed: "ضغط",
        disabled: "معطّل",
        active: "نشط",
        current: "الحالي",
      },
      props: {
        background: "الخلفية",
        text: "النص",
        radius: "الزاوية",
        padding: "الحشو",
        height: "الارتفاع",
        width: "العرض",
        typography: "الخط",
      },
      samples: {
        primaryButton: "إرسال الرسالة",
        ghostButton: "محادثة جديدة",
        userMessage:
          "قارن بين استراتيجيات تحليل Markdown المتدفق باللغتين العربية والإنجليزية.",
        assistantMessage:
          "اقسم النص الوارد إلى كتل نهائية وكتلة حية واحدة حتى يُعاد رسم الفقرة الأخيرة فقط أثناء وصول الرموز.",
        composerPlaceholder: "اسأل سهم أي شيء...",
        queuedMessage: "لخّص أرقام زمن الاستجابة لكلا المحلّلين.",
        findQuery: "التدفق",
        findSentenceBefore: "يُبقي ",
        findSentenceMatch: "التدفق",
        findSentenceMiddle: " الإجابات سلسة، كما يبرز ",
        findSentenceCurrent: "التدفق",
        findSentenceAfter: " المطابقة الحالية مباشرة.",
        popoverSectionOptional: "اختياري",
        popoverSectionModels: "النماذج",
        popoverItemWebSearch: "بحث الويب",
        popoverItemDefaultModel: "نموذج قياسي",
        popoverItemActiveModel: "نموذج تحليلي",
        toolCallTitle: "بحث الويب",
        toolCallStatus: "تم العثور على 3 مصادر",
        toolCallQuery: "بنية تحليل Markdown المتدفق",
        sourceChipLabel: "1",
        sourceChipHost: "w3.org",
        sourceTitle: "خوارزمية النص ثنائي الاتجاه من W3C",
        sourceSnippet:
          "إرشادات لعزل النصوص المدمجة ذات الاتجاهين باستخدام عنصر bdi.",
        sourceSecondTitle: "التقرير التقني لـ Unicode رقم 9",
        sourceContextBefore: "تعزل الإحالات المضمنة الأرقام في كلا الاتجاهين",
        codeBlockLanguage: "TypeScript",
        codeBlockSnippet:
          "export const direction = locale === 'ar' ? 'rtl' : 'ltr';",
        sheetTriggerLabel: "فتح نافذة الإعدادات",
        sheetTitle: "إعدادات الذكاء الاصطناعي",
        sheetBody:
          "اضبط المزوّد والنموذج ومستوى الجهد التحليلي مباشرة داخل المتصفح.",
      },
    },
  },
} as const;
