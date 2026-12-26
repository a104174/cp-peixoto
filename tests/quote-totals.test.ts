import { describe, expect, it } from "vitest";

import { sumNetValue } from "@/domain/quotes/totals";

describe("sumNetValue", () => {
  it("adds without floating point errors", () => {
    expect(sumNetValue([{ net_value: "0.1" }, { net_value: "0.2" }])).toBe("0.3");
  });

  it("is zero when there are no quotes", () => {
    expect(sumNetValue([])).toBe("0");
  });
});
