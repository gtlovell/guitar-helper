import { Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import styles from "./voicepath.module.css";

type AuditionButtonProps = {
  label: string;
  muted: boolean;
  onPlay: () => void;
};

export function AuditionButton({ label, muted, onPlay }: AuditionButtonProps) {
  return (
    <Button type="button" variant="outline" className={styles.compactButton} disabled={muted} onClick={onPlay}>
      <Play aria-hidden="true" />
      {label}
    </Button>
  );
}
