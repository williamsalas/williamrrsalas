/** For words like "golden" or "fall" when they start a sentence or label. */
export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
