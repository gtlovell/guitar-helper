# Guitar Fretboard Visualizer — Product Spec

Working name: VoicePath | Interactive music theory and guitar composition tool

## 1. Product concept

A web app that shows guitarists how notes connect as chords change. Instead of displaying every note in a scale or chord, it highlights where each note wants to move, which tones are worth targeting, and why those choices work musically.

The core idea is to make voice leading visible, playable, and easy to experiment with.

For example, given:

`Cmaj7 → Am7 → Dm7 → G7 → Cmaj7`

The app should show a guitarist that they can move from one chord to the next without jumping around the fretboard. Some notes stay the same, others move one or two frets, and certain notes create tension that resolves when the harmony changes.

### What makes it different

Most fretboard tools answer:

Where can I play this scale or chord?

This tool answers:

What should I play next, where can I play it, and why does it work?

It should serve intermediate guitarists working on improvisation, melodic phrasing, chord embellishment, and songwriting—not primarily beginners memorizing notes.

## 2. Main interface

I'd build it around four main areas on a single screen.

VoicePath

Standard tuning

12 frets

CHORD PROGRESSION

Cmaj7

1

Am7

2

Dm7

3

G7

4

Cmaj7

5

Fretboard

Concept preview

Root

Chord tone

Next target

Voice-leading explanation

Cmaj7 → Am7: C and E are shared chord tones. B can move down a whole step to A, while G can remain as the seventh of Am7.

Tempo 90 BPM · 4/4

Conceptual layout, not a functional prototype. The actual fretboard should support 0–24 frets, six strings, and dynamic note positions.

### Area A — Chord progression editor

Users can enter a progression with a simple input such as:

`| Cmaj7 | Am7 | Dm7 G7 | Cmaj7 |`

V1 uses 4/4. Separate measures with `|` and chords within a measure with whitespace. The opening and closing bar lines are optional. One chord gets four beats, two get two beats each, three get two beats followed by one beat each, and four get one beat each. For example, `| Dm7 G7 |` gives Dm7 and G7 two beats each. Chord events carry their resulting duration for playback.

Support roots A–G with an optional sharp or flat (ASCII or Unicode) and the suffixes for major (`C`), minor (`Cm`), dominant seventh (`C7`), major seventh (`Cmaj7`), and minor seventh (`Cm7`). Use those forms in the examples. Show an inline error identifying the unsupported symbol or invalid measure, with a supported example. Keep the last valid progression available for playback and inspection while the user fixes the draft.

Selecting a chord makes it active, highlights its tones, and shows the movements into the next chord. The last chord remains inspectable on its own.

### Area B — Interactive fretboard

This is the central feature.

Users should be able to click notes, highlight available chord tones and melodic targets, lock the display to a fret range, and inspect voice-leading pathways.

The fretboard needs three distinct layers:

- Current harmony: Solid markers for the active chord's notes.
- Upcoming harmony: Outlined markers for the next chord's targets.
- Voice-leading paths: Connecting lines or arrows showing possible movement between notes.

On a narrow screen, start with a compact window of six fret positions and give users controls to move the window across frets 0–24. Tap a note to inspect it. Show the ranked options in a selectable list as well as on the fretboard. Each option shows the note, octave, and string/fret, and selection stays in sync across both views. Use marker shape and labels to distinguish the current chord from the upcoming chord.

### Area C — Voice-leading inspector

When the user clicks a note or suggested movement, explain the musical reason behind it.

Example:

B → C

Half-step resolution

G7 → Cmaj7

3rd → Root

Musical effect — B rises one semitone from the third of G7 to the root of Cmaj7. In this change, C is the resolution of the dominant.

Fretboard move — Stay on the G string and move from fret 4 to fret 5.

Give the signed interval and chord degrees in the musical explanation. Use resolution language when the chord context supports it. For other changes, explain the target degree or shared tone. In the fretboard instruction, describe the actual movement in frets and strings. Fingering and hand position can change how the move feels to play.

