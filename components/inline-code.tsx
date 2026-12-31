import { Fragment } from "react";

/** Renders text with `backtick` spans as <code>. */
export function InlineCode({ text }: { text: string }) {
  const parts = text.split("`");
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <code key={i} className="num rounded-[4px] border bg-secondary px-1.5 py-px text-[0.85em] text-foreground">
            {part}
          </code>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        )
      )}
    </>
  );
}
