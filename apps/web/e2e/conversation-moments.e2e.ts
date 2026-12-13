/**
 * The Conversation's signature moments (#111): newly arrived Messages rise
 * softly into place (never on initial load or virtualised scroll-back), and a
 * slim cobalt pill caret breathes at the end of the Live block (for any
 * Markdown nesting depth) while an Answer streams, pausing when the tab is
 * hidden. Under reduced motion, Messages appear at rest and the caret is static.
 */
import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ timeout: 90_000 });

const LOCALES = {
  en: {
    tryDemo: "Try demo mode",
    suggestion:
      "Explain the quadratic formula and solve 2x² − 4x − 6 = 0 step by step",
    userLabel: "You",
    answerLabel: "Answer",
    regenerate: "Regenerate",
  },
  ar: {
    tryDemo: "جرّب الوضع التجريبي",
    suggestion: "اكتب دالة TypeScript لعكس نص عربي وإنجليزي مختلط واشرحها",
    userLabel: "أنت",
    answerLabel: "الإجابة",
    regenerate: "إعادة التوليد",
  },
} as const;

type LocaleKey = keyof typeof LOCALES;

interface EntranceFrame {
  opacity: number;
  translateY: number;
}

interface ObservedEntrance {
  id: string;
  hasEnterAttr: boolean;
  maxAnimationCount: number;
  samples: EntranceFrame[];
  isSettled: boolean;
}

/**
 * Watches `[data-scroll-area]` for newly added Message rows and samples their
 * `opacity` and `translateY` across animation frames until settled, proving
 * real motion progression over time rather than a single snapshot.
 */
const watchEntrances = (page: Page) =>
  page.evaluate(() => {
    const observed: ObservedEntrance[] = [];
    const seen = new Set<string>();
    const area = document.querySelector("[data-scroll-area]");
    if (!area) {
      throw new Error("Missing [data-scroll-area]");
    }

    const recordRow = (row: Element) => {
      const id = row.getAttribute("data-message-id");
      if (!id || seen.has(id)) {
        return;
      }
      seen.add(id);

      const entry: ObservedEntrance = {
        id,
        hasEnterAttr: false,
        maxAnimationCount: 0,
        samples: [],
        isSettled: false,
      };
      observed.push(entry);

      const sampleFrame = (frameIndex: number) => {
        const enterEl =
          row.querySelector<HTMLElement>("[data-message-enter]") ??
          (row.firstElementChild as HTMLElement | null);
        if (!enterEl) {
          entry.isSettled = true;
          return;
        }
        if (enterEl.getAttribute("data-message-enter") === "true") {
          entry.hasEnterAttr = true;
        }
        const running = enterEl
          .getAnimations()
          .filter((animation) => animation.playState === "running").length;
        if (running > entry.maxAnimationCount) {
          entry.maxAnimationCount = running;
        }

        const style = getComputedStyle(enterEl);
        const opacity = Number(style.opacity);
        const translateY =
          style.transform === "none" ? 0 : new DOMMatrix(style.transform).m42;
        entry.samples.push({ opacity, translateY });

        const isAtRest = opacity === 1 && Math.abs(translateY) < 0.01;
        // Stop once settled (after at least 2 frames) or after ~1s of sampling.
        if ((isAtRest && frameIndex >= 2 && running === 0) || frameIndex > 60) {
          entry.isSettled = true;
          return;
        }
        requestAnimationFrame(() => sampleFrame(frameIndex + 1));
      };

      requestAnimationFrame(() => sampleFrame(0));
    };

    const observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        for (const node of mutation.addedNodes) {
          if (!(node instanceof Element)) {
            continue;
          }
          if (node.matches("[data-message-id]")) {
            recordRow(node);
          }
          for (const nested of node.querySelectorAll("[data-message-id]")) {
            recordRow(nested);
          }
        }
      }
    });

    observer.observe(area, { childList: true, subtree: true });
    (
      window as unknown as {
        __sahmEntrances?: {
          list: ObservedEntrance[];
          disconnect: () => void;
        };
      }
    ).__sahmEntrances = {
      list: observed,
      disconnect: () => observer.disconnect(),
    };
  });

