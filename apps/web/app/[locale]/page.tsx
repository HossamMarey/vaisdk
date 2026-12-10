import { notFound, redirect } from "next/navigation";

import { isLocale } from "@/common/utils/is-locale.util";

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

/** The chat is the main screen, so the home page goes straight to it. */
export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  redirect(`/${locale}/chat`);
}
