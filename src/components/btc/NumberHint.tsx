export function NumberHint({ text }: { text: string }) {
  // Always there, because screen readers only announce changes inside it
  return (
    <span className="btc-number-hint" role="status">
      {text}
    </span>
  );
}
