// @vitest-environment jsdom
/** Charts in formatted Answers, streamed by the real chat route. */
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { STARTER_PROMPTS } from "@sahm/shared";
import type { ScriptedAnswer } from "@sahm/shared/demo";

import {
  ChartContainer,
  ChartTooltipContent,
} from "@/common/components/ui/chart";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveDemoSettings } from "./saved-settings";

interface CapturedChartCall {
  kind: "bar" | "line";
  data: unknown[];
  series: Array<{
    dataKey: string;
    name?: string | undefined;
    color?: string | undefined;
    isAnimationActive?: boolean | undefined;
  }>;
}

const capturedCharts: CapturedChartCall[] = [];
let shouldFailRechartsLoad = false;

const createFakeRecharts = () => {
  const BarChart = ({
    data,
    children,
  }: {
    data: unknown[];
    children?: ReactNode;
  }) => {
    const call: CapturedChartCall = { kind: "bar", data, series: [] };
    capturedCharts.push(call);
    return (
      <div data-testid="recharts-bar-chart" data-rows={data.length}>
        {children}
      </div>
    );
  };

  const LineChart = ({
    data,
    children,
  }: {
    data: unknown[];
    children?: ReactNode;
  }) => {
    const call: CapturedChartCall = { kind: "line", data, series: [] };
    capturedCharts.push(call);
    return (
      <div data-testid="recharts-line-chart" data-rows={data.length}>
        {children}
      </div>
    );
  };

  const Bar = ({
    dataKey,
    name,
    fill,
    isAnimationActive,
  }: {
    dataKey: string;
    name?: string;
    fill?: string;
    isAnimationActive?: boolean;
  }) => {
    const current = capturedCharts.at(-1);
    current?.series.push({ dataKey, name, color: fill, isAnimationActive });
    return (
      <div
        data-testid={`recharts-bar-${dataKey}`}
        data-color={fill}
        data-animate={String(isAnimationActive)}
      >
        {name}
      </div>
    );
  };

  const Line = ({
    dataKey,
    name,
    stroke,
    isAnimationActive,
  }: {
    dataKey: string;
    name?: string;
    stroke?: string;
    isAnimationActive?: boolean;
  }) => {
    const current = capturedCharts.at(-1);
    current?.series.push({ dataKey, name, color: stroke, isAnimationActive });
    return (
      <div
        data-testid={`recharts-line-${dataKey}`}
        data-color={stroke}
        data-animate={String(isAnimationActive)}
      >
        {name}
      </div>
    );
  };

  const ResponsiveContainer = ({ children }: { children?: ReactNode }) => (
    <div data-testid="recharts-responsive">{children}</div>
  );

  const Passthrough = () => null;

  return {
    ResponsiveContainer,
    BarChart,
    LineChart,
    Bar,
    Line,
    XAxis: Passthrough,
    YAxis: Passthrough,
    CartesianGrid: Passthrough,
    Tooltip: Passthrough,
    Legend: () => <div data-testid="recharts-legend" />,
  };
};

const loadRechartsSpy = vi.fn(async () => {
  if (shouldFailRechartsLoad) {
    throw new Error("Chunk load failed");
  }
  return createFakeRecharts();
});

vi.mock("@/lib/recharts.lib", () => ({
  loadRecharts: () => loadRechartsSpy(),
}));

const LABELS = {
  en: { composer: "Message", answer: "Answer" },
  ar: { composer: "الرسالة", answer: "الإجابة" },
};

type Options = Parameters<typeof createChatTestServer>[0];

const openChat = async (options?: Options, locale: "en" | "ar" = "en") => {
  const server = createChatTestServer(options);
  vi.stubGlobal("fetch", server.fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));
  const user = userEvent.setup();
  const ask = (text: string) =>
    user.type(
      screen.getByRole("textbox", { name: LABELS[locale].composer }),
      `${text}{Enter}`,
    );
  const getAnswer = () =>
    screen.getByRole("article", { name: LABELS[locale].answer });
  const waitForEnd = () =>
    screen.findByRole(
      "button",
      { name: locale === "en" ? "Copy" : "نسخ" },
      { timeout: 10_000 },
    );

  return { server, user, ask, getAnswer, waitForEnd };
};

const answeringText = (text: string): Options => ({
  chooseAnswer: () => ({
    answer: {
      id: "test-chart-answer",
      language: "en",
      prompt: "Go",
      keywords: ["go"],
      steps: [{ type: "text", text }],
    } satisfies ScriptedAnswer,
    isExactMatch: true,
  }),
});

const LISTED_CHART = JSON.stringify({
  type: "bar",
  xKey: "year",
  series: [{ key: "population", label: "Population" }],
  data: [{ year: "2025", population: 118.4 }],
});

const stubReducedMotion = (isReduced: boolean) => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? isReduced : false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      onchange: null,
      dispatchEvent: vi.fn(),
    })),
  );
};

