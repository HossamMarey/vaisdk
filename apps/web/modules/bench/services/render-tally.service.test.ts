import { describe, expect, it } from "vitest";

import { createRenderTally } from "./render-tally.service";

describe("the render tally", () => {
  it("counts a Block's renders while live, and the one that makes it final", () => {
    const tally = createRenderTally();

    tally.record(0, true);
    tally.record(0, true);
    tally.record(0, false);
    tally.record(1, true);

    expect(tally.read()).toEqual([
      { key: 0, live: 2, finishing: 1, extra: 0 },
      { key: 1, live: 1, finishing: 0, extra: 0 },
    ]);
  });

  it("counts a render of a Block that was already final as extra", () => {
    const tally = createRenderTally();

    tally.record(0, false);
    tally.record(0, false);
    tally.record(0, false);

    expect(tally.read()).toEqual([{ key: 0, live: 0, finishing: 1, extra: 2 }]);
  });

  it("counts a re-split that reopens a Final block as extra, once", () => {
    const tally = createRenderTally();

    tally.record(0, true);
    tally.record(0, false);
    // Later text joins the Block after it to this one, so it grows again.
    tally.record(0, true);
    tally.record(0, true);
    tally.record(0, false);

    expect(tally.read()).toEqual([{ key: 0, live: 2, finishing: 2, extra: 1 }]);
  });
});
