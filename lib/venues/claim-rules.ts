// Pure rules for deciding whether a venue account really owns a venue listing.
// Kept free of database code so they can be tested on their own.
import { looseNameKey } from "./foursquare";
import { addressesConflict, sharesNameWord } from "./duplicates";
import { normalizeMatchKey } from "./matching";

// Email providers anyone can sign up for — an address at one of these says
// nothing about who owns a business.
const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "msn.com",
  "yahoo.com", "ymail.com", "aol.com", "icloud.com", "me.com", "mac.com", "proton.me",
  "protonmail.com", "comcast.net", "att.net", "verizon.net", "sbcglobal.net",
]);

export function emailDomain(email: string | null | undefined): string | null {
  const at = (email ?? "").trim().toLowerCase().lastIndexOf("@");
  if (at < 0) return null;
  const domain = (email as string).trim().toLowerCase().slice(at + 1);
  return domain.includes(".") ? domain : null;
}

// "https://www.Clementine.com/events" -> "clementine.com"
export function websiteDomain(website: string | null | undefined): string | null {
  const raw = (website ?? "").trim().toLowerCase();
  if (!raw) return null;
  try {
    const host = new URL(/^[a-z]+:\/\//.test(raw) ? raw : `https://${raw}`).hostname.replace(/^www\./, "");
    return host.includes(".") ? host : null;
  } catch {
    return null;
  }
}

// True when the account's login email is at the same domain as the venue's
// own website (a subdomain such as mail.clementine.com counts). Free email
// providers never count.
export function emailMatchesWebsite(email: string | null | undefined, websites: Array<string | null | undefined>): boolean {
  const mail = emailDomain(email);
  if (!mail || FREE_EMAIL_DOMAINS.has(mail)) return false;
  return websites.some((w) => {
    const site = websiteDomain(w);
    return !!site && (mail === site || mail.endsWith(`.${site}`) || site.endsWith(`.${mail}`));
  });
}

export interface ClaimableRow {
  name: string;
  city: string | null;
  address?: string | null;
}

// Does a pipeline entry look like the venue being claimed? Same exact name and
// city, or the same name once spelling differences are ignored ("Dillon's" vs
// "Dillons Bar & Grill") in the same city, as long as the street addresses
// don't clearly differ.
export function isLikelySameVenue(
  target: { name: string; city: string | null; address?: string | null },
  row: ClaimableRow
): boolean {
  if (normalizeMatchKey(target.name, target.city) === normalizeMatchKey(row.name, row.city)) return true;
  const sameCity = (target.city ?? "").trim().toLowerCase() === (row.city ?? "").trim().toLowerCase();
  if (!sameCity) return false;
  if (addressesConflict(target.address, row.address)) return false;
  const a = looseNameKey(target.name);
  const b = looseNameKey(row.name);
  if (a.length >= 4 && a === b) return true;
  return false;
}

// Looser test used only to suggest candidates for the person to pick from.
export function isSuggestedCandidate(typedName: string, row: ClaimableRow): boolean {
  return looseNameKey(typedName) === looseNameKey(row.name) || sharesNameWord(typedName, row.name);
}
