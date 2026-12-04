import { Headline } from "./headline";
import { CheckList, ListCard, Split, TextCard } from "./ui";

/** A pair of cards: a labelled list on one side, an argument on the other. */
export type Block = {
  listTitle: string;
  list?: readonly string[];
  listText?: readonly string[];
  eyebrow: string;
  title: readonly [string, string];
  text: readonly string[];
};

/** The list card of a pair: a labelled list, or a short note. */
export function DetailList({ block }: { block: Block }) {
  return (
    <ListCard eyebrow={block.listTitle}>
      {block.list && <CheckList items={block.list} />}
      {block.listText?.map((paragraph) => <p key={paragraph} className="mt-5 text-[1.05rem] leading-relaxed text-fg/75">{paragraph}</p>)}
    </ListCard>
  );
}

/** The argument card, with an optional outbound or internal action. */
export function DetailArgument({ block, children }: { block: Block; children?: React.ReactNode }) {
  return (
    <TextCard eyebrow={block.eyebrow} title={<Headline text={block.title[0]} accent={block.title[1]} />}>
      {block.text.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      {children && <div className="pt-4">{children}</div>}
    </TextCard>
  );
}

/** The two together, which is what most blocks need. */
export function DetailBlock({ block, children }: { block: Block; secondary?: boolean; children?: React.ReactNode }) {
  return (
    <Split>
      <DetailList block={block} />
      <DetailArgument block={block}>{children}</DetailArgument>
    </Split>
  );
}

/** A bare list of strings with the design's arrow marks; blank lines are dropped. */
export function ArrowList({ items }: { items: readonly string[] }) {
  return <CheckList items={items} />;
}
