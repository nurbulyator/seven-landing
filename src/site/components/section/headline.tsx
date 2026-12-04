import { Fragment } from "react";

/**
 * Headings in this section are stored as two strings: the plain part, in which
 * `\n` marks a line break, and the accent the design system outlines with
 * `<em>`. Keeping the split in the dictionaries lets every language choose
 * where its own heading breaks.
 */
export function Headline({ text, accent }: { text: string; accent: string }) {
  return (
    <>
      {text.split("\n").map((line, index) => (
        <Fragment key={`${index}-${line}`}>{index > 0 && <br />}{line}</Fragment>
      ))}
      <em>{accent}</em>
    </>
  );
}

/** The same, with the accent always starting a new line — used by page titles. */
export function StackedTitle({ text, accent }: { text: string; accent: string }) {
  return <>{text}<br /><em>{accent}</em></>;
}
