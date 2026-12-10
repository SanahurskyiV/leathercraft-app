import { profileUrl } from "./instagram";

// The brand's social profiles, in the order the footer shows them. Instagram is required (every
// purchase goes through it); Threads and TikTok appear only when the site settings name them.

export type SocialNetwork = "instagram" | "threads" | "tiktok";

export type SocialProfile = { network: SocialNetwork; name: string; handle: string; href: string };

export function threadsUrl(handle: string): string {
  return `https://www.threads.com/@${handle}`;
}

export function tiktokUrl(handle: string): string {
  return `https://www.tiktok.com/@${handle}`;
}

export function socialProfiles(s: {
  instagramHandle: string;
  threadsHandle?: string;
  tiktokHandle?: string;
}): SocialProfile[] {
  const list: SocialProfile[] = [
    { network: "instagram", name: "Instagram", handle: s.instagramHandle, href: profileUrl(s.instagramHandle) },
  ];
  if (s.threadsHandle) {
    list.push({ network: "threads", name: "Threads", handle: s.threadsHandle, href: threadsUrl(s.threadsHandle) });
  }
  if (s.tiktokHandle) {
    list.push({ network: "tiktok", name: "TikTok", handle: s.tiktokHandle, href: tiktokUrl(s.tiktokHandle) });
  }
  return list;
}
