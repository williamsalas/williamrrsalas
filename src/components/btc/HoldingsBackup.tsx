import { memo, useRef, useState } from "react";
import { createBackup, parseBackup } from "../../lib/btc-storage.ts";
import type { Holdings } from "../../lib/types.ts";

interface HoldingsBackupProps {
  holdings: Holdings;
  onRestore: (holdings: Holdings) => void;
}

export const HoldingsBackup = memo(function HoldingsBackup({
  holdings,
  onRestore,
}: HoldingsBackupProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  const handleDownload = () => {
    const url = URL.createObjectURL(
      new Blob([createBackup(holdings)], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `btc-holdings-${new Date().toLocaleDateString("en-CA")}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    const restored = parseBackup(await file.text().catch(() => ""));
    // Without this, picking the same file again does nothing
    input.value = "";
    setError(restored ? "" : "That file isn't a backup from this page.");
    if (restored) onRestore(restored);
  };

  return (
    <div className="btc-backup">
      <p className="btc-backup-text">
        Your holdings are saved only in this browser, and clearing its data
        deletes them.
      </p>
      <div className="btc-backup-actions">
        <button className="btc-backup-btn" onClick={handleDownload}>
          Download a backup
        </button>
        <button
          className="btc-backup-btn"
          onClick={() => fileRef.current?.click()}
        >
          Restore a backup
        </button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        onChange={handleFile}
        aria-label="Backup file"
        hidden
      />
      {error && (
        <p className="btc-backup-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
});
