import { Markdown } from "./markdown";

// A text page linked from the footer (delivery and payment, about me): its title and the owner's
// Markdown text from /admin, in one readable column.

export type TextPageProps = { title: string; body: string };

export function TextPage({ title, body }: TextPageProps) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-5 py-12 md:gap-10 md:px-8 md:py-20">
      <h1 className="text-center font-serif text-4xl font-medium tracking-tight break-words text-accent md:text-6xl">
        {title}
      </h1>
      <Markdown source={body} />
    </main>
  );
}
