/** The bench page. `{…}` marks are filled in by the page. */
export const BENCH_COPY = {
  en: {
    title: "Rendering bench",
    intro:
      "Streams one long sample Answer ({tokens} tokens) in your browser, two ways. It needs no API key, and sends nothing anywhere.",
    memoizedName: "Memoized",
    memoizedDescription:
      "The chat's own engine: only the Live block renders as text arrives.",
    naiveName: "Naive",
    naiveDescription:
      "The whole Message is parsed and rendered again for each token.",
    runMemoizedLabel: "Run memoized",
    runNaiveLabel: "Run naive",
    stopLabel: "Stop",
    runningMemoizedStatus: "Running memoized…",
    runningNaiveStatus: "Running naive… this one takes a while.",
    howRunsStart:
      "Every run starts the same way: an empty Message, an empty parse cache, and the highlighting, diagram and chart code already loaded. Each token is rendered on its own, {tokensPerFrame} to a frame. Keep this tab in front while it runs.",
    resultsTitle: "Results",
    measureColumn: "Measure",
    totalRendersLabel: "Block renders",
    extraRendersLabel: "Extra renders of earlier Blocks",
    commitTimeLabel: "Average commit time",
    droppedFramesLabel: "Dropped frames (at 60 a second)",
    durationLabel: "Time to stream it all",
    milliseconds: "{value} ms",
    seconds: "{value} s",
    notRunLabel: "Not run yet",
    commitTimeUnavailable: "Not available in this build",
    commitTimeHint:
      "React times its commits only in a development build, or in a production build made with --profile.",
    blocksTitle: "Renders per Block",
    blocksHint:
      "A Block renders while it's the Live block, and once more as it becomes final. Any render after that is extra, for example when later text makes the Markdown split differently.",
    blocksRegionLabel: "Renders per Block",
    blockColumn: "Block",
    startsWithColumn: "Starts with",
    rendersColumn: "{mode}: renders",
    extraColumn: "{mode}: extra",
    answerTitle: "The streamed Answer",
    answerLabel: "Streamed Answer",
  },
  ar: {
    title: "قياس أداء العرض",
    intro:
      "يبث إجابة طويلة معدّة مسبقًا ({tokens} رمزًا) داخل متصفحك بطريقتين. لا يحتاج إلى مفتاح API، ولا يرسل أي شيء إلى أي مكان.",
    memoizedName: "مع التخزين",
    memoizedDescription:
      "محرّك المحادثة نفسه: لا يُعاد رسم سوى المقطع الذي يُكتب الآن.",
    naiveName: "بدون تخزين",
    naiveDescription: "تُحلَّل الرسالة كلها ويُعاد رسمها مع كل رمز.",
    runMemoizedLabel: "شغّل مع التخزين",
    runNaiveLabel: "شغّل بدون تخزين",
    stopLabel: "إيقاف",
    runningMemoizedStatus: "جارٍ التشغيل مع التخزين…",
    runningNaiveStatus: "جارٍ التشغيل بدون تخزين… يستغرق هذا وقتًا.",
    howRunsStart:
      "يبدأ كل تشغيل بالطريقة نفسها: رسالة فارغة، وذاكرة تحليل فارغة، وأكواد التلوين والمخططات والرسوم البيانية محمّلة مسبقًا. يُرسم كل رمز على حدة، بمعدل {tokensPerFrame} رموز في كل إطار. أبقِ هذا التبويب ظاهرًا أثناء التشغيل.",
    resultsTitle: "النتائج",
    measureColumn: "المقياس",
    totalRendersLabel: "مرات رسم المقاطع",
    extraRendersLabel: "إعادات رسم زائدة لمقاطع سابقة",
    commitTimeLabel: "متوسط زمن التحديث",
    droppedFramesLabel: "الإطارات المفقودة (من 60 في الثانية)",
    durationLabel: "زمن بث الإجابة كلها",
    milliseconds: "{value} مللي ثانية",
    seconds: "{value} ثانية",
    notRunLabel: "لم يُشغَّل بعد",
    commitTimeUnavailable: "غير متاح في هذه النسخة",
    commitTimeHint:
      "لا يقيس React زمن التحديثات إلا في نسخة التطوير، أو في نسخة إنتاج مبنية بالخيار --profile.",
    blocksTitle: "مرات رسم كل مقطع",
    blocksHint:
      "يُرسم المقطع أثناء كتابته، ثم مرة أخيرة عند اكتماله. وأي رسم بعد ذلك زائد، كأن يغيّر النص اللاحق طريقة تقسيم Markdown.",
    blocksRegionLabel: "مرات رسم كل مقطع",
    blockColumn: "المقطع",
    startsWithColumn: "يبدأ بـ",
    rendersColumn: "{mode}: مرات الرسم",
    extraColumn: "{mode}: الزائدة",
    answerTitle: "الإجابة أثناء بثها",
    answerLabel: "الإجابة المبثوثة",
  },
} as const;
