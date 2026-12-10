import { notFound } from "next/navigation";

import { isLocale } from "@/common/utils/is-locale.util";
import { BrandGuide } from "@/modules/brand-guide";

interface BrandPageProps {
  params: Promise<{ locale: string }>;
}

export default async function BrandPage({ params }: BrandPageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  return <BrandGuide locale={locale} />;
}
