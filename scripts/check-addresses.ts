import { execFileSync } from "node:child_process";
import { parseRawFile, type RawFile } from "../src/lib/content/index";
import { publishedCategories } from "../src/lib/content/listing";
import { categorySchema } from "../src/lib/content/schema";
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
//
// Categories (catalog-browsing ADR-0003, AC-10/AC-11) follow the same lineage rules with one
// difference: a category is published at the first deployable commit in which a visible product
// points to it (publishedCategories over that commit's files). From then on its file name is
// frozen. Another category at a first-published address stops the publication only while it
// holds a visible product: an empty or all-hidden category never stops a publication. Renaming
// the category's title never touches its address.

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

/** One kind of addressed content (products or categories): lineages and first published addresses. */
type Lineages = {
  dir: string;
  lineageAt: Map<string, number>; // current address → lineage id
  firstPublished: Map<number, string>; // lineage id → its first published address
  deleted: Map<string, Map<string, number[]>>; // address → deleted blob → the lineages that held it (review R1)
};

const lineages = (dir: string): Lineages => ({
  dir,
  lineageAt: new Map(),
  firstPublished: new Map(),
  deleted: new Map(),
});

const addressIn = (kind: Lineages, file: string) => fileIn(kind.dir, file)?.replace(/\.json$/, "");

const PRODUCT_MESSAGES = {
  label: (address: string) => address,
  renamed: (published: string, address: string) =>
    `Товар уже опублікований за адресою «${published}», тому його файл не можна перейменувати на «${address}»: старі посилання перестануть працювати. Поверніть назву файлу «${published}.json».`,
  reused: (address: string) =>
    `Адреса «${address}» уже належала іншому опублікованому товару і не може бути використана повторно. Виберіть нову адресу (назву файлу).`,
};

const CATEGORY_RULE =
  "Адреса категорії ніколи не змінюється після її першої публікації і не передається іншій категорії.";
const CATEGORY_MESSAGES = {
  label: (address: string) => `category:${address}`,
  renamed: (published: string, address: string) =>
    `${CATEGORY_RULE} Категорію вже опубліковано за адресою «${published}», тому її файл не можна перейменувати на «${address}»: старі посилання перестануть працювати. Поверніть назву файлу «${published}.json».`,
  reused: (address: string) =>
    `${CATEGORY_RULE} Адреса «${address}» уже належала іншій опублікованій категорії. Виберіть для нової категорії іншу адресу (назву файлу).`,
};

/**
 * The address rules over one state of the branch: lineage per address + first published addresses.
 * `reuseCounts` says whether another lineage at a published address stops the publication (for
 * categories: only while it holds a visible product).
 */
