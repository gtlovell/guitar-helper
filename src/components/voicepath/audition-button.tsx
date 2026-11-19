import { Play, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import styles from "./voicepath.module.css";

type AuditionButtonProps = {
  label: string;
  muted: boolean;
  onPlay: () => void;
  playing?: boolean;
};

export function AuditionButton({ label, muted, onPlay, playing }: AuditionButtonProps) {
  return (
    <Button type="button" variant="outline" className={styles.compactButton} disabled={muted} onClick={onPlay}
      data-playing={playing || undefined}
    >
      {playing ? <Square aria-hidden="true" /> : <Play aria-hidden="true" />}
      {label}
    </Button>
  );
}
