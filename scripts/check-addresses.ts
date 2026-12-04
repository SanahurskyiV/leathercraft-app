import { execFileSync } from "node:child_process";
import { isVisible, parseProductFile } from "../src/lib/content/index";
import type { Reason } from "../src/lib/content/validate";

// Address guard (feature ADR-0003, AC-11): a product's page address is its file name, fixed at
// creation. Once a product has been published (some commit holds its file with `hidden` not
// true), its first published address belongs to it for good:
//   - renaming the published product's file stops the publication (shared links would break);
//   - giving a published address to a different product stops the publication.
// A product's identity across commits is its git lineage: added → modified / renamed → deleted,
// followed along the deployed branch (first parent). Hiding, showing, editing the title or the
// price never touch the address. A draft that was never visible may be renamed or recreated.
// If the history cannot be read in full, the guard fails closed.

const PRODUCTS_DIR = "content/products";

export type AddressCheckOptions = { cwd?: string };

function failClosed(detail: string): Reason[] {
  return [
    {
      product: "*",
      field: "slug",
      message: `Перевірку адрес не вдалося виконати: ${detail}. Публікацію зупинено, доки не буде доступна повна історія змін.`,
    },
  ];
}

function addressOf(file: string): string | undefined {
  const m = new RegExp(`^${PRODUCTS_DIR}/([^/]+)\\.json$`).exec(file);
  return m?.[1];
}

export function checkAddresses({ cwd = process.cwd() }: AddressCheckOptions = {}): Reason[] {
  const git = (...args: string[]) =>
    execFileSync("git", args, { cwd, stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 * 1024 * 1024 }).toString();

  try {
    if (git("rev-parse", "--is-inside-work-tree").trim() !== "true") return failClosed("це не git-репозиторій");
  } catch {
    return failClosed("історія змін (git) недоступна");
  }

  try {
    if (git("rev-parse", "--is-shallow-repository").trim() === "true") git("fetch", "--quiet", "--unshallow");
    if (git("rev-parse", "--is-shallow-repository").trim() === "true") return failClosed("історія змін неповна");
  } catch {
    return failClosed("не вдалося завантажити повну історію змін");
  }

  let log: string;
  try {
    // An empty repository (no HEAD) has no history to guard.
    git("rev-parse", "--verify", "--quiet", "HEAD");
  } catch {
    return [];
  }
  try {
    log = git(
      "log",
      "--reverse",
      "--first-parent",
      "--diff-merges=first-parent",
      "--name-status",
      "-M",
      "--format=%x00%H",
      "--",
      PRODUCTS_DIR,
    );
  } catch {
    return failClosed("не вдалося прочитати історію змін");
  }

  const lineageAt = new Map<string, number>(); // current address → lineage id
  const firstPublished = new Map<number, string>(); // lineage id → its first published address
  let nextLineage = 0;

  const markIfPublished = (commit: string, address: string, lineage: number) => {
    if (firstPublished.has(lineage)) return;
    try {
      const text = git("show", `${commit}:${PRODUCTS_DIR}/${address}.json`);
      if (isVisible(parseProductFile(text))) firstPublished.set(lineage, address);
    } catch {
      // A version that does not parse never reached the live site: the build would have failed.
    }
  };

  for (const chunk of log.split("\0").filter((c) => c.trim())) {
    const [commit, ...lines] = chunk.trim().split(/\r?\n/);
    for (const line of lines) {
      const [status, ...paths] = line.split("\t");
      if (!status) continue;
      const kind = status[0];
      if (kind === "R") {
        const from = addressOf(paths[0]);
        const to = addressOf(paths[1]);
        const lineage = (from !== undefined ? lineageAt.get(from) : undefined) ?? nextLineage++;
        if (from !== undefined) lineageAt.delete(from);
        if (to !== undefined) {
          lineageAt.set(to, lineage);
          markIfPublished(commit, to, lineage);
        }
        continue;
      }
      const address = addressOf(paths[0]);
      if (address === undefined) continue;
      if (kind === "D") {
        lineageAt.delete(address);
      } else if (kind === "A" || kind === "C" || !lineageAt.has(address)) {
        const lineage = nextLineage++;
        lineageAt.set(address, lineage);
        markIfPublished(commit, address, lineage);
      } else {
        markIfPublished(commit, address, lineageAt.get(address)!);
      }
    }
  }

  const reasons: Reason[] = [];
  const ownerOf = new Map<string, number>();
  for (const [lineage, address] of firstPublished) if (!ownerOf.has(address)) ownerOf.set(address, lineage);

  for (const [address, lineage] of lineageAt) {
    const published = firstPublished.get(lineage);
    if (published !== undefined && published !== address) {
      reasons.push({
        product: address,
        field: "slug",
        message: `Товар уже опублікований за адресою «${published}», тому його файл не можна перейменувати на «${address}»: старі посилання перестануть працювати. Поверніть назву файлу «${published}.json».`,
      });
      continue;
    }
    const owner = ownerOf.get(address);
    if (owner !== undefined && owner !== lineage) {
      reasons.push({
        product: address,
        field: "slug",
        message: `Адреса «${address}» уже належала іншому опублікованому товару і не може бути використана повторно. Виберіть нову адресу (назву файлу).`,
      });
    }
  }

  return reasons.sort((a, b) => a.product.localeCompare(b.product));
}