const readEntrances = (page: Page) =>
  page.evaluate(() => {
    const holder = (
      window as unknown as {
        __sahmEntrances?: { list: ObservedEntrance[] };
      }
    ).__sahmEntrances;

    return holder ? [...holder.list] : [];
  });

/** Reads the computed `::after` caret style on the active Live block's tail. */
const readLiveCaret = (page: Page) =>
  page.evaluate(() => {
    const tail = document.querySelector<HTMLElement>(
      "[data-markdown-block][data-live] [data-live-tail], [data-markdown-block][data-live][data-live-tail]",
    );
    if (!tail) {
      return null;
    }

    const after = getComputedStyle(tail, "::after");
    if (!after.content || after.content === "none") {
      return null;
    }

    return {
      tagName: tail.tagName,
      text: tail.textContent?.trim() ?? "",
      content: after.content,
      width: after.width,
      height: after.height,
      animationName: after.animationName,
      animationDuration: after.animationDuration,
      animationTimingFunction: after.animationTimingFunction,
      animationPlayState: after.animationPlayState,
      opacity: after.opacity,
    };
  });

/**
 * Installs a controllable SSE mock for `/api/chat` so tests can hold a stream
 * open at arbitrary nested Markdown structures and close it on demand.
 */
const installControlledStream = async (page: Page) => {
  await page.addInitScript(() => {
    const encoder = new TextEncoder();
    const originalFetch = window.fetch.bind(window);
    let controller: ReadableStreamDefaultController<Uint8Array> | null = null;
    const queued: string[] = [];

    const sendEvent = (payload: string) => {
      const chunk = encoder.encode(`data: ${payload}\n\n`);
      if (controller) {
        controller.enqueue(chunk);
      } else {
        queued.push(payload);
      }
    };

    (
      window as unknown as {
        __sahmStream?: {
          pushDelta: (delta: string) => void;
          finish: () => void;
        };
      }
    ).__sahmStream = {
      pushDelta: (delta: string) => {
        sendEvent(JSON.stringify({ type: "text-delta", id: "t1", delta }));
      },
      finish: () => {
        sendEvent(JSON.stringify({ type: "text-end", id: "t1" }));
        sendEvent(JSON.stringify({ type: "finish", finishReason: "stop" }));
        sendEvent("[DONE]");
        controller?.close();
        controller = null;
      },
    };

    window.fetch = (input, init) => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.href
            : input.url;

      if (url.endsWith("/api/chat")) {
        const stream = new ReadableStream<Uint8Array>({
          start(ctrl) {
            controller = ctrl;
            sendEvent(JSON.stringify({ type: "start" }));
            sendEvent(JSON.stringify({ type: "text-start", id: "t1" }));
            while (queued.length > 0) {
              const next = queued.shift()!;
              ctrl.enqueue(encoder.encode(`data: ${next}\n\n`));
            }
          },
        });

        return Promise.resolve(
          new Response(stream, {
            status: 200,
            headers: {
              "content-type": "text/event-stream",
              "x-vercel-ai-ui-message-stream": "v1",
            },
          }),
        );
      }

      return originalFetch(input, init);
    };
  });
};

const openDemoChat = async (page: Page, locale: LocaleKey) => {
  await page.goto(`/${locale}/chat`);
  await page.getByRole("button", { name: LOCALES[locale].tryDemo }).click();
};

