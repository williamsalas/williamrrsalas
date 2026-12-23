import { useEffect } from "react";

const VISIBLE_MS = 10_000;

interface UndoBarProps {
  message: string;
  onUndo: () => void;
  onDismiss: () => void;
}

export function UndoBar({ message, onUndo, onDismiss }: UndoBarProps) {
  useEffect(() => {
    const id = setTimeout(onDismiss, VISIBLE_MS);
    return () => clearTimeout(id);
  }, [onDismiss]);

  return (
    <div className="btc-undo" role="status">
      {message}
      <button className="btc-undo-btn" onClick={onUndo} type="button">
        Undo
      </button>
    </div>
  );
}
