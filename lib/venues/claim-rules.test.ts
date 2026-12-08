import { describe, it, expect } from "vitest";
import { emailDomain, websiteDomain, emailMatchesWebsite, isLikelySameVenue, isSuggestedCandidate } from "./claim-rules";

describe("domains", () => {
  it("reads email and website domains", () => {
    expect(emailDomain("Booking@Clementine.com")).toBe("clementine.com");
    expect(emailDomain("nope")).toBeNull();
    expect(websiteDomain("https://www.Clementine.com/events")).toBe("clementine.com");
    expect(websiteDomain("clementine.com")).toBe("clementine.com");
    expect(websiteDomain("")).toBeNull();
  });
});

describe("emailMatchesWebsite", () => {
  it("matches the same domain, including www and subdomains", () => {
    expect(emailMatchesWebsite("jo@clementine.com", ["https://www.clementine.com"])).toBe(true);
    expect(emailMatchesWebsite("jo@mail.clementine.com", ["https://clementine.com"])).toBe(true);
  });
  it("never matches a free email provider, even if the website is that provider", () => {
    expect(emailMatchesWebsite("jo@gmail.com", ["https://gmail.com"])).toBe(false);
  });
  it("does not match a different or lookalike domain", () => {
    expect(emailMatchesWebsite("jo@clementine.com", ["https://otherbar.com"])).toBe(false);
    expect(emailMatchesWebsite("jo@notclementine.com", ["https://clementine.com"])).toBe(false);
    expect(emailMatchesWebsite("jo@clementine.com", [null, ""])).toBe(false);
  });
});

describe("isLikelySameVenue", () => {
  it("matches exact name and city", () => {
    expect(isLikelySameVenue({ name: "Clementine", city: "Newberg" }, { name: "clementine", city: "newberg" })).toBe(true);
  });
  it("matches spelling variants in the same city", () => {
    expect(isLikelySameVenue({ name: "Dillon's", city: "Salem" }, { name: "Dillons Bar & Grill", city: "Salem" })).toBe(true);
  });
  it("does not match across cities or clearly different addresses", () => {
    expect(isLikelySameVenue({ name: "Dillon's", city: "Salem" }, { name: "Dillons Bar & Grill", city: "Portland" })).toBe(false);
    expect(
      isLikelySameVenue(
        { name: "Fox Farm", city: "Newberg", address: "100 Main St" },
        { name: "Fox Farm Wine Bar", city: "Newberg", address: "200 Oak Ave" }
      )
    ).toBe(false);
  });
});

describe("isSuggestedCandidate", () => {
  it("suggests names sharing a distinctive word", () => {
    expect(isSuggestedCandidate("Dillon's", { name: "Dillons Bar & Grill", city: null })).toBe(true);
    expect(isSuggestedCandidate("Clementine", { name: "Clementine Lounge", city: null })).toBe(true);
    expect(isSuggestedCandidate("Clementine", { name: "Totally Different", city: null })).toBe(false);
  });
});
