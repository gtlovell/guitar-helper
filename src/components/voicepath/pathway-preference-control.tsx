import type { PathwayPreference } from "@/lib/music/pathway";
import styles from "./voicepath.module.css";

const preferences = {
  balanced: { label: "Balanced", description: "Weighs chord role and pitch movement." },
  smooth: { label: "Smooth", description: "Favors short moves and easy fingerings." },
  harmonicColor: { label: "Harmonic color", description: "Favors thirds, sevenths, and dominant resolutions." },
} satisfies Record<PathwayPreference, { label: string; description: string }>;

const modes = Object.keys(preferences) as PathwayPreference[];

export function PathwayPreferenceControl({ preference, onChange }: {
  preference: PathwayPreference;
  onChange: (preference: PathwayPreference) => void;
}) {
  return (
    <div className={styles.pathwayPreference}>
      <label>Ranking preference <select value={preference} aria-describedby="preference-description" onChange={(event) => {
        const mode = modes.find((mode) => mode === event.currentTarget.value);
        if (mode) onChange(mode);
      }}>
        {modes.map((mode) => <option key={mode} value={mode}>{preferences[mode].label}</option>)}
      </select></label>
      <p id="preference-description">{preferences[preference].description}</p>
    </div>
  );
}