### Area D — Playback and timeline

Playback should animate the chord progression, move the active chord indicator, update target notes, and show relevant voice-leading paths.

For V1, internal playback with a metronome is sufficient. MIDI input and DAW integration can come later.

## 3. Core features and priorities

| Feature                               | MVP | Later |
| ------------------------------------- | --- | ----- |
| Editable chord progressions           | Yes |       |
| Interactive 6-string fretboard        | Yes |       |
| Chord tones by degree (1, 3, 5, 7)    | Yes |       |
| Current and upcoming chord overlays   | Yes |       |
| Common-tone detection                 | Yes |       |
| Half-step / whole-step movement paths | Yes |       |
| Fret-position filtering               | Yes |       |
| Click-to-hear notes and chords        | Yes |       |
| Playback-synced highlighting          | Yes |       |
| Plain-English explanations            | Yes |       |
| Custom tuning and capo                |     | Yes   |
| Chord extensions and alterations     |     | Yes   |
| Pathway preference modes              |     | Yes   |
| Complete chord-voicing optimization   |     | Yes   |
| MIDI guitar/controller input          |     | Yes   |
| Lead-phrase generation                |     | Yes   |
| Guitar tab export                     |     | Yes   |
| Saved workspaces and progressions     |     | Yes   |

## 4. Voice-leading engine

This is where I'd put most of the effort. The engine should not simply find the closest note on the fretboard.

It needs to understand the harmonic function of each note and the practical choices available to a guitarist.

### A. Identify harmonic roles

For each chord, calculate:

- Root, third, fifth, and seventh when present
- Shared pitch classes with the upcoming chord, with each chord's spelling and degree
- Chord tones that have changed function
- Active tensions and their possible resolutions
- Strong melodic target candidates

For example, the change from G7 to Cmaj7:

| Starting note | Target   | Movement        | Why it works                 |
| ------------- | -------- | --------------- | ---------------------------- |
| B (3rd)       | C (root) | Up 1 semitone   | Leading-tone resolution      |
| F (b7)        | E (3rd)  | Down 1 semitone | Dominant seventh resolution  |
| G (root)      | G (5th)  | No movement     | Common tone                  |
| D (5th)       | E (3rd)  | Up 2 semitones  | Smooth chord-tone connection |

These are options the guitarist can compare by ear. Use the actual chord pair to support any resolution claim. For example, B → C over G7 → Dm7 is still an ascending half step, and C is the seventh of Dm7.

### B. Generate possible fretboard movements

For every selected starting note, find valid destinations across the strings.

For G7 → Cmaj7, B3 at G-string fret 4 is the third of G7. C4 at G-string fret 5 is the root of Cmaj7. The change combines a one-fret move with a half-step resolution.

Group destinations by exact sounding pitch (MIDI note) for the selected starting position. For example, from B3 at G-string fret 4, C4 at G-string fret 5 and C4 at B-string fret 1 are two fingerboard positions for one musical option. C5 is a different option because the interval and register change. Show the preferred playable position first and offer the others under that option.

Keep three facts separate. A shared pitch class belongs to both chords. A zero-semitone move keeps the same sounding pitch, even across strings. A move that keeps the same string and fret can sustain without a change of position.

### C. Rank the pathways

V1 uses one deterministic default. Rank musical options by harmonic role, melodic interval, and register. Within each option, prefer a position with less movement across strings and frets. Use playability within the current fret window to constrain the options and stable tie-breaks to keep the order consistent.

Show up to three genuinely different musical options first. Include different movements or target degrees when available. For B3 over G7 → Cmaj7, a useful comparison is stepping up to C4, holding B3 as the major seventh, and moving down to G3. Add an option only when that pitch has a playable position in the selected fret window.

Tune the default with representative playing tasks. Check G7 → Cmaj7 for a clear landing and a held note, C → G → Am → F for a line that stays in position, and a blues using A7 and D7 for useful targets without labeling every dominant seventh as a tonic cadence. Audition the results and capture those expectations as regression fixtures before adding more controls.

