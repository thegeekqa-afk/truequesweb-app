import { describe, expect, it } from "vitest";
import { matchView } from "@/lib/matching";

const base = {
  id: "m1",
  userAId: "a",
  userBId: "b",
  createdAt: new Date("2026-12-01T10:00:00Z"),
  listingA: { id: "la", title: "Bici", images: [{ url: "/u/bici.jpg" }] },
  listingB: null,
};

describe("matchView con trueques", () => {
  it("incluye la fecha del trueque y los puntos pagados", () => {
    const tradedAt = new Date("2026-12-16T15:00:00Z");
    const view = matchView({ ...base, tradedAt, tradePoints: 40 }, "b");
    expect(view).toMatchObject({ tradedAt, tradePoints: 40, myListing: null, theirListing: { id: "la" } });
  });

  it("un match solo por 'me gusta' no tiene fecha de trueque", () => {
    expect(matchView(base, "a")).toMatchObject({ tradedAt: null, tradePoints: null });
  });
});
