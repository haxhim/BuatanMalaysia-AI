import React from "react";
import { Pencil, Trash2 } from "lucide-react";

export function RecordActions({ row, edit, t, busy }) {
  return (
    <div className="bm-actions">
      <button type="button" onClick={() => edit(row)} disabled={busy}
        title={t("Edit")} aria-label={t("Edit") + " · " + row.title}><Pencil size={15} /></button>
      <button type="button" onClick={() => edit(row, true)} disabled={busy}
        title={t("Delete")} aria-label={t("Delete") + " · " + row.title}><Trash2 size={15} /></button>
    </div>
  );
}
