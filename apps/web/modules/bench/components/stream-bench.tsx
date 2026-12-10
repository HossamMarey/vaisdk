"use client";

import { BENCH_COPY } from "@sahm/i18n";

import { Button } from "@/common/components/ui/button";
import type { Locale } from "@/config/locales.const";

import { TOKENS_PER_FRAME } from "../constants/bench.const";
import {
  HINT_CLASS,
  SECTION_TITLE_CLASS,
} from "../constants/bench-styles.const";
import { SAMPLE_TOKENS } from "../constants/sample-answer.const";
import { useBenchRun } from "../hooks/use-bench-run";
import { BenchAnswer } from "./bench-answer";
import { BenchResults } from "./bench-results";
import { BlockRendersTable } from "./block-renders-table";

interface StreamBenchProps {
  locale: Locale;
}

const LABEL_CLASS =
  "font-label text-label leading-label rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar";

/** The bench page: the long Answer streamed two ways, and what each cost. */
export const StreamBench = ({ locale }: StreamBenchProps) => {
  const copy = BENCH_COPY[locale];
  const number = new Intl.NumberFormat(locale);
  const { run, runningMode, results, answerRef, start, stop } = useBenchRun();
  const isRunning = runningMode !== undefined;
  const modes = [
    {
      mode: "memoized",
      name: copy.memoizedName,
      description: copy.memoizedDescription,
      runLabel: copy.runMemoizedLabel,
      variant: "default",
    },
    {
      mode: "naive",
      name: copy.naiveName,
      description: copy.naiveDescription,
      runLabel: copy.runNaiveLabel,
      variant: "outline",
    },
  ] as const;

  return (
    <main className="min-h-dvh bg-surface px-lg py-xl text-on-surface sm:px-xl">
      <div className="mx-auto flex w-full max-w-message-max-width flex-col gap-xl">
        <header className="space-y-sm">
          <h1 className="font-display text-heading-lg leading-heading-lg font-semibold tracking-heading-lg rtl:font-display-ar rtl:text-heading-lg-ar rtl:leading-heading-lg-ar rtl:tracking-heading-lg-ar">
            {copy.title}
          </h1>
          <p className="font-body-md text-body-md leading-body-md rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar">
            {copy.intro.replace(
              "{tokens}",
              number.format(SAMPLE_TOKENS.length),
            )}
          </p>
        </header>

        <div className="space-y-md">
          <dl className="space-y-xs">
            {modes.map(({ mode, name, description }) => (
              <div key={mode} className={HINT_CLASS}>
                <dt className="inline font-semibold text-on-surface">
                  {name}:{" "}
                </dt>
                <dd className="inline">{description}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap items-center gap-sm">
            {modes.map(({ mode, runLabel, variant }) => (
              <Button
                key={mode}
                type="button"
                variant={variant}
                size="lg"
                disabled={isRunning}
                onClick={() => start(mode)}
                className={LABEL_CLASS}
              >
                {runLabel}
              </Button>
            ))}
            {isRunning ? (
              <Button
                type="button"
                variant="ghost"
                size="lg"
                onClick={stop}
                className={LABEL_CLASS}
              >
                {copy.stopLabel}
              </Button>
            ) : null}
            <p role="status" className={HINT_CLASS}>
              {runningMode === "memoized" ? copy.runningMemoizedStatus : null}
              {runningMode === "naive" ? copy.runningNaiveStatus : null}
            </p>
          </div>
          <p className={HINT_CLASS}>
            {copy.howRunsStart.replace(
              "{tokensPerFrame}",
              number.format(TOKENS_PER_FRAME),
            )}
          </p>
        </div>

        {run ? (
          <section aria-labelledby="bench-answer-title" className="space-y-sm">
            <h2 id="bench-answer-title" className={SECTION_TITLE_CLASS}>
              {copy.answerTitle}
            </h2>
            <BenchAnswer
              key={run.id}
              ref={answerRef}
              mode={run.mode}
              label={copy.answerLabel}
              onBlockRender={run.onBlockRender}
              onCommit={run.onCommit}
            />
          </section>
        ) : null}

        <BenchResults locale={locale} results={results} />
        {results.memoized || results.naive ? (
          <BlockRendersTable locale={locale} results={results} />
        ) : null}
      </div>
    </main>
  );
};
