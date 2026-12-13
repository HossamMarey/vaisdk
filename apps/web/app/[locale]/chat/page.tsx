import { notFound } from "next/navigation";

import { isLocale } from "@/common/utils/is-locale.util";
import { readMascotOverride } from "@/config/env.config";
import { ChatScreen } from "@/modules/chat";

interface ChatPageProps {
  params: Promise<{ locale: string }>;
}

export default async function ChatPage({ params }: ChatPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  return <ChatScreen locale={locale} isMascotEnabled={readMascotOverride()} />;
}
