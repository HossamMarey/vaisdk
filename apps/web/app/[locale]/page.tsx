import { notFound } from "next/navigation";

import { APP_NAME, START_LABEL } from "@sahm/i18n";

import { Button } from "@/common/components/ui/button";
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
    <main className="flex flex-col items-start gap-lg p-xl">
      <h1>{APP_NAME[locale]}</h1>
      <Button>{START_LABEL[locale]}</Button>
    </main>
  );
}
