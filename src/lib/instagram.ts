// The one place that formats Instagram URLs from the handle in the site settings (visual-identity
// AC-07): the header, the footer and the Direct handoff all link through these.

/** The brand's Instagram profile page. */
export function profileUrl(handle: string): string {
  return `https://www.instagram.com/${handle}/`;
}

/** A Direct conversation with the brand (opens the Instagram app on phones). */
export function directUrl(handle: string): string {
  return `https://ig.me/m/${handle}`;
}
