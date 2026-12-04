import { execFileSync } from "node:child_process";
import { parseRawFile, type RawFile } from "../src/lib/content/index";
import { checkCatalogFiles, type Reason } from "../src/lib/content/validate";

// Address guard (feature ADR-0003, AC-11): a product's page address is its file name, fixed at
// creation. Once a product has been published, its first published address belongs to it for good:
//   - renaming the published product's file stops the publication (shared links would break);
//   - giving a published address to a different product stops the publication.
// "Published" means a commit on the deployed branch would have gone live with the product visible:
// the whole catalog in that commit — products, categories and content/site.json — passes the
// publication rules, and the address rules hold too (reviews F3, R2). A commit the gate stopped,
// for any file, publishes nothing.
// A product's identity across commits is its git lineage: added → modified / renamed → deleted,
// followed along the deployed branch (first parent). Hiding, showing, editing the title or the
// price never touch the address. A draft that was never published may be renamed or recreated,
// and a deleted product restored with the content of any of its deleted versions (re-add or git
// revert) is the same product (reviews F2, R1). If the history cannot be read in full, the guard
// fails closed.

const CONTENT_DIR = "content";
const PRODUCTS_DIR = `${CONTENT_DIR}/products`;
const CATEGORIES_DIR = `${CONTENT_DIR}/categories`;
const SITE_FILE = `${CONTENT_DIR}/site.json`;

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

function fileIn(dir: string, file: string): string | undefined {
  const prefix = `${dir}/`;
  if (!file.startsWith(prefix)) return undefined;
  const name = file.slice(prefix.length);
  return /^[^/]+\.json$/.test(name) ? name : undefined;
}

function addressOf(file: string): string | undefined {
  return fileIn(PRODUCTS_DIR, file)?.replace(/\.json$/, "");
}

/** The address rules over one state of the branch: lineage per address + first published addresses. */
function addressReasons(lineageAt: Map<string, number>, firstPublished: Map<number, string>): Reason[] {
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
    // Every commit that touches content/, so a commit that only fixes a category or the site
    // settings — and so lets the catalog go live — is visited too (review R2).
    log = git(
      "log",
      "--reverse",
      "--first-parent",
      "--diff-merges=first-parent",
      "--name-status",
      "-M",
      "--format=%x00%H",
      "--",
      CONTENT_DIR,
    );
  } catch {
    return failClosed("не вдалося прочитати історію змін");
  }

  const lineageAt = new Map<string, number>(); // current address → lineage id
  const firstPublished = new Map<number, string>(); // lineage id → its first published address
  let nextLineage = 0;

  // address → every deleted version there: blob → the lineages that held it (review R1).
  const deleted = new Map<string, Map<string, number[]>>();
  const path = (address: string) => `${PRODUCTS_DIR}/${address}.json`;
  const blobAt = (rev: string, address: string) => git("rev-parse", `${rev}:${path(address)}`).trim();

  const texts = new Map<string, string>(); // blob → file text
  const textOf = (blob: string) => {
    let text = texts.get(blob);
    if (text === undefined) {
      text = git("cat-file", "-p", blob);
      texts.set(blob, text);
    }
    return text;
  };

  /** A re-added file with the content of any deleted version at that address is a restore. */
  const lineageForAdded = (commit: string, address: string): number => {
    const candidates = deleted.get(address)?.get(blobAt(commit, address));
    if (!candidates || candidates.length === 0) return nextLineage++;
    return candidates.find((l) => firstPublished.get(l) === address) ?? candidates[candidates.length - 1];
  };

  /**
   * If this commit would have gone live — the whole catalog passes the publication rules and the
   * address rules hold — every visible product in it is published at its current address.
   */
  const recordDeploy = (commit: string) => {
    const products: RawFile[] = [];
    const categoryFiles: RawFile[] = [];
    let site: RawFile | null = null;
    const blobs = new Map<string, string>(); // product address → blob
    const tree = git("ls-tree", "-r", "-z", commit, "--", PRODUCTS_DIR, CATEGORIES_DIR, SITE_FILE);
    for (const entry of tree.split("\0")) {
      if (!entry) continue;
      const tab = entry.indexOf("\t");
      const [, type, blob] = entry.slice(0, tab).split(" ");
      const file = entry.slice(tab + 1);
      if (type !== "blob") continue;
      const product = fileIn(PRODUCTS_DIR, file);
      const category = fileIn(CATEGORIES_DIR, file);
      if (product !== undefined) {
        products.push(parseRawFile(product, textOf(blob)));
        blobs.set(product.replace(/\.json$/, ""), blob);
      } else if (category !== undefined) {
        categoryFiles.push(parseRawFile(category, textOf(blob)));
      } else if (file === SITE_FILE) {
        site = parseRawFile("site.json", textOf(blob));
      }
    }
    if (checkCatalogFiles({ products, categoryFiles, site }).length > 0) return;

    const tentative = new Map(firstPublished);
    for (const [address, lineage] of lineageAt) {
      if (tentative.has(lineage)) continue;
      const blob = blobs.get(address);
      if (blob === undefined) continue;
      const data = parseRawFile(address, textOf(blob)).data as { hidden?: unknown } | undefined;
      if (data?.hidden !== true) tentative.set(lineage, address);
    }
    if (addressReasons(lineageAt, tentative).length > 0) return;
    for (const [lineage, address] of tentative) firstPublished.set(lineage, address);
  };

  try {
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
          if (to !== undefined) lineageAt.set(to, lineage);
          continue;
        }
        const address = addressOf(paths[0]);
        if (address === undefined) continue;
        if (kind === "D") {
          const lineage = lineageAt.get(address);
          if (lineage !== undefined) {
            const versions = deleted.get(address) ?? new Map<string, number[]>();
            const blob = blobAt(`${commit}^`, address);
            versions.set(blob, [...(versions.get(blob) ?? []).filter((l) => l !== lineage), lineage]);
            deleted.set(address, versions);
          }
          lineageAt.delete(address);
        } else if (kind === "A" || kind === "C" || !lineageAt.has(address)) {
          lineageAt.set(address, lineageForAdded(commit, address));
        }
      }
      recordDeploy(commit);
    }
  } catch {
    // Git errors are not swallowed anywhere above: the guard fails closed (ADR-0003).
    return failClosed("не вдалося прочитати версію товару з історії змін");
  }

  return addressReasons(lineageAt, firstPublished);
}
