import { useState } from "react";
import type { ChangeEvent } from "react";
import { isAmbiguousNumber, readNumber } from "../lib/btc.ts";

function isSameNumber(a: string, b: string): boolean {
  return Object.is(parseFloat(a), parseFloat(b));
}

/**
 * A number field that keeps the text as it was typed until it loses the focus,
 * because "1," can still become 1.5 or 1,500. The hint says what the text
 * counts as when that isn't obvious.
 */
export function useNumberInput(
  value: string,
  onChange: (value: string) => void,
) {
  const [draft, setDraft] = useState<string | null>(null);
  // An undo or another tab can change the value, and then the text is outdated
  const typed =
    draft !== null && isSameNumber(readNumber(draft), value) ? draft : null;

  let hint = "";
  if (typed !== null) {
    const number = readNumber(typed);
    if (number !== typed && number !== `0${typed}`) {
      hint = `Counts as ${number}.`;
      if (isAmbiguousNumber(typed)) {
        hint += ` For a decimal, type ${typed.replace(",", ".")}.`;
      }
    }
  }

  return {
    hint,
    inputProps: {
      type: "text",
      inputMode: "decimal" as const,
      value: typed ?? value,
      onChange: (e: ChangeEvent<HTMLInputElement>) => {
        const text = e.target.value.replace(/[^\d.,]/g, "");
        setDraft(text);
        onChange(readNumber(text));
      },
      onBlur: () => setDraft(null),
    },
  };
}
