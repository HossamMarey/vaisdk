import { notFound } from "next/navigation";

import { isLocale } from "@/common/utils/is-locale.util";
import { StreamBench } from "@/modules/bench";

interface BenchPageProps {
  params: Promise<{ locale: string }>;
}

export default async function BenchPage({ params }: BenchPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  return <StreamBench locale={locale} />;
}
