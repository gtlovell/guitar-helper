import { useId } from "react";
import type { ProgressionDiagnostic } from "@/lib/music/progression";
import styles from "./voicepath.module.css";

type ProgressionEditorProps = {
  draft: string;
  diagnostic: ProgressionDiagnostic | null;
  onEdit: (draft: string) => void;
};

export function ProgressionEditor({ draft, diagnostic, onEdit }: ProgressionEditorProps) {
  const inputId = useId();
  const helpId = `${inputId}-help`;
  const statusId = `${inputId}-status`;

  return (
    <div className={styles.chartEditor}>
      <label htmlFor={inputId}>Chord chart</label>
      <textarea
        id={inputId}
        rows={2}
        value={draft}
        spellCheck={false}
        autoCapitalize="none"
        autoComplete="off"
        aria-invalid={diagnostic ? true : undefined}
        aria-describedby={`${helpId} ${statusId}`}
        onChange={(event) => onEdit(event.target.value)}
      />
      <p id={helpId} className={styles.chartHelp}>
        Separate bars with <code>|</code>. Try <code>| Dm7 G7 | Cmaj7 |</code>.
      </p>
      <p id={statusId} className={styles.chartStatus} role="status">
        {diagnostic ? `${diagnostic.message} Showing the last valid chart.` : null}
      </p>
    </div>
  );
}