### D. Add pathway preferences after validating the default

Try Smooth, Balanced, and Harmonic color once the default works on those examples. Consider controls for register, tension, leap size, preferred string, and target degree when they help a guitarist make a choice the default misses.

## 5. Real-time interaction model

The display should react differently depending on what the user does.

| Interaction                 | Expected behavior                                 |
| --------------------------- | ------------------------------------------------- |
| Hover or focus a fret       | Show note name and chord degree                   |
| Select a note               | Audition it and reveal destination candidates     |
| Select a destination        | Highlight the position and show its explanation   |
| Advance to next chord       | Recalculate target roles and paths                |
| Change a chord              | Recompute affected transitions                    |
| Adjust the fret window      | Filter playable note positions                    |
| Start playback              | Animate chord changes and visible paths           |
| Pin a destination (later)   | Lock that choice into a melodic line              |
| Change pathway mode (later) | Re-rank available candidates                      |

Show one path per listed option by default. Expanding an option reveals its alternate fingerboard positions. An optional "All paths" toggle can reveal the remaining options.

## 6. Technical architecture

For the stack, I'd use Next.js, React, TypeScript, Tailwind CSS, and shadcn/ui. Keep the music theory engine separate from the React components.

React UI

Progression editor · Fretboard · Inspector

Application state

Active chord · Selected notes · Path mode

Theory engine

Chords · Degrees · Harmonic roles

Path engine

Candidates · Ranking · Fingerboard geometry

Audio + Visualization

Web Audio · SVG animation · Playback scheduler

### Recommended technology choices

| Component           | Recommendation                         |
| ------------------- | -------------------------------------- |
| Framework           | Next.js + React                        |
| Language            | TypeScript                             |
| UI                  | shadcn/ui + Tailwind                   |
| State               | Zustand                                |
| Fretboard rendering | Custom SVG React component             |
| Music theory        | Tonal.js plus custom harmonic analysis |
| Audio               | Tone.js / Web Audio API                |
| Persistence         | Browser local storage for MVP          |
| Testing             | Vitest + Playwright                    |
| Backend             | None required for MVP                  |

SVG is my preference over Canvas because each fret, string, note marker, and path can remain independently interactive and accessible.

Don't put music-theory calculations inside components. They should be pure functions that take a progression, tuning, selected note, and intent settings, then return structured candidate paths.

## 7. Core data models

I'd model musical pitch independently from its fretboard position. That avoids a common problem: treating two locations that play the same note as different musical notes, or treating different octaves as interchangeable.

### TypeScript models

```
type Pitch = {
  midi: number;          // 60 = middle C
  pitchClass: number;    // 0–11
  name: string;          // Display spelling, e.g. "C", "F#", "Bb"
};

type FretPosition = {
  string: number;        // 0–5, low E to high E
  fret: number;          // 0–24
  pitch: Pitch;
};

type ChordEvent = {
  id: string;
  symbol: string;        // "G7", "Cmaj7"
  startBeat: number;
  durationBeats: number;
};

type VoiceLeadingPath = {
  from: FretPosition;
  to: FretPosition;

  intervalSemitones: number;
  fretDelta: number;
  stringDelta: number;

  sourceDegree: string;
  targetDegree: string;

  relationship:
    | "common-tone"
    | "resolution"
    | "chord-tone"
    | "extension";

  score: number;
  reasons: string[];
};

type PathwayOption = {
  targetMidi: number;
  positions: VoiceLeadingPath[]; // Preferred position first
};

type VisualizerSettings = {
  tuning: number[];      // MIDI pitches, low to high
  fretRange: [number, number];
  showCommonTones: boolean;
  showTargets: boolean;
  showAllPaths: boolean;
};
```

Use chord context for the displayed spelling at each end of a path, even when the pitch stays the same. Use pitch class for chord membership and MIDI for exact pitch and interval comparisons.

### Key engine functions