function addressReasons(
  lineageAt: Map<string, number>,
  firstPublished: Map<number, string>,
  messages: typeof PRODUCT_MESSAGES,
  reuseCounts: (address: string) => boolean = () => true,
): Reason[] {
  const reasons: Reason[] = [];
  const ownerOf = new Map<string, number>();
  for (const [lineage, address] of firstPublished) if (!ownerOf.has(address)) ownerOf.set(address, lineage);

  for (const [address, lineage] of lineageAt) {
    const published = firstPublished.get(lineage);
    if (published !== undefined && published !== address) {
      reasons.push({ product: messages.label(address), field: "slug", message: messages.renamed(published, address) });
      continue;
    }
    const owner = ownerOf.get(address);
    if (owner !== undefined && owner !== lineage && reuseCounts(address)) {
      reasons.push({ product: messages.label(address), field: "slug", message: messages.reused(address) });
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

  const products = lineages(PRODUCTS_DIR);
  const categories = lineages(CATEGORIES_DIR);
  const kinds = [products, categories];
  const kindOf = (file: string) => kinds.find((k) => addressIn(k, file) !== undefined);
  let nextLineage = 0;
  /** Categories holding a visible product in the latest commit walked (the current state). */
  let categoriesInUse = new Set<string>();

  const blobAt = (rev: string, kind: Lineages, address: string) =>
    git("rev-parse", `${rev}:${kind.dir}/${address}.json`).trim();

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
  const lineageForAdded = (kind: Lineages, commit: string, address: string): number => {
    const candidates = kind.deleted.get(address)?.get(blobAt(commit, kind, address));
    if (!candidates || candidates.length === 0) return nextLineage++;
    return candidates.find((l) => kind.firstPublished.get(l) === address) ?? candidates[candidates.length - 1];
  };

  const productReasons = (firstPublished: Map<number, string>) =>
    addressReasons(products.lineageAt, firstPublished, PRODUCT_MESSAGES);
  const categoryReasons = (firstPublished: Map<number, string>, inUse: Set<string>) =>
    addressReasons(categories.lineageAt, firstPublished, CATEGORY_MESSAGES, (address) => inUse.has(address));

  /**
   * If this commit would have gone live — the whole catalog passes the publication rules and the
   * address rules hold — every visible product in it is published at its current address, and so
   * is every category a visible product points to.
   */
  const recordDeploy = (commit: string) => {
    const productFiles: RawFile[] = [];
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
        productFiles.push(parseRawFile(product, textOf(blob)));
        blobs.set(product.replace(/\.json$/, ""), blob);
      } else if (category !== undefined) {
        categoryFiles.push(parseRawFile(category, textOf(blob)));
      } else if (file === SITE_FILE) {
        site = parseRawFile("site.json", textOf(blob));
      }
    }

    const refs = productFiles.map(({ data }) => {
      const d = (typeof data === "object" && data !== null ? data : {}) as { category?: unknown; hidden?: unknown };
      return { category: typeof d.category === "string" ? d.category : undefined, hidden: d.hidden === true };
    });
    categoriesInUse = new Set(refs.filter((r) => !r.hidden && r.category).map((r) => r.category!));

    if (checkCatalogFiles({ products: productFiles, categoryFiles, site }).length > 0) return;

    const tentativeProducts = new Map(products.firstPublished);
    for (const [address, lineage] of products.lineageAt) {
      if (tentativeProducts.has(lineage)) continue;
      const blob = blobs.get(address);
      if (blob === undefined) continue;
      const data = parseRawFile(address, textOf(blob)).data as { hidden?: unknown } | undefined;
      if (data?.hidden !== true) tentativeProducts.set(lineage, address);
    }

    const validCategories = categoryFiles.flatMap(({ data }) => {
      const parsed = categorySchema.safeParse(data);
      return parsed.success ? [parsed.data] : [];
    });
    const published = new Set(publishedCategories(validCategories, refs).map((c) => c.slug));
    const tentativeCategories = new Map(categories.firstPublished);
    for (const [address, lineage] of categories.lineageAt) {
      if (!tentativeCategories.has(lineage) && published.has(address)) tentativeCategories.set(lineage, address);
    }

    if (productReasons(tentativeProducts).length > 0) return;
    if (categoryReasons(tentativeCategories, categoriesInUse).length > 0) return;
    for (const [lineage, address] of tentativeProducts) products.firstPublished.set(lineage, address);
    for (const [lineage, address] of tentativeCategories) categories.firstPublished.set(lineage, address);
  };

  try {
    for (const chunk of log.split("\0").filter((c) => c.trim())) {
      const [commit, ...lines] = chunk.trim().split(/\r?\n/);
      for (const line of lines) {
        const [status, ...paths] = line.split("\t");
        if (!status) continue;
        const kindChar = status[0];
        if (kindChar === "R") {
          const fromKind = kindOf(paths[0]);
          const toKind = kindOf(paths[1]);
          const from = fromKind && addressIn(fromKind, paths[0]);
          const to = toKind && addressIn(toKind, paths[1]);
          const lineage =
            (fromKind && fromKind === toKind && from !== undefined ? fromKind.lineageAt.get(from) : undefined) ??
            nextLineage++;
          if (fromKind && from !== undefined) fromKind.lineageAt.delete(from);
          if (toKind && to !== undefined) toKind.lineageAt.set(to, lineage);
          continue;
        }
        const kind = kindOf(paths[0]);
        const address = kind && addressIn(kind, paths[0]);
        if (!kind || address === undefined) continue;
        if (kindChar === "D") {
          const lineage = kind.lineageAt.get(address);
          if (lineage !== undefined) {
            const versions = kind.deleted.get(address) ?? new Map<string, number[]>();
            const blob = blobAt(`${commit}^`, kind, address);
            versions.set(blob, [...(versions.get(blob) ?? []).filter((l) => l !== lineage), lineage]);
            kind.deleted.set(address, versions);
          }
          kind.lineageAt.delete(address);
        } else if (kindChar === "A" || kindChar === "C" || !kind.lineageAt.has(address)) {
          kind.lineageAt.set(address, lineageForAdded(kind, commit, address));
        }
      }
      recordDeploy(commit);
    }
  } catch {
    // Git errors are not swallowed anywhere above: the guard fails closed (ADR-0003).
    return failClosed("не вдалося прочитати версію товару з історії змін");
  }

  return [
    ...productReasons(products.firstPublished),
    ...categoryReasons(categories.firstPublished, categoriesInUse),
  ].sort((a, b) => a.product.localeCompare(b.product));
}