beforeEach(() => {
  saveDemoSettings();
  capturedCharts.length = 0;
  shouldFailRechartsLoad = false;
  loadRechartsSpy.mockClear();
  stubReducedMotion(false);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("charts in an Answer", () => {
  it("holds a placeholder while streaming, then draws the population bar chart with an accessible table", async () => {
    const { server, ask, getAnswer, waitForEnd } = await openChat();
    server.holdBefore((_, sentText) => sentText.includes('"1995"'));

    await ask(STARTER_PROMPTS.egyptPopulation);

    await waitFor(() =>
      expect(within(getAnswer()).getByText("Preparing chart…")).toBeDefined(),
    );
    expect(loadRechartsSpy).not.toHaveBeenCalled();

    server.release();
    await waitForEnd();

    await waitFor(() =>
      expect(
        within(getAnswer()).getByTestId("recharts-bar-chart"),
      ).toBeDefined(),
    );
    expect(loadRechartsSpy).toHaveBeenCalledTimes(1);

    const chart = within(getAnswer()).getByTestId("recharts-bar-chart");
    const island = chart.closest("[dir]");
    expect(island?.getAttribute("dir")).toBe("ltr");
    expect(island?.getAttribute("lang")).toBe("en");

    const bar = within(getAnswer()).getByTestId("recharts-bar-population");
    expect(bar.getAttribute("data-color")).toBe("var(--chart-1)");
    expect(bar.getAttribute("data-animate")).toBe("true");
    expect(within(getAnswer()).getByTestId("recharts-legend")).toBeDefined();

    const srTable = within(getAnswer()).getByRole("table", {
      name: "Chart data",
    });
    expect(srTable.className).toContain("sr-only");
    expect(srTable.textContent).toContain("Population (millions)");
    expect(srTable.textContent).toContain("1975");
    expect(srTable.textContent).toContain("38.9");
    expect(srTable.textContent).toContain("2025");
    expect(srTable.textContent).toContain("118.4");
  });

  it("draws a multi-series line chart using consecutive chart Brand tokens", async () => {
    const lineMarkdown = [
      "```chart",
      JSON.stringify({
        type: "line",
        xKey: "tokens",
        series: [
          { key: "naive", label: "Whole answer" },
          { key: "memo", label: "Last block" },
        ],
        data: [
          { tokens: "500", naive: 0.5, memo: 0.1 },
          { tokens: "1000", naive: 2.0, memo: 0.2 },
        ],
      }),
      "```",
    ].join("\n");

    const { ask, getAnswer, waitForEnd } = await openChat(
      answeringText(lineMarkdown),
    );

    await ask("Go");
    await waitForEnd();

    await waitFor(() =>
      expect(
        within(getAnswer()).getByTestId("recharts-line-chart"),
      ).toBeDefined(),
    );
    expect(
      within(getAnswer())
        .getByTestId("recharts-line-naive")
        .getAttribute("data-color"),
    ).toBe("var(--chart-1)");
    expect(
      within(getAnswer())
        .getByTestId("recharts-line-memo")
        .getAttribute("data-color"),
    ).toBe("var(--chart-2)");
  });

  it("shows the code view for invalid JSON or invalid chart specs without loading Recharts", async () => {
    const { ask, getAnswer, waitForEnd } = await openChat(
      answeringText('```chart\n{"type": "pie", "data": []}\n```'),
    );

    await ask("Go");
    await waitForEnd();

    expect(getAnswer().querySelector("pre")?.textContent).toContain(
      '"type": "pie"',
    );
    expect(within(getAnswer()).getByText("chart")).toBeDefined();
    expect(loadRechartsSpy).not.toHaveBeenCalled();
  });

  it("shows the code view when Stop cuts off an open chart fence", async () => {
    const { server, user, ask, getAnswer, waitForEnd } = await openChat();
    server.holdBefore((_, sentText) => sentText.includes('"1995"'));

    await ask(STARTER_PROMPTS.egyptPopulation);
    await waitFor(() =>
      expect(within(getAnswer()).getByText("Preparing chart…")).toBeDefined(),
    );

    await user.click(screen.getByRole("button", { name: "Stop" }));
    await waitForEnd();

    expect(getAnswer().querySelector("pre")?.textContent).toContain('"1985"');
    expect(loadRechartsSpy).not.toHaveBeenCalled();
  });

  it("draws a chart in a list once its fence closes, while the list streams on", async () => {
    const { server, ask, getAnswer } = await openChat(
      answeringText(`- ~~~chart\n  ${LISTED_CHART}\n  ~~~\n- That was it.`),
    );
    server.holdBefore((_, sentText) => sentText.includes("That"));

    await ask("Go");

    expect(
      await within(getAnswer()).findByTestId("recharts-bar-chart"),
    ).toBeDefined();
    server.release();
  });

  it("shows the code view when Stop cuts off a quoted chart fence", async () => {
    const { server, user, ask, getAnswer, waitForEnd } = await openChat(
      answeringText(`> \`\`\`chart\n> ${LISTED_CHART}\n> \`\`\``),
    );
    // The whole spec has arrived, but not the closing fence.
    server.holdBefore((_, sentText) => sentText.includes("}]}"));

    await ask("Go");
    await within(getAnswer()).findByText("Preparing chart…");

    await user.click(screen.getByRole("button", { name: "Stop" }));
    await waitForEnd();

    expect(getAnswer().querySelector("pre")?.textContent).toContain('"bar"');
    expect(loadRechartsSpy).not.toHaveBeenCalled();
  });

  it("falls back to the code view if Recharts fails to load", async () => {
    shouldFailRechartsLoad = true;
    const { ask, getAnswer, waitForEnd } = await openChat();

    await ask(STARTER_PROMPTS.egyptPopulation);
    await waitForEnd();

    await waitFor(() =>
      expect(getAnswer().querySelector("pre")?.textContent).toContain(
        '"population"',
      ),
    );
  });

  it("does not load Recharts when an Answer has no chart", async () => {
    const { ask, waitForEnd } = await openChat(
      answeringText("Just a plain paragraph with no charts."),
    );

    await ask("Go");
    await waitForEnd();

    expect(loadRechartsSpy).not.toHaveBeenCalled();
  });

  it("disables chart animations when prefers-reduced-motion is enabled", async () => {
    stubReducedMotion(true);
    const { ask, getAnswer, waitForEnd } = await openChat();

    await ask(STARTER_PROMPTS.egyptPopulation);
    await waitForEnd();

    await waitFor(() =>
      expect(
        within(getAnswer())
          .getByTestId("recharts-bar-population")
          .getAttribute("data-animate"),
      ).toBe("false"),
    );
  });

  it("localizes chart labels in Arabic while keeping the chart canvas an LTR island", async () => {
    const arabicAnswer = [
      "نمو السكان:",
      "",
      "```chart",
      JSON.stringify({
        type: "bar",
        xKey: "year",
        series: [{ key: "population", label: "السكان (مليون)" }],
        data: [{ year: "2025", population: 118.4 }],
      }),
      "```",
    ].join("\n");

    const { server, ask, getAnswer, waitForEnd } = await openChat(
      answeringText(arabicAnswer),
      "ar",
    );
    server.holdBefore((_, sentText) => sentText.includes("2025"));

    await ask("ابدأ");

    const loadingText = await within(getAnswer()).findByText(
      "جارٍ إعداد الرسم البياني…",
    );
    expect(loadingText.closest("[dir]")?.getAttribute("dir")).toBe("rtl");
    expect(loadingText.closest("[lang]")?.getAttribute("lang")).toBe("ar");

    server.release();
    await waitForEnd();

    const chart = await within(getAnswer()).findByTestId("recharts-bar-chart");
    expect(chart.closest("[dir]")?.getAttribute("dir")).toBe("ltr");
    expect(chart.closest("[lang]")?.getAttribute("lang")).toBe("en");

    const srTable = within(getAnswer()).getByRole("table", {
      name: "بيانات الرسم البياني",
    });
    expect(srTable.getAttribute("dir")).toBe("rtl");
    expect(srTable.getAttribute("lang")).toBe("ar");
  });

  it("draws the chart in the space the placeholder held, so nothing below it moves", async () => {
    const { server, ask, getAnswer, waitForEnd } = await openChat();
    server.holdBefore((_, sentText) => sentText.includes('"1995"'));
    const heightClasses = (element: Element) =>
      Array.from(element.classList).filter((name) => /(^|-)h-/.test(name));

    await ask(STARTER_PROMPTS.egyptPopulation);

    const placeholder = await within(getAnswer()).findByRole("status");
    expect(heightClasses(placeholder)).toEqual(["h-72"]);

    server.release();
    await waitForEnd();

    const chart = await within(getAnswer()).findByTestId("recharts-bar-chart");
    const container = chart.closest("[data-slot='chart']");
    expect(container).not.toBeNull();
    expect(heightClasses(container!)).toEqual(["h-72"]);
  });
});

describe("the chart tooltip", () => {
  // Stands in for Recharts' container, which has no size to measure in jsdom.
  const Sized = (({ children }: { children?: ReactNode }) => (
    <div>{children}</div>
  )) as unknown as NonNullable<
    ComponentProps<typeof ChartContainer>["responsiveContainer"]
  >;

  const renderTooltip = (label: string | number) =>
    render(
      <ChartContainer
        config={{ population: { label: "Population" } }}
        responsiveContainer={Sized}
      >
        <ChartTooltipContent
          active
          label={label}
          payload={[
            {
              graphicalItemId: "population",
              dataKey: "population",
              name: "Population",
              value: 105,
            },
          ]}
        />
      </ChartContainer>,
    );

  it("shows a number on the x axis as the heading, not the series name", () => {
    const { container } = renderTooltip(1950);

    expect(container.querySelector(".font-medium")?.textContent).toBe("1950");
  });

  it("shows a word on the x axis as the heading, with its series label when it names one", () => {
    const { container } = renderTooltip("population");

    expect(container.querySelector(".font-medium")?.textContent).toBe(
      "Population",
    );
  });
});
