/**
 * Long Messages from the person, for the long Conversation page: each is a big
 * paste, many times taller than a usual question.
 */
export const LONG_USER_MESSAGES = {
  en: `I'm rewriting our team's chat screen and I'd like a second opinion before I start.

Here is where we are today:

- Every Message renders again whenever a new token arrives, so a long history stutters.
- The page jumps to the bottom even when someone has scrolled up to read.
- Code blocks are highlighted on the main thread while the text is still streaming.
- A half-written table shows up as a row of pipes until the last line lands.
- The composer is a plain text box, and pasting from a web page keeps odd spacing.

What I've tried so far:

1. Wrapping each Message in \`memo\`. It helped a little, but the list still renders because the array is new every time.
2. Throttling updates to once every 100 ms. The stutter got smaller, but the text now arrives in visible lumps and people noticed.
3. Moving highlighting into a worker. That fixed the longest frames, though the colours now flash in a moment after the code does.

Some constraints:

- We have to support Arabic and English in the same Conversation, with code always left to right.
- About a third of our users are on mid-range Android phones.
- We can't add a server component to the list, because the Conversation lives only in the browser.
- The design team wants no layout shift at all when older Messages come into view.

My plan is to split each Answer into blocks, render finished blocks once, and virtualise the history so only what's on screen is mounted. The part I'm least sure about is measuring: heights are only known after rendering, and a diagram can change height long after it first appears.

Does this plan make sense? Which piece would you build first, and what would you leave until later? If you see a trap in the measuring step, I'd rather hear about it now than after a week of work.`,
  ar: `أعيد حالياً كتابة شاشة المحادثة في تطبيق فريقنا، وأودّ أن أسمع رأيك قبل أن أبدأ.

هذا هو وضعنا اليوم:

- تُعاد صياغة كل رسالة مع وصول أي جزء جديد من النص، فيتقطّع التمرير في المحادثات الطويلة.
- تقفز الصفحة إلى الأسفل حتى لو كان المستخدم قد صعد ليقرأ شيئاً سابقاً.
- يُلوَّن الكود على المسار الرئيسي بينما لا يزال النص يصل.
- يظهر الجدول غير المكتمل على شكل صف من الخطوط العمودية إلى أن يصل سطره الأخير.
- مربع الكتابة نص عادي، واللصق من صفحة ويب يحتفظ بمسافات غريبة.

ما جرّبته حتى الآن:

1. تغليف كل رسالة بـ \`memo\`. تحسّن الأداء قليلاً، لكن القائمة ما زالت تُعاد صياغتها لأن المصفوفة جديدة في كل مرة.
2. تقليل التحديثات إلى مرة كل 100 مللي ثانية. خفّ التقطّع، لكن النص صار يصل على دفعات واضحة ولاحظ المستخدمون ذلك.
3. نقل تلوين الكود إلى عامل منفصل. اختفت أطول الإطارات، غير أن الألوان صارت تظهر بعد الكود بلحظة.

وهذه بعض القيود:

- علينا أن ندعم العربية والإنجليزية في المحادثة نفسها، مع بقاء الكود من اليسار إلى اليمين دائماً.
- نحو ثلث مستخدمينا على هواتف أندرويد متوسطة الإمكانات.
- لا يمكننا إضافة مكوّن خادم إلى القائمة، لأن المحادثة محفوظة في المتصفح فقط.
- فريق التصميم لا يريد أي إزاحة في التخطيط عندما تظهر الرسائل القديمة.

خطتي أن أقسّم كل إجابة إلى كتل، وأعرض الكتل المكتملة مرة واحدة، ثم أعرض من السجل ما يظهر على الشاشة فقط. أكثر ما يقلقني هو القياس: لا نعرف ارتفاع الرسالة إلا بعد عرضها، وقد يتغير ارتفاع المخطط بعد ظهوره بوقت طويل.

هل تبدو الخطة منطقية؟ ما الجزء الذي ستبنيه أولاً، وما الذي ستؤجله؟ وإن رأيت فخاً في خطوة القياس فأفضّل أن أعرفه الآن لا بعد أسبوع من العمل.`,
} as const;