for (const locale of ["en", "ar"] as const) {
  const copy = LOCALES[locale];

  test(`a sent Message and its Answer enter with motion, and the caret breathes until streaming ends in /${locale}/chat`, async ({
    page,
  }) => {
    await openDemoChat(page, locale);
    await watchEntrances(page);

    await page.getByRole("button", { name: copy.suggestion }).click();

    // Wait for both User Message and Answer to arrive.
    await expect(
      page.getByRole("article", { name: copy.userLabel }),
    ).toBeVisible();
    await expect(
      page.getByRole("article", { name: copy.answerLabel }),
    ).toBeVisible();

    // Live block caret appears while streaming with Motion loop/standard tokens.
    await expect
      .poll(() => readLiveCaret(page), { timeout: 15_000 })
      .toMatchObject({
        width: "4px",
        height: "16px",
        animationName: "sahm-caret-breathe",
        animationDuration: "1.6s",
        animationTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
        animationPlayState: "running",
      });

    // Wait for both newly arrived Messages to finish their enter animation and
    // verify real multi-frame progression toward rest (opacity -> 1, y -> 0).
    await expect
      .poll(async () => {
        const list = await readEntrances(page);
        return list.length >= 2 && list.slice(0, 2).every((e) => e.isSettled);
      })
      .toBe(true);

    const entrances = (await readEntrances(page)).slice(0, 2);
    for (const entry of entrances) {
      expect(entry.hasEnterAttr).toBe(true);
      expect(entry.samples.length).toBeGreaterThanOrEqual(2);
      const first = entry.samples[0]!;
      const last = entry.samples.at(-1)!;
      const distinctOpacities = new Set(
        entry.samples.map((frame) => frame.opacity.toFixed(3)),
      );
      const distinctY = new Set(
        entry.samples.map((frame) => frame.translateY.toFixed(2)),
      );

      expect(last.opacity).toBe(1);
      expect(Math.abs(last.translateY)).toBeLessThan(0.01);
      expect(
        (first.opacity < last.opacity && distinctOpacities.size >= 2) ||
          (first.translateY > last.translateY && distinctY.size >= 2) ||
          entry.maxAnimationCount > 0,
      ).toBe(true);
    }

    // Once streaming finishes, the Live block and its caret are gone.
    await expect(
      page.getByRole("button", { name: copy.regenerate }),
    ).toBeVisible({ timeout: 45_000 });
    await expect(page.locator("[data-markdown-block][data-live]")).toHaveCount(
      0,
    );
    expect(await readLiveCaret(page)).toBeNull();
  });

  test(`under reduced motion, Messages appear at rest and the caret is static in /${locale}/chat`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openDemoChat(page, locale);
    await watchEntrances(page);

    await page.getByRole("button", { name: copy.suggestion }).click();

    await expect(
      page.getByRole("article", { name: copy.userLabel }),
    ).toBeVisible();
    await expect(
      page.getByRole("article", { name: copy.answerLabel }),
    ).toBeVisible();

    // While streaming, the caret is visible and static (no animation, opacity 0.7).
    await expect
      .poll(() => readLiveCaret(page), { timeout: 15_000 })
      .toMatchObject({
        width: "4px",
        height: "16px",
        animationName: "none",
        opacity: "0.7",
      });

    // Neither Message played an enter animation; every sampled frame is at rest.
    await expect
      .poll(async () => {
        const list = await readEntrances(page);
        return list.length >= 2 && list.slice(0, 2).every((e) => e.isSettled);
      })
      .toBe(true);

    const entrances = (await readEntrances(page)).slice(0, 2);
    for (const entry of entrances) {
      expect(entry.hasEnterAttr).toBe(false);
      expect(entry.maxAnimationCount).toBe(0);
      for (const frame of entry.samples) {
        expect(frame.opacity).toBe(1);
        expect(Math.abs(frame.translateY)).toBeLessThan(0.01);
      }
    }

    // When streaming ends, the caret disappears.
    await expect(
      page.getByRole("button", { name: copy.regenerate }),
    ).toBeVisible({ timeout: 45_000 });
    await expect(page.locator("[data-markdown-block][data-live]")).toHaveCount(
      0,
    );
  });
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`the caret attaches to a 3rd-level nested list and a quoted list (${reducedMotion}), and pauses when hidden`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await installControlledStream(page);
    await openDemoChat(page, "en");

    const composer = page.getByRole("textbox");
    await composer.fill("Show nested structures");
    await composer.press("Enter");

    // 1. Third-level nested list.
    await page.evaluate(() => {
      (
        window as unknown as {
          __sahmStream: { pushDelta: (d: string) => void };
        }
      ).__sahmStream.pushDelta(
        "- Level 1\n  - Level 2\n    - Level 3 streaming",
      );
    });

    const expectedCaret =
      reducedMotion === "reduce"
        ? {
            tagName: "LI",
            text: "Level 3 streaming",
            width: "4px",
            height: "16px",
            animationName: "none",
            opacity: "0.7",
          }
        : {
            tagName: "LI",
            text: "Level 3 streaming",
            width: "4px",
            height: "16px",
            animationName: "sahm-caret-breathe",
            animationPlayState: "running",
          };

    await expect.poll(() => readLiveCaret(page)).toMatchObject(expectedCaret);

    // Pause the breathing loop while the tab is hidden, and resume on return.
    if (reducedMotion === "no-preference") {
      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", {
          configurable: true,
          value: true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await expect
        .poll(() => readLiveCaret(page))
        .toMatchObject({ animationPlayState: "paused" });

      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", {
          configurable: true,
          value: false,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await expect
        .poll(() => readLiveCaret(page))
        .toMatchObject({ animationPlayState: "running" });
    }

    // 2. Quoted list (new block).
    await page.evaluate(() => {
      (
        window as unknown as {
          __sahmStream: { pushDelta: (d: string) => void };
        }
      ).__sahmStream.pushDelta("\n\n> - Quoted one\n>   - Quoted nested");
    });

    await expect
      .poll(() => readLiveCaret(page))
      .toMatchObject({
        tagName: "LI",
        text: "Quoted nested",
        width: "4px",
        height: "16px",
        animationName:
          reducedMotion === "reduce" ? "none" : "sahm-caret-breathe",
      });

    // 3. End the stream and confirm the caret disappears.
    await page.evaluate(() => {
      (
        window as unknown as { __sahmStream: { finish: () => void } }
      ).__sahmStream.finish();
    });

    await expect(page.locator("[data-markdown-block][data-live]")).toHaveCount(
      0,
    );
    expect(await readLiveCaret(page)).toBeNull();
  });
}

