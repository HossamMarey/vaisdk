import { describe, expect, it } from "vitest";

import type { MascotInputs } from "../types/mascot-renderer.interface";
import { connectMascotInputs } from "./connect-mascot-inputs.service";
import { createMascotSignals } from "./mascot-signals.service";

/** A renderer that only writes down what it's told, in order. */
const listen = () => {
  const told: [string, (boolean | number)?][] = [];
  const inputs: MascotInputs = {
    set: (name, value) => told.push([name, value]),
    fire: (name) => told.push([name]),
  };

  return { told, inputs };
};

describe("connecting a renderer to the Mascot's signals", () => {
  it("sets every input of the contract at once, from the values as they are", () => {
    const signals = createMascotSignals();
    signals.setCaret({ direction: "rtl", x: 0.2 });
    signals.setConversation({
      isSearching: false,
      isStreaming: false,
      hasError: false,
      isStopped: false,
      isHero: true,
    });
    const { told, inputs } = listen();

    connectMascotInputs(signals, inputs);

    // The names and values of docs/mascot-contract.md.
    expect(Object.fromEntries(told)).toEqual({
      isFocused: false,
      isEmpty: true,
      isTyping: false,
      isSearching: false,
      isStreaming: false,
      hasError: false,
      isStopped: false,
      isHero: true,
      typingPace: 0,
      direction: 1,
      caretX: 0.2,
    });
    expect(told).toHaveLength(11);
  });

  it("then sets each input as it changes, and fires each trigger", () => {
    const signals = createMascotSignals();
    const { told, inputs } = listen();
    connectMascotInputs(signals, inputs);
    told.length = 0;

    signals.setFocused(true);
    signals.setCaret({ direction: "rtl" });
    signals.setCaret({ direction: "ltr" });
    signals.send();
    signals.flip();

    expect(told).toEqual([
      ["isFocused", true],
      ["direction", 1],
      ["direction", 0],
      ["send"],
      ["flip"],
    ]);
  });

  it("tells nothing more once disconnected", () => {
    const signals = createMascotSignals();
    const { told, inputs } = listen();
    const disconnect = connectMascotInputs(signals, inputs);
    told.length = 0;

    disconnect();
    signals.setFocused(true);
    signals.send();

    expect(told).toEqual([]);
  });

  it("carries a just-fired send across a same-commit handoff, once only", () => {
    const signals = createMascotSignals();
    const hero = listen();
    const disconnectHero = connectMascotInputs(signals, hero.inputs);

    signals.send();
    disconnectHero();

    const perched = listen();
    connectMascotInputs(signals, perched.inputs);

    expect(perched.told.filter(([name]) => name === "send")).toEqual([
      ["send"],
    ]);

    // A later connection does not replay the consumed trigger.
    const another = listen();
    connectMascotInputs(signals, another.inputs);
    expect(another.told.filter(([name]) => name === "send")).toEqual([]);
  });

  it("expires an unconsumed handoff send after the microtask", async () => {
    const signals = createMascotSignals();
    const hero = listen();
    const disconnectHero = connectMascotInputs(signals, hero.inputs);

    signals.send();
    disconnectHero();
    await Promise.resolve();

    const later = listen();
    connectMascotInputs(signals, later.inputs);

    expect(later.told.filter(([name]) => name === "send")).toEqual([]);
  });
});
