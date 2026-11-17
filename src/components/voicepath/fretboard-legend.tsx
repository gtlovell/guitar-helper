import { type ChordAnalysis, type ChordTransition, findCommonTones } from "@/lib/music/chord";
import styles from "./voicepath.module.css";

function ChordToneRow({ chord, layer }: { chord: ChordAnalysis; layer: "current" | "upcoming" }) {
  const label = layer === "current" ? "Current" : "Next";

  return (
    <div className={styles.chordToneSummary} data-layer={layer}>
      <span className={styles.legendLabel}>
        <span className={styles.legendMarker} data-layer={layer} aria-hidden="true" />
        {label} · {chord.symbol}
      </span>
      <ul aria-label={`${label} chord tones for ${chord.symbol}`}>
        {chord.tones.map((tone) => (
          <li key={tone.degree} data-tone={tone.degree}>
            <strong>{tone.name}</strong>
            <span>{tone.degree === "1" ? tone.label : tone.degree.replace("b", "♭")}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function FretboardLegend({ transition }: { transition: ChordTransition }) {
  const { current, upcoming } = transition;
  const shared = current && upcoming && findCommonTones(current, upcoming).length > 0;

  return (
    <div className={styles.fretboardLegend}>
      {current ? <ChordToneRow chord={current} layer="current" /> : null}
      {upcoming ? <ChordToneRow chord={upcoming} layer="upcoming" /> : null}
      {shared ? (
        <span className={styles.legendLabel}>
          <span className={styles.legendMarker} data-layer="shared" aria-hidden="true" />
          Shared
        </span>
      ) : null}
    </div>
  );
}
