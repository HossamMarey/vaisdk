import { notFound } from "next/navigation";

import { isLocale } from "@/common/utils/is-locale.util";

import { AlivePrototypeScreen } from "./alive-prototype-screen";

interface AlivePrototypePageProps {
  params: Promise<{ locale: string }>;
}

export default async function AlivePrototypePage({
  params,
}: AlivePrototypePageProps) {
  const { locale } = await params;

  if (!isLocale(locale)) {
    notFound();
  }

  return <AlivePrototypeScreen />;
}
