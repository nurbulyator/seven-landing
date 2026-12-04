import { ArrowUpRight } from "lucide-react";
import { Headline } from "./headline";

/** A `detail-content` pair: a labelled list on one side, an argument on the other. */
export type Block = {
  listTitle: string;
  list?: readonly string[];
  listText?: readonly string[];
  eyebrow: string;
  title: readonly [string, string];
  text: readonly string[];
};

/** Left column of a `detail-content` pair: a labelled list, or a short note. */
export function DetailList({ block }: { block: Block }) {
  return (
    <section>
      <p className="eyebrow">{block.listTitle}</p>
      {block.list && <ul>{block.list.map((item) => <li key={item}><ArrowUpRight size={15} strokeWidth={2} />{item}</li>)}</ul>}
      {block.listText?.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
    </section>
  );
}

/** Right column: the argument, with an optional outbound or internal action. */
export function DetailArgument({ block, children }: { block: Block; children?: React.ReactNode }) {
  return (
    <section>
      <p className="eyebrow">{block.eyebrow}</p>
      <h2><Headline text={block.title[0]} accent={block.title[1]} /></h2>
      {block.text.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      {children}
    </section>
  );
}

/** The two together, which is what most blocks need. */
export function DetailBlock({ block, secondary = false, children }: { block: Block; secondary?: boolean; children?: React.ReactNode }) {
  return (
    <section className={`detail-content section-shell${secondary ? " detail-content--secondary" : ""}`}>
      <DetailList block={block} />
      <DetailArgument block={block}>{children}</DetailArgument>
    </section>
  );
}

/**
 * A bare list of strings shown as the arrow-marked list the design system uses.
 *
 * Blank lines are dropped: a catalogue entry created in the CMS starts as a set
 * of empty fields, and an unfilled line should be absent rather than an empty
 * row with an arrow on it.
 */
export function ArrowList({ items }: { items: readonly string[] }) {
  const written = items.filter((item) => item.trim());
  return <ul>{written.map((item) => <li key={item}><ArrowUpRight size={15} strokeWidth={2} />{item}</li>)}</ul>;
}
