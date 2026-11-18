import { PROGRESSION_EXAMPLES, type ProgressionExample } from "@/lib/music/progression-examples";
import styles from "./voicepath.module.css";

export function ExamplePicker({ onLoad }: { onLoad: (example: ProgressionExample) => void }) {
  return (
    <label className={styles.examplePicker}>
      <span>Load example</span>
      <select className={styles.fretSelect} value="" onChange={(event) => {
        const example = PROGRESSION_EXAMPLES.find(({ id }) => id === event.currentTarget.value);
        if (example) onLoad(example);
      }}>
        <option value="" disabled>Choose a progression</option>
        {PROGRESSION_EXAMPLES.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
  );
}
