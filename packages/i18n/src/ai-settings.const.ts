export const AI_SETTINGS_COPY = {
  en: {
    openLabel: "AI settings",
    title: "AI settings",
    description:
      "Paste your API key to chat with a real AI. Without one, Sahm stays in demo mode.",
    providerLabel: "Provider",
    apiKeyLabel: "{provider} API key",
    saveLabel: "Save and start",
    checkingLabel: "Checking your key…",
    cancelLabel: "Cancel",
    closeLabel: "Close",
    errors: {
      invalid_key: "Your API key was rejected.",
      provider_unavailable: "The provider is having trouble. Try again.",
      network: "You're offline. Check your connection and try again.",
      unknown: "Something went wrong. Try again.",
    },
  },
  ar: {
    openLabel: "إعدادات الذكاء الاصطناعي",
    title: "إعدادات الذكاء الاصطناعي",
    description:
      "الصق مفتاح API الخاص بك للدردشة مع ذكاء اصطناعي حقيقي. بدونه يبقى سهم في الوضع التجريبي.",
    providerLabel: "المزوّد",
    apiKeyLabel: "مفتاح API من {provider}",
    saveLabel: "احفظ وابدأ",
    checkingLabel: "جارٍ التحقق من المفتاح…",
    cancelLabel: "إلغاء",
    closeLabel: "إغلاق",
    errors: {
      invalid_key: "تم رفض مفتاح API.",
      provider_unavailable: "يواجه المزوّد مشكلة. حاول مرة أخرى.",
      network: "أنت غير متصل بالإنترنت. تحقق من اتصالك وحاول مرة أخرى.",
      unknown: "حدث خطأ ما. حاول مرة أخرى.",
    },
  },
} as const;
