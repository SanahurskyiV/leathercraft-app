import { Fragment, type ReactNode } from "react";

// The Markdown the owner writes in /admin for a text page, rendered at build time (no client
// code, no HTML string): headings (#, ##, ###), bullet lists ("- " or "* ", nested by two or more
// spaces), numbered lists ("1. "), paragraphs, **bold**, *italic* and [links](https://…).
// Anything else shows as plain text, so nothing the editor writes can break the page.

export type Inline = string | { bold: Inline[] } | { italic: Inline[] } | { link: string; text: Inline[] };
export type ListItem = { text: Inline[]; children?: List };
export type List = { ordered: boolean; items: ListItem[] };
export type Block = { heading: 2 | 3; text: Inline[] } | { paragraph: Inline[] } | { list: List };

const INLINE = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|\*(.+?)\*|_(.+?)_/;

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let rest = text;
  for (let m = INLINE.exec(rest); m; m = INLINE.exec(rest)) {
    if (m.index > 0) out.push(rest.slice(0, m.index));
    if (m[1] !== undefined) out.push({ bold: parseInline(m[1]) });
    else if (m[2] !== undefined) out.push({ link: m[3], text: parseInline(m[2]) });
    else out.push({ italic: parseInline(m[4] ?? m[5]) });
    rest = rest.slice(m.index + m[0].length);
  }
  if (rest) out.push(rest);
  return out;
}

const ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

/** The list that starts at `lines[start]`, and the index of the first line after it. */
function parseList(lines: string[], start: number): [List, number] {
  const indent = ITEM.exec(lines[start])![1].length;
  const list: List = { ordered: /\d/.test(ITEM.exec(lines[start])![2]), items: [] };
  let i = start;
  while (i < lines.length) {
    const m = ITEM.exec(lines[i]);
    if (!m) break;
    if (m[1].length > indent) {
      const [children, next] = parseList(lines, i);
      const last = list.items.at(-1);
      if (last) last.children = children;
      else list.items.push({ text: [], children });
      i = next;
    } else if (m[1].length < indent) break;
    else {
      list.items.push({ text: parseInline(m[3].trim()) });
      i++;
    }
  }
  return [list, i];
}

export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") {
      i++;
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line.trim());
    if (heading) {
      blocks.push({ heading: heading[1].length <= 2 ? 2 : 3, text: parseInline(heading[2].trim()) });
      i++;
    } else if (ITEM.test(line)) {
      const [list, next] = parseList(lines, i);
      blocks.push({ list });
      i = next;
    } else {
      const para: string[] = [];
      while (i < lines.length && lines[i].trim() !== "" && !/^#{1,6}\s/.test(lines[i].trim()) && !ITEM.test(lines[i])) {
        para.push(lines[i].trim());
        i++;
      }
      blocks.push({ paragraph: parseInline(para.join(" ")) });
    }
  }
  return blocks;
}

function InlineText({ parts }: { parts: Inline[] }) {
  return parts.map((part, i) => {
    if (typeof part === "string") return <Fragment key={i}>{part}</Fragment>;
    if ("bold" in part)
      return (
        <strong key={i} className="font-semibold text-foreground">
          <InlineText parts={part.bold} />
        </strong>
      );
    if ("italic" in part)
      return (
        <em key={i}>
          <InlineText parts={part.italic} />
        </em>
      );
    return (
      <a key={i} href={part.link} className="text-accent underline underline-offset-4 hover:no-underline">
        <InlineText parts={part.text} />
      </a>
    );
  });
}

function MarkdownList({ list }: { list: List }): ReactNode {
  const Tag = list.ordered ? "ol" : "ul";
  return (
    <Tag className={`flex flex-col gap-2 pl-5 ${list.ordered ? "list-decimal" : "list-disc"} marker:text-accent`}>
      {list.items.map((item, i) => (
        <li key={i} className="pl-1">
          <InlineText parts={item.text} />
          {item.children && (
            <div className="mt-2">
              <MarkdownList list={item.children} />
            </div>
          )}
        </li>
      ))}
    </Tag>
  );
}

export function Markdown({ source }: { source: string }) {
  return (
    <div className="flex flex-col gap-5 leading-relaxed text-muted-foreground">
      {parseMarkdown(source).map((block, i) => {
        if ("heading" in block) {
          const Tag = block.heading === 2 ? "h2" : "h3";
          return (
            <Tag
              key={i}
              className={`font-serif font-medium tracking-tight text-accent first:mt-0 ${block.heading === 2 ? "mt-6 text-2xl md:text-3xl" : "mt-3 text-xl"}`}
            >
              <InlineText parts={block.text} />
            </Tag>
          );
        }
        if ("list" in block) return <MarkdownList key={i} list={block.list} />;
        return (
          <p key={i}>
            <InlineText parts={block.paragraph} />
          </p>
        );
      })}
    </div>
  );
}
