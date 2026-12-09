import { notFound } from "next/navigation";

import { APP_NAME } from "@sahm/i18n";

import { isLocale } from "@/common/utils/is-locale.util";

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export default async function HomePage({ params }: HomePageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  return (
    <main>
      <h1>{APP_NAME[locale]}</h1>
    </main>
  );
}
