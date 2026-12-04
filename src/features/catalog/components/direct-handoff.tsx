"use client";

import { useState, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Button, ButtonLink } from "@/components/ui/button";

// The Direct handoff — the only client island of the product page (sad §8, feature ADR-0004).
// The ready message is server-rendered as selectable text beside the brand's profile name, so it
// works without JavaScript and when the clipboard is refused. «Copy message» copies it and keeps
// the visitor on the page; «Write in Direct» tries to copy in the same tap and opens
// ig.me/m/<handle> on phones, the brand profile on desktop.

export type DirectHandoffProps = { message: string; handle: string; soldOut: boolean };

type CopyState = "idle" | "copied" | "refused";

const COARSE = "(pointer: coarse)";

function subscribe(onChange: () => void): () => void {
  const query = window.matchMedia(COARSE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** Phone-like device? The server render assumes a phone (most visitors come from Instagram). */
function usePhone(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(COARSE).matches,
    () => true,
  );
}

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function DirectHandoff({ message, handle, soldOut }: DirectHandoffProps) {
  const t = useTranslations("ProductPage.handoff");
  const phone = usePhone();
  const [state, setState] = useState<CopyState>("idle");

  const onCopy = async () => setState((await copy(message)) ? "copied" : "refused");
  const href = phone ? `https://ig.me/m/${handle}` : `https://www.instagram.com/${handle}/`;

  return (
    <section
      data-testid="direct-handoff"
      aria-labelledby="direct-handoff-heading"
      className="flex flex-col gap-3 rounded-lg border border-border bg-highlight p-4 text-highlight-foreground"
    >
      <h2 id="direct-handoff-heading" className="font-serif text-xl font-semibold text-primary">
        {soldOut ? t("headingSoldOut") : t("heading")}
      </h2>
      <p data-testid="profile" className="text-sm text-muted-foreground">
        {t("profile")}{" "}
        <a
          className="font-medium text-primary underline underline-offset-4"
          href={`https://www.instagram.com/${handle}/`}
        >
          @{handle}
        </a>
      </p>
      <p
        data-testid="ready-message"
        className="rounded-md border border-border bg-background p-3 text-sm whitespace-pre-wrap select-all [overflow-wrap:anywhere]"
      >
        {message}
      </p>
      <div className="flex flex-wrap gap-3">
        <ButtonLink
          href={href}
          target={phone ? undefined : "_blank"}
          rel="noopener noreferrer"
          onClick={() => void copy(message)}
        >
          {soldOut ? t("askSimilar") : t("write")}
        </ButtonLink>
        <Button variant="outline" onClick={onCopy}>
          {t("copy")}
        </Button>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-muted-foreground">
        {state === "copied" ? t("copied") : state === "refused" ? t("refused") : ""}
      </p>
    </section>
  );
}