test("a saved Conversation and virtualised scroll-back never replay enter animations", async ({
  page,
}) => {
  const scrollArea = page.locator("[data-scroll-area]");
  await page.goto("/en/long-conversation");
  await page.getByRole("button", { name: LOCALES.en.tryDemo }).click();
  await expect
    .poll(() => page.locator("[data-message-id]").count())
    .toBeGreaterThan(1);
  await expect
    .poll(() =>
      scrollArea.evaluate(
        (area) => area.scrollHeight - area.clientHeight - area.scrollTop,
      ),
    )
    .toBeLessThan(2);

  // None of the initial Messages have an enter animation.
  await expect(page.locator("[data-message-enter]")).toHaveCount(0);

  const initialFirstPos = Number(
    await page
      .locator("[data-message-id]")
      .first()
      .getAttribute("aria-posinset"),
  );
  // Target an earlier row that is not mounted yet.
  const earlierPos = Math.max(1, initialFirstPos - 15);
  const earlierRow = page.locator(
    `[data-message-id][aria-posinset="${earlierPos}"]`,
  );
  await expect(earlierRow).toHaveCount(0);

  // Release follow-scroll by wheeling up, then scroll until the earlier row mounts.
  await scrollArea.hover();
  await page.mouse.wheel(0, -400);
  await expect
    .poll(() =>
      scrollArea.evaluate(
        (area) => area.scrollHeight - area.clientHeight - area.scrollTop,
      ),
    )
    .toBeGreaterThan(200);

  await expect(async () => {
    if ((await earlierRow.count()) === 0) {
      await scrollArea.evaluate((area) => {
        area.scrollTop -= area.clientHeight;
      });
    }
    expect(await earlierRow.count()).toBeGreaterThan(0);
  }).toPass({ intervals: [50], timeout: 30_000 });
  await expect(page.locator("[data-message-enter]")).toHaveCount(0);

  await scrollArea.evaluate((area) => {
    area.scrollTop = area.scrollHeight;
  });
  await expect(page.locator("[data-message-enter]")).toHaveCount(0);
});