```
parseProgression(input): { events: ChordEvent[] } | { errors: ProgressionError[] }

analyzeChord(chord): ChordAnalysis

getFretboardPositions(
  pitch,
  tuning,
  fretRange
): FretPosition[]

findCommonTones(fromChord, toChord): CommonTone[]

generatePathways(
  selectedNote,
  fromChord,
  toChord,
  settings
): VoiceLeadingPath[]

rankPathways(
  paths,
  settings
): PathwayOption[]

explainPathway(path): { musical: string; fretboard: string }
```

Each one should be independently testable without the UI or audio engine.

## 8. Development phases

Phase 1 — Fretboard and chord analysis

Build fretboard rendering, note selection, chord parsing with inline feedback, note/degree overlays, and desktop and mobile fret windows.

Deliverable: An interactive chord-tone explorer.

Phase 2 — Voice-leading pathways

Add chord-to-chord analysis, common tones, candidate grouping, a single default ranking, and separate musical and fretboard explanations. Verify the ranked choices on representative progressions.

Deliverable: Select any note and see musically meaningful destinations.

Phase 3 — Playback and animation

Add audio playback, timing, timeline scrubbing, target transitions, and playback-synced note highlighting.

Deliverable: Hear and watch how notes move through a progression.

Phase 4 — Composition controls (after MVP)

Add pathway preferences, locked melodic notes, multi-chord path planning, and saved examples.

Deliverable: A tool for constructing musical phrases, not just studying individual transitions.

## 9. MVP acceptance criteria

The first version is ready when a user can:

- Enter a progression using the supported chord symbols and predictable 4/4 durations. See an inline error for invalid input and keep using the last valid progression.
- Select a note on the fretboard and see its role in the active chord.
- Advance to another chord and see valid target notes within their selected fret range.
- Compare three distinct sounding destinations when three exist and inspect alternate fingerboard positions under the same destination.
- Hear the starting and target notes.
- See the signed interval and harmonic relationship alongside a separate string-and-fret instruction.
- Play the progression and watch the active chord and targets update in sync.
- Change a chord without reloading the page.
- Inspect and select a path by touch on a phone, using the fret windows and synchronized list.
- Use the fretboard without audio and without needing an account.

The theory-engine tests should cover common-tone preservation, octave handling, alternate positions for a single MIDI note, enharmonic spelling, context-dependent dominant resolution, unavailable fret positions, and cases where the nearest physical position is a weaker harmonic choice. Use the representative progressions in Section 4 to check the default ranking.

## 10. Relationship to Guitar-LM

Given the work you've already done on Guitar-LM, I would build this as a standalone interface backed by a reusable theory engine, rather than starting another independent system of musical logic.

You already have useful pieces: chord classification, voicing enumeration, melody targets, intent controls, and progression scoring. Several of those can feed the visualizer directly.

The fretboard app could also become a debugging tool for Guitar-LM. It could visualize why the model selects certain notes, show the competing candidates, and make it easier to spot weak musical decisions.

There is an important distinction between the two products:

- Guitar-LM generates musical ideas.
- VoicePath lets the guitarist explore, understand, and choose musical movements.

I would not put AI-generated explanations or phrase generation into the first version. The harmonic relationships are deterministic enough to explain using structured rules. An LLM would add cost and create opportunities for incorrect music theory.

## 11. One important scope decision

There are two related visualizations worth building, but I would not combine them in the initial MVP.

Melodic voice leading tracks one note at a time as the harmony changes. For example, B → C or F → E over G7 → Cmaj7.

Chordal voice leading tracks multiple voices within complete chord voicings. It can explain how an entire shape transforms into another, accounting for common tones, movement of individual voices, fingering difficulty, and changes in register.

The second problem is considerably harder, especially on guitar, where notes can be redistributed across strings and voices can cross.

I'd build melodic voice leading first, then use your existing Guitar-LM voicing engine to add full chord-to-chord movement.

That gives the project a clear first release while leaving room for a much more capable guitar composition tool.
