// @vitest-environment jsdom
/** One Mascot, moving between the hero's slot and the composer's. */
import { act, cleanup, render } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useMascotStage } from "../hooks/use-mascot-stage";
import type { MascotSignals } from "../services/mascot-signals.interface";
import { createMascotSignals } from "../services/mascot-signals.service";
import { Mascot } from "./mascot";
import { MascotSlot } from "./mascot-slot";

/** What each renderer connected to the signals was told of `isHero`. */
const connections = vi.hoisted((): boolean[][] => []);

vi.mock("../services/connect-mascot-inputs.service", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("../services/connect-mascot-inputs.service")
    >();

  return {
    connectMascotInputs: (
      ...[signals, inputs]: Parameters<typeof actual.connectMascotInputs>
    ) => {
      const heard: boolean[] = [];
      connections.push(heard);

      return actual.connectMascotInputs(signals, {
        set: (name, value) => {
          if (name === "isHero") {
            heard.push(value as boolean);
          }
          inputs.set(name, value);
        },
        fire: inputs.fire,
      });
    },
  };
});

const Screen = ({
  signals,
  isHero,
}: {
  signals: MascotSignals;
  isHero: boolean;
}) => {
  const stage = useMascotStage();

  return (
    <>
      {isHero ? (
        <MascotSlot
          stage={stage}
          placement="hero"
          signals={signals}
          data-testid="hero"
        />
      ) : null}
      <MascotSlot
        stage={stage}
        placement="perched"
        signals={signals}
        isOccupied={!isHero}
        data-testid="perch"
      />
      <Mascot stage={stage} signals={signals} />
    </>
  );
};

const setHero = (signals: MascotSignals, isHero: boolean) =>
  signals.setConversation({
    isSearching: false,
    isStreaming: false,
    hasError: false,
    isStopped: false,
    isHero,
  });

afterEach(() => {
  cleanup();
  connections.length = 0;
});

describe("the Mascot's stage", () => {
  it("keeps one renderer, which sees isHero turn false and true again", () => {
    const signals = createMascotSignals();
    setHero(signals, true);
    const { rerender, getByTestId } = render(
      <Screen signals={signals} isHero />,
    );
    const drawing = document.querySelector("[data-mascot-drawing]");
    const getSlot = () => drawing?.closest("[data-testid]");
    expect(getSlot()).toBe(getByTestId("hero"));

    act(() => setHero(signals, false));
    rerender(<Screen signals={signals} isHero={false} />);
    expect(getSlot()).toBe(getByTestId("perch"));

    act(() => setHero(signals, true));
    rerender(<Screen signals={signals} isHero />);
    expect(getSlot()).toBe(getByTestId("hero"));

    expect(document.querySelectorAll("[data-mascot]")).toHaveLength(1);
    expect(connections).toEqual([[true, false, true]]);
  });

  // Without JavaScript the live one never comes.
  it.each([
    [true, "hero"],
    [false, "perched"],
  ])("is in the server's HTML once (hero: %s)", (isHero, placement) => {
    const html = renderToString(
      <Screen signals={createMascotSignals()} isHero={isHero} />,
    );

    expect(html.match(/data-mascot=""/g)).toHaveLength(1);
    expect(html).toContain(`data-mascot-placement="${placement}"`);
  });
});
