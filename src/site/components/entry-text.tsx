import { parseBody } from "../cms-body";

/**
 * The main text of a CMS material, as the editor typed it into «Основной
 * текст»: a blank line starts a new paragraph, a single line break stays one.
 * Plain text only — nothing the editor writes is rendered as markup.
 */
export function entryParagraphs(body: unknown): string[][] {
  return parseBody(body).content
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.split("\n").map((line) => line.trim()).filter(Boolean))
    .filter((lines) => lines.length > 0);
}

export function EntryText({ body, className = "" }: { body: unknown; className?: string }) {
  const paragraphs = entryParagraphs(body);
  if (!paragraphs.length) return null;
  return (
    <div className={`entry-text ${className}`.trim()}>
      {paragraphs.map((lines, index) => (
        <p key={index}>{lines.map((line, position) => <span key={position}>{position > 0 && <br />}{line}</span>)}</p>
      ))}
    </div>
  );
}

/**
 * The text as a band of its own, under a direction or a solution. Nothing at
 * all when the material has no text — a stored body can hold only a card
 * picture, and an empty band would leave a gap on the page.
 */
export function EntryTextSection({ body }: { body: unknown }) {
  if (!entryParagraphs(body).length) return null;
  return <section className="section-shell entry-text-section"><EntryText body={body} /></section>;
}
