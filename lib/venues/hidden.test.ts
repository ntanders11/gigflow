import { describe, it, expect } from "vitest";
import { canViewVenueProfile } from "./hidden";

describe("canViewVenueProfile", () => {
  const hidden = { hidden: true, user_id: "owner", visible_to_user_id: "taylor" };
  it("shows normal venues to everyone, even logged out", () => {
    expect(canViewVenueProfile({ hidden: false, user_id: "owner" }, null)).toBe(true);
    expect(canViewVenueProfile({}, "anyone")).toBe(true);
  });
  it("hides a hidden venue from strangers and logged-out visitors", () => {
    expect(canViewVenueProfile(hidden, "stranger")).toBe(false);
    expect(canViewVenueProfile(hidden, null)).toBe(false);
  });
  it("shows a hidden venue to its owner and the named person", () => {
    expect(canViewVenueProfile(hidden, "owner")).toBe(true);
    expect(canViewVenueProfile(hidden, "taylor")).toBe(true);
  });
});
