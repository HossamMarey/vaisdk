import { notFound } from "next/navigation";

import { isLocale } from "@/common/utils/is-locale.util";
import { readMascotOverride } from "@/config/env.config";
import { buildLongConversation, ChatScreen } from "@/modules/chat";

interface LongConversationPageProps {
  params: Promise<{ locale: string }>;
}

/** The chat screen on a long Conversation. Linked from nowhere. */
export default async function LongConversationPage({
  params,
}: LongConversationPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  // Built here and handed down, so only this page downloads these Messages.
  return (
    <ChatScreen
      locale={locale}
      initialMessages={buildLongConversation()}
      isMascotEnabled={readMascotOverride()}
    />
  );
}
