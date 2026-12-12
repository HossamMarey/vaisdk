"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { Skeleton } from "@/common/components/ui/skeleton";
import { useLocale } from "@/common/hooks/use-locale";
import { cn } from "@/common/utils/cn.util";
import { LOCALE_DIRECTIONS } from "@/config/locales.const";
import { renderMermaidDiagram } from "@/lib/mermaid.lib";

import type { CodeFenceProps } from "./code-block";
import { CodeBlockView } from "./code-block-view";

type RenderState =
  | { status: "idle" }
  | { status: "ready"; key: string; svg: string }
  | { status: "error"; key: string };

/**
 * The box of a diagram, drawn or not. Its height is fixed because a diagram's
 * isn't known until it's drawn, and what's below must not move then.
 */
const FRAME_CLASS =
  "my-sm flex h-96 w-full max-w-full min-w-0 rounded-md border border-border bg-surface-elevated p-lg";

/** A diagram shrinks to fit down to this share of its size, then scrolls. */
const MIN_SCALE = 0.75;

/** Stops the labels of a wide diagram from shrinking until nobody can read them. */
const keepLabelsReadable = (container: HTMLDivElement | null) => {
  const svg = container?.querySelector("svg");
  // Mermaid sets the diagram's own width as the most it may take.
  const width = Number.parseFloat(svg?.style.maxWidth ?? "");

  if (svg && width > 0) {
    svg.style.minWidth = `${width * MIN_SCALE}px`;
  }
};

const readIsDarkScheme = (): boolean =>
  typeof document !== "undefined" &&
  document.documentElement.classList.contains("dark");

/**
 * Renders a `mermaid` fenced block as a diagram in Sahm's Brand colors.
 * Holds a placeholder of the same height until the fence closes and SVG is ready;
 * falls back to `<CodeBlockView>` on syntax error or when cut off by Stop.
 */
export const MermaidBlock = ({
  code,
  language,
  isClosed,
  isLive,
}: CodeFenceProps) => {
  const locale = useLocale();
  const t = useTranslations("markdown");
  const [isDark, setIsDark] = useState(readIsDarkScheme);
  const [renderState, setRenderState] = useState<RenderState>({
    status: "idle",
  });

  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }

    const root = document.documentElement;
    const syncScheme = () => {
      setIsDark(root.classList.contains("dark"));
    };

    syncScheme();

    const observer = new MutationObserver(syncScheme);
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => {
      observer.disconnect();
    };
  }, []);

  const renderKey = isClosed ? `${isDark ? "dark" : "light"}\0${code}` : null;

  useEffect(() => {
    if (!renderKey) {
      return;
    }

    let isCancelled = false;

    void renderMermaidDiagram(code, isDark).then((svg) => {
      if (isCancelled) {
        return;
      }

      if (svg) {
        setRenderState({ status: "ready", key: renderKey, svg });
      } else {
        setRenderState({ status: "error", key: renderKey });
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [code, isDark, renderKey]);

  // Cut off by Stop before the closing fence arrived.
  if (!isClosed && !isLive) {
    return <CodeBlockView code={code} language={language} />;
  }

  if (
    renderKey &&
    renderState.status === "error" &&
    renderState.key === renderKey
  ) {
    return <CodeBlockView code={code} language={language} />;
  }

  if (
    renderKey &&
    renderState.status === "ready" &&
    renderState.key === renderKey
  ) {
    return (
      <figure
        dir="ltr"
        lang="en"
        tabIndex={0}
        aria-label={t("diagramLabel")}
        className={cn(
          FRAME_CLASS,
          "overflow-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        )}
      >
        <div
          ref={keepLabelsReadable}
          // Centres a small diagram, and still lets a tall one scroll to its top.
          className="m-auto w-full [&_svg]:mx-auto [&_svg]:block [&_svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: renderState.svg }}
        />
      </figure>
    );
  }

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={t("diagramLoadingLabel")}
      dir={LOCALE_DIRECTIONS[locale]}
      lang={locale}
      className={cn(FRAME_CLASS, "flex-col items-center justify-center gap-md")}
    >
      <div aria-hidden="true" className="flex items-center gap-md">
        <Skeleton className="h-8 w-20 rounded-sm border border-border bg-surface-muted" />
        <Skeleton className="h-px w-8 rounded-none bg-border" />
        <Skeleton className="h-8 w-24 rounded-sm border border-border bg-surface-muted" />
        <Skeleton className="h-px w-8 rounded-none bg-border" />
        <Skeleton className="h-8 w-20 rounded-sm border border-border bg-surface-muted" />
      </div>
      <span className="font-label text-label leading-label text-on-surface-muted rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
        {t("diagramLoadingLabel")}
      </span>
    </div>
  );
};
