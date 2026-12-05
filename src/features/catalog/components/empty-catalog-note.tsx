import { profileUrl } from "@/lib/instagram";

// Shown instead of an empty list when no product is visible (spec §5 Catalog page): new items are
// coming, and a link to the brand's Instagram profile.

export type EmptyCatalogNoteProps = {
  text: string;
  linkLabel: string;
  instagramHandle: string;
};

export function EmptyCatalogNote({ text, linkLabel, instagramHandle }: EmptyCatalogNoteProps) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-sm bg-highlight p-8">
      <p className="font-serif text-2xl tracking-tight">{text}</p>
      <a
        href={profileUrl(instagramHandle)}
        className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4"
      >
        {linkLabel} @{instagramHandle}
      </a>
    </div>
  );
}
