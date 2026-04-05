# Schema Conversion Guide for Close Reading Series

## Purpose

This document defines how to convert a source `*.tts.timeline.json` file or reviewed `*.srt` file into the project's canonical `*.schema-v1.json` format for the English close-reading series.

It is intended for repeated use across episodes, chapters, and future series entries. It is not specific to `HPS01Chapter1_02`.

The goal is strict compatibility with the runtime data contract used by the current Remotion pipeline, not approximate structural similarity.

## Runtime Context

The schema file is consumed through this runtime path:

`schema-v1.json -> normalizeSchemaV1() -> SchemaData -> useSchemaReadingState() -> schemaHighlightEngine.ts -> SchemaCloseReadingVideo.tsx`

Key consequences:

- `words` is the canonical token index space for highlighting, focus, grammar blocks, and scroll behavior.
- `audioTimeline.segments` is the canonical time axis for stage switching and subtitles.
- `notes` is the canonical source for note card content. The template does not derive note content on its own.
- `audioTimeline.audioSrc` must point to a file that actually exists under `public/`, because the template loads it via `staticFile()`.

## Source-of-Truth Priority

When source files disagree, use this precedence:

1. Runtime type contract in `src/data/schema-v1.ts`
2. Runtime consumption logic in `src/engine/*.ts` and `src/templates/SchemaCloseReadingVideo.tsx`
3. Existing production example `HPS01Chapter1_01.schema-v1.json`
4. External `*.tts.timeline.json` source file

If a design document conflicts with runtime code, the runtime code wins unless the code is being changed in the same task.

## Input and Output

### Input

- Source timeline file: `*.tts.timeline.json`
- Or reviewed segment file: `*.srt`
- Reference schema sample: an existing `*.schema-v1.json`
- Audio asset: the actual audio file that matches the timeline

### Output

- One UTF-8 encoded, valid JSON file named `*.schema-v1.json`
- The output should live under `src/data/...`
- Its referenced audio file must exist under `public/`

## Required Top-Level Shape

The output JSON must use this top-level structure:

- `version`
- `id`
- `meta`
- `text`
- `sentences` optional but strongly recommended
- `words`
- `notes`
- `ending` optional
- `audioTimeline`

For this project line, use:

- `version: "1.1"`

## Top-Level Field Rules

### `id`

Must be globally stable within the series and follow a predictable naming pattern.

Example:

- `hps01_ch01_02`

### `meta`

Should include:

- `series`
- `sourceName`
- `chapter`
- `chapterTitle`
- `episode`
- `sourceTimelineFile`
- `sourceAudioFile`
- `generatedFrom`

These fields drive header text and asset traceability. They are not decorative metadata.

### `text`

Must be the final English reading text for this episode.

Do not use:

- mixed Chinese guidance text
- ASR junk text
- subtitle text that contains cue text and English in one string
- guessed or auto-repaired text without verification

### `sentences`

Each item should contain:

- `id`
- `range`
- `text`

Rules:

- `id` should be stable and sequential, such as `s001`, `s002`
- `range` is inclusive and uses indices into `words`
- `text` must match the corresponding slice of `words`

`sentences` is strongly recommended because `MEANING_EXPLAIN` segments use `sentenceId` to recover sentence-wide highlight ranges at runtime.

### `words`

This is the canonical token list for the entire episode.

Rules:

- Order must match `text`
- Indexing must remain stable after the file is finalized
- Punctuation strategy must be consistent inside the file
- Every word-based reference must point into this same array

The following fields all depend on `words`:

- `sentences[].range`
- `notes[].focusIndices`
- `audioTimeline.segments[].wordRange`
- `audioTimeline.segments[].focusIndices`
- `audioTimeline.segments[].grammarBlocks[].indices`

### `notes`

Each note may contain:

- `id`
- `type`
- `title`
- `description`
- `focusIndices` optional
- `tip` optional
- `blocks` optional

Use note types that align with the current series sample, such as:

- `PHRASE`
- `GRAMMAR`
- `TRANSLATION`
- `SUMMARY`

Rules:

- Explanation segments should reference an existing `noteId`
- `blocks` is only meaningful when the note needs structured grammar display
- `description` must be final readable text, not raw broken source text
- A note must match the actual teaching focus of the segments that reference it
- Do not attach a broad sentence-level note to a narrow sub-point segment unless the note title and description foreground that same sub-point
- If a segment teaches a specific grammar phenomenon such as negative transfer, inversion, or a fixed complement pattern, the linked grammar note should name and explain that exact point rather than only summarize the whole sentence

### `ending`

Optional. Only include it when the episode actually has end-card content that the runtime should consume.

Do not add placeholder `ending` objects.

## `audioTimeline` Rules

`audioTimeline` must contain:

- `audioSrc`
- `durationSec`
- `segments`

It may also contain:

- `segmentCount`
- `hasWordTimestamps`
- `source`
- `sourceTimelineFile`
- `sourceAudioFile`
- `correction`

### `audioSrc`

This is a runtime path, not just metadata.

Rules:

- It must point to a file name resolvable from `public/`
- The file must actually exist under `public/`
- Do not point it at a source workspace path outside `public/`

### `durationSec`

Must match the audio asset used by the composition.

### `segmentCount`

Must equal `audioTimeline.segments.length` in the final schema.

Do not blindly copy the source timeline's `segmentCount` if you split or merge segments during conversion.

### `correction`

Use this when the imported timeline needed adjustment, for example:

- source text rechunked to match timestamps
- source gaps flattened
- mixed bilingual segments split for runtime compatibility

Keep it factual.

## Segment Contract

Each `audioTimeline.segments[]` item must include:

- `id`
- `type`
- `startSec`
- `endSec`
- `subtitle`

Optional fields:

- `sourceSegmentIndex`
- `sourceText`
- `sentenceId`
- `wordRange`
- `wordTimings`
- `noteId`
- `focusIndices`
- `grammarBlocks`
- `highlightMode`
- `progressUnit`
- `timingMode`

### Allowed `type` Values

Only use:

- `INTRO`
- `READING_CUE`
- `PARAGRAPH_READ`
- `SENTENCE_READ`
- `PHRASE_EXPLAIN`
- `GRAMMAR_EXPLAIN`
- `MEANING_EXPLAIN`
- `SUMMARY`
- `ENDING`

### `id`

Must be unique within the file.

Use a stable pattern such as:

- `seg_001`
- `seg_002`
- `seg_002_read`

### `startSec` and `endSec`

Rules:

- Use timeline-derived values
- `endSec` must be strictly greater than `startSec`
- Segments must be in ascending time order
- The final segment should end at or very near the full audio duration

### `subtitle`

This is the runtime subtitle shown by `SubtitleBar`.

Rules:

- It must be the final readable display text
- It must not contain mojibake or broken encoding
- For reading segments, it must match the English content being highlighted
- For explanation segments, it must be final Chinese or final intended subtitle text

### `sourceSegmentIndex`

Use this to trace back to the original imported timeline segment.

If one source segment is split into several schema segments, those schema segments may share the same `sourceSegmentIndex`.

### `sourceText`

This is provenance text, not necessarily display text.

Rules:

- It may preserve imported wording for auditing
- It must not be treated as a substitute for `subtitle`
- If the source text is corrupted, do not propagate the corruption into display fields

### `sentenceId`

Use when the segment belongs to a sentence-level unit.

Important runtime dependency:

- `MEANING_EXPLAIN` relies on `sentenceId` to reconstruct sentence-wide highlight focus

### `wordRange`

Use inclusive indices into `words`.

Required for:

- `PARAGRAPH_READ`
- `SENTENCE_READ`

Recommended for any other segment that needs exact word anchoring.

### `wordTimings`

Use for word-precise reading highlights.

Rules:

- Each item contains `startSec`, `endSec`, and optional `text`
- Count must exactly equal the size of `wordRange`
- The text sequence should match the referenced `words` slice

Runtime behavior:

- If `wordTimings` count does not match `wordRange`, the runtime falls back to uniform timing
- That fallback avoids crashes but is not considered a correct conversion

### `noteId`

Use for explanation segments that should show a note card.

Rules:

- The referenced note must exist
- A missing `noteId` means no note card content will appear

### `focusIndices`

Used by `PHRASE_EXPLAIN`.

Rules:

- All indices must exist in `words`
- They should correspond to the phrase being discussed, not an approximate nearby range

### `grammarBlocks`

Used by `GRAMMAR_EXPLAIN`.

Each block must contain:

- `indices`
- `label`
- `color`

Rules:

- `indices` must point to valid `words` entries
- Blocks should reflect the grammar explanation structure shown in the note
- Adjacent blocks should remain visually distinguishable

### `highlightMode`, `progressUnit`, `timingMode`

These fields should align with actual runtime semantics.

Recommended values by segment type:

- `PARAGRAPH_READ`: `highlightMode: "progressive"`, `progressUnit: "word"`, `timingMode: "word_timestamps"` when word timings exist
- `SENTENCE_READ`: same as above
- `PHRASE_EXPLAIN`: `highlightMode: "focus"`
- `GRAMMAR_EXPLAIN`: `highlightMode: "grammar"`
- `INTRO`, `READING_CUE`, `MEANING_EXPLAIN`, `SUMMARY`, `ENDING`: `highlightMode: "none"` or omit when the file follows the existing sample style

Note:

- The runtime mainly keys off `segment.type`, not these fields alone
- These fields should still remain semantically correct because they document intent and help future tooling

## Series-Wide Conversion Rules

### Rule 0: When a reviewed SRT exists, use SRT as the segmentation source of truth

If a manually reviewed `*.srt` already reflects the intended runtime chunking, use that `SRT` as the primary basis for `audioTimeline.segments`.

Reason:

- reviewed `SRT` often already encodes the desired subtitle granularity
- old draft schema timing may contain stale mixed segments
- old `timeline.json` may still be useful for provenance, but it must not override the approved `SRT` cut plan

Operational rule:

- use `SRT` cue boundaries as the direct source for final `startSec`, `endSec`, and segment ordering
- do not use the old schema's segment timing as the base timeline when the task is explicitly to recut by new `SRT`
- do not use the old `timeline.json` segmentation as the base timeline when the task is explicitly to recut by new `SRT`
- the old schema may still be used as a semantic donor for `noteId`, `sentenceId`, `focusIndices`, and `grammarBlocks`
- if old schema semantics are reused, they must be remapped onto the new `SRT` cue structure instead of copied forward mechanically
- update `meta.sourceTimelineFile`, `audioTimeline.sourceTimelineFile`, and `correction.method` so the final file truthfully records that the schema was rebuilt from `SRT`

### Rule 1: Split mixed bilingual segments

If a source timeline segment mixes cue Chinese and English reading text, split it into separate schema segments.

Reason:

- `READING_CUE` must not participate in English progressive highlighting
- Reading segments should only contain the English text they highlight

Operational guidance:

- If the Chinese cue is only a leading prefix before the first English word, it may be merged into the previous non-reading segment instead of creating a new extra cue segment
- In that case, move the reading segment `startSec` to the first English word timestamp
- Keep the reading segment subtitle and source text English-only after the split
- If the source meaning is “read this sentence again”, do not leave the whole segment as `READING_CUE`; split it into `READING_CUE` for the Chinese lead-in and `SENTENCE_READ` for the English sentence
- The resulting `SENTENCE_READ` must carry `sentenceId`, `wordRange`, and `wordTimings` so the sentence can highlight progressively
- If one sentence re-read is split by the source timeline into multiple English timing chunks, those chunks should still use `SENTENCE_READ`, not `PARAGRAPH_READ`

### Rule 2: Keep one canonical English token space

Do not rebuild `words` independently for each segment.

The whole episode must share one stable token space.

### Rule 3: Preserve runtime-readable subtitles

The subtitle layer is directly driven by `currentSegment.subtitle`.

Do not leave placeholder text, broken encoding, raw ASR garbage, or audit-only source strings in this field.

Additional runtime rule:

- A Chinese lead-in that introduces grammar analysis should not be typed as `READING_CUE`
- It should be typed as `GRAMMAR_EXPLAIN` and linked to the relevant `noteId` and `sentenceId`
- Otherwise the runtime may preserve the previous reading-progress highlight during that segment
- A Chinese lead-in for the next stage should not be appended to the tail of a `MEANING_EXPLAIN`, `SUMMARY`, or other previous-stage segment
- It should be kept as its own segment with the correct next-stage type semantics

### Rule 4: Notes must be explicit

Do not rely on the frontend to infer:

- note titles
- note labels
- grammar block structure
- translation meaning

All note content must be authored in the schema.

Additional note-binding rule:

- `noteId` is a semantic contract, not just a UI hook
- The note card shown for a segment must describe the same teaching target as that segment's subtitle
- A lead-in example segment such as `比如：` may reuse the same note only when it continues the same teaching point
- If the segment focus narrows from sentence overview to one specific grammar or expression point, create or rewrite the note so the card matches that narrower focus

### Rule 5: Time is imported, semantics are authored

Use source timeline timestamps as the basis for segment timing.
Use human-confirmed final text for:

- `text`
- `sentences[].text`
- `notes[].description`
- `segments[].subtitle`

Practical implication:

- Imported timestamps may stay source-based
- Imported display text may not; it often needs cleanup, splitting, or recomposition to match runtime semantics

### Rule 6: Keep segment ordering monotonic

The runtime stage machine walks the timeline in order.

Do not create:

- out-of-order segments
- overlapping segments without explicit reason
- positive gaps unless they are intentional and accepted

### Rule 7: Prefer flattened timeline continuity

The design intent is to avoid positive gaps between neighboring segments.

Recommended practice:

- flatten minor source gaps during conversion
- especially between consecutive English reading segments that are meant to play as continuous reading

Reason:

- runtime has a fallback for uncovered time
- but the schema itself should remain as continuous as practical

Implementation guidance:

- For small positive gaps between adjacent reading segments, prefer extending the previous segment `endSec` to the next segment `startSec`
- Do not move a segment earlier than its first word timestamp
- If you flatten gaps in schema timing, make sure the referenced audio asset is still the intended runtime match; otherwise create a separately trimmed audio asset
- If the production composition still uses the original audio file, restore schema segment timing to the source audio timeline before final export

### Rule 8: Explanation stages must re-anchor the text viewport

When the runtime enters an explanation segment that references a sentence via `sentenceId`, the text viewport must prioritize showing that sentence again.

Reason:

- a reading segment may already have paged forward to a later text block
- if the viewport stays on the later page, the learner hears phrase, grammar, or meaning analysis for a sentence that is no longer visible

Operational rule:

- for `PHRASE_EXPLAIN`, `GRAMMAR_EXPLAIN`, and `MEANING_EXPLAIN` with a valid `sentenceId`, scroll targeting should re-anchor to the page containing that sentence start
- do not keep the viewport pinned only to the most recently read word when the current stage is explaining an earlier sentence
- Do not keep schema-only gap flattening or stage-boundary shifts in the final file unless the audio has been regenerated to match

## Validation Checklist

Before finalizing any converted schema, verify all of the following:

- The file is valid JSON
- The file is UTF-8 encoded
- `audioTimeline.audioSrc` points to a real `public/` asset
- `segmentCount` equals the final segment array length
- All `noteId` values resolve
- All `sentenceId` values resolve
- All index references stay within `words`
- Every note-linked segment is semantically aligned with the linked note title and description
- Every reading segment has a valid `wordRange`
- Every `wordTimings` array matches its `wordRange` length
- Every reading subtitle matches the highlighted English text
- Every reading `subtitle` and `sourceText` matches the exact `wordTimings` text span for that segment
- No reading segment contains Chinese cue text mixed with English reading text
- Every sentence re-read pattern is represented as `READING_CUE` plus `SENTENCE_READ`, not a single mixed `READING_CUE`
- Every segment-level index set such as `focusIndices` and `grammarBlocks[].indices` stays within the sentence range declared by that segment's `sentenceId`
- Every note-level `focusIndices` highlights the phrase named by `notes[].title`, not a neighboring clause or the next phrase in the sentence
- Long grammar block text must remain renderable inside the note card width; do not assume grammar constituent text can stay on one line
- No display text contains mojibake
- No display text contains placeholder repair artifacts such as `???`
- Segment times are strictly increasing
- Final duration matches the intended audio file

## Common Failure Modes

### Encoding corruption

Symptoms:

- Chinese text appears as mojibake
- Chinese text degrades into `???` after terminal or script round-trips
- a note or subtitle field contains placeholder punctuation such as `?????` instead of readable content

Prevention:

- verify encoding before reuse
- do not promote corrupted imported text into final schema fields
- avoid shell pipelines or editor paths that cannot preserve UTF-8 correctly
- when corruption appears after an edit, recover the text from the original timeline or another trusted source, not from the already-corrupted schema
- if a field has already degraded into `???`, rewrite it from trusted nearby context, notes, or source subtitles before finalizing; do not leave placeholder damage in the schema

### Word index drift

Symptoms:

- highlighting points at the wrong words
- note focus highlights the wrong phrase
- phrase or grammar highlights spill into the next sentence because indices crossed the owning `sentenceId` range
- a phrase note title names one span, but `focusIndices` actually highlight a different nearby clause due to offset drift
- grammar constituent text overflows the note card because the UI or content assumes single-line display for long blocks
- note-card content is vertically clipped because the analysis area height is too small for the longest grammar/translation card in the episode

Prevention:

- finalize `text`
- finalize `words`
- then derive all index-based fields from that one frozen token list
- validate every segment-local index set against the sentence range referenced by its `sentenceId`
- validate every note-level `focusIndices` against the actual phrase named in `notes[].title`
- validate grammar card rendering with long constituent text and ensure the block can wrap inside the card
- validate that the note card has enough height for the tallest analysis state in the episode and that no block is clipped at the bottom edge

### Reading segment mismatch

Symptoms:

- progressive highlight stalls or falls back to coarse timing
- subtitle text and highlighted word span do not describe the same content
- a continuation clause appears in the next segment while the current subtitle still shows the full sentence
- reading text starts with a Chinese cue and English highlighting begins later
- a sentence re-read appears as `READING_CUE` only, so the sentence is spoken again without progressive highlight
- a grammar lead-in is typed as `READING_CUE`, so the previous sentence remains progressively highlighted during grammar introduction
- a next-stage cue is appended to the end of a `MEANING_EXPLAIN` or `SUMMARY`, so the previous stage's highlight behavior continues into the cue text

Prevention:

- ensure `wordRange` and `wordTimings` counts match exactly
- ensure reading `subtitle` equals the concatenated `wordTimings.text`
- ensure reading `sourceText` equals the same span unless there is a deliberate audit-only reason not to
- if source segmentation cuts one sentence into multiple reading segments, each segment subtitle must reflect only its own timed span
- if a cue prefix is merged into the previous segment, update the reading segment `startSec` to the first word timestamp
- if a cue explicitly introduces a sentence re-read, split the segment into a pure Chinese `READING_CUE` and a separate English `SENTENCE_READ`
- if that sentence re-read is split across multiple timed chunks, keep each English chunk typed as `SENTENCE_READ` so the runtime semantics stay sentence-scoped
- if a cue introduces grammar analysis rather than reading, type it as `GRAMMAR_EXPLAIN` and bind it to the grammar note instead of leaving it as `READING_CUE`
- if a cue introduces the next sentence or next stage, keep it as a separate segment rather than concatenating it onto the previous explanation subtitle

### Orphaned explanation segments

Symptoms:

- note card does not appear

Prevention:

- ensure every explanation segment that should display a note has a valid `noteId`

### Mis-typed summary fallback

Symptoms:

- a segment typed as `SUMMARY` is actually an example lead-in such as `比如：`
- a segment typed as `SUMMARY` is only the first half of a translation bridge such as `整句连起来：……`
- a segment typed as `SUMMARY` is actually a direct gloss for the previous example sentence

Prevention:

- use `SUMMARY` only for real recap, interpretation, paragraph-level takeaway, or authorial-commentary style wrap-up
- do not use `SUMMARY` for example lead-ins, partial translations, glosses, or stage bridges that still belong to `PHRASE_EXPLAIN`, `GRAMMAR_EXPLAIN`, or `MEANING_EXPLAIN`
- when a translation is split across consecutive segments, keep those segments as `MEANING_EXPLAIN` if they are still delivering the same sentence meaning

### Note-card semantic mismatch

Symptoms:

- the segment subtitle teaches one point, but the note card title names a different point
- the segment explains a narrow grammar phenomenon, but the note card only describes the whole-sentence structure
- the note is loosely related to the sentence, but does not help the learner understand the exact line currently being explained

Prevention:

- make the note title match the actual teaching target shown in the segment subtitle
- rewrite the note description when the runtime card needs to explain a narrower focus than the original sentence-level draft
- keep `grammarBlocks` aligned with the explanation focus shown in the note; do not leave them labeled as generic sentence structure if the card is now about one specific phenomenon such as negative transfer

### Asset path mismatch

Symptoms:

- Remotion preview or render fails to load audio

Prevention:

- copy the actual audio file into `public/`
- reference it by the `audioSrc` file name used at runtime

### Schema-only gap flattening without audio alignment

Symptoms:

- subtitles advance earlier than the spoken audio
- reading transitions feel tighter in state logic than in the actual soundtrack

Prevention:

- if you flatten reading gaps in schema timing, verify whether the audio file is also supposed to be gap-trimmed
- if not trimming audio, treat the schema as a logic-only correction and document that timing is no longer a perfect match to source pauses
- if strict sync is required, generate a matching trimmed audio asset and update `audioSrc` and `durationSec`
- before final delivery, either revert schema timing back to the source audio boundaries or render with a regenerated audio file that matches the adjusted schema timing

### Source timeline refreshed after schema work

Symptoms:

- the source `*.timeline.json` or source audio file is regenerated after a schema has already been cleaned up
- `sourceSegmentIndex` values no longer match the current source timeline
- subtitles, stage switching, or note-card transitions drift away from the spoken audio in the back half of the episode

Prevention:

- when the source audio or source timeline is refreshed, do not keep old schema timing boundaries by default
- reload the new source files first, then realign `audioTimeline.segments` against the refreshed source timeline
- rebuild every mixed-segment split from the new source word timestamps instead of reusing old split boundaries
- re-check `sourceSegmentIndex`, `durationSec`, and the final `segmentCount` after the realignment
- if a formerly split source segment is now merged in the refreshed source, merge the schema timing plan accordingly unless there is a deliberate new split based on the refreshed timestamps

### Timestamp refresh realignment workflow

When an existing schema must be resynced to a refreshed source timeline, use this workflow instead of patching times by eye:

1. Load the refreshed `*.timeline.json` first and assume the old schema timing plan is stale.
2. Rebuild the `schema segment -> source timeline span` mapping by segment text and order, not by old `sourceSegmentIndex` alone.
3. Treat `READING_CUE + READ` pairs as schema-level splits that may now map to a different source span than before.
4. For every reading segment, rebuild `wordTimings` from the refreshed source words that match the schema `wordRange`.
5. After rebuilding `wordTimings`, reset that reading segment's `startSec` and `endSec` to the first and last matched word timestamps.
6. Then snap each `READING_CUE.endSec` to the following reading segment's `startSec` so cue/read seams stay continuous.
7. Recompute `durationSec` from the refreshed source end time.
8. Recompute `segmentCount` from the final schema segment array, not the raw source count.
9. If the refreshed source adds a real new ending or summary block, append a new schema segment instead of stretching the previous one.

Do not assume a refreshed source timeline is only a uniform shift.
It may be fully resegmented, and in that case old split boundaries, old `sourceSegmentIndex` values, and old reading `wordTimings` are all unsafe to reuse without rematching.

### Timestamp refresh validation

After a timestamp refresh realignment, explicitly verify:

- every schema segment has a valid `sourceSegmentIndex` in the refreshed source file
- every reading segment `wordTimings.length` still matches its `wordRange`
- every reading segment `startSec/endSec` equals its first/last word timing
- every `READING_CUE` that leads into a reading segment ends exactly at that reading segment's `startSec`
- `durationSec` equals the refreshed timeline's final `end`
- `segmentCount` equals the final schema segment array length
- any newly added tail summary or ending content is represented as its own schema segment, not silently dropped

## SRT-First Recut Workflow

Use this workflow when a new reviewed `SRT` must replace the old segment plan, as in `HPS01Chapter1_03`.

1. Freeze the canonical English text layer first:
   finalize `text`, repair apostrophe tokenization such as `didn't` and `Dursley's`, then rebuild `words` and `sentences` from that final text.
2. Treat the reviewed `SRT` as the only segmentation base:
   rebuild `audioTimeline.segments` directly from `SRT` cue order and cue times.
3. Rebuild reading segments from canonical text, not from the old schema timing plan:
   for each English reading cue, align its text against canonical `words`, then write `wordRange` from that canonical token space.
4. If a cue mixes an English reading prefix with immediate explanation text, split by semantic role:
   keep the English reading prefix as the reading segment's `wordRange` anchor and do not let the explanation tail pollute the reading subtitle span.
5. Use the old schema only as a semantic donor:
   remap `noteId`, `sentenceId`, `focusIndices`, and `grammarBlocks` onto the new cue structure after the new reading ranges are stable.
6. Prefer explicit block remapping over fuzzy inheritance when the explanation layer is dense:
   if one sentence now spans many smaller `SRT` cues, map those cue ranges to the intended sentence/note blocks directly instead of relying only on nearest-time matching.
7. Remove all `wordTimings` if the task explicitly requires a word-timing-free schema:
   keep `wordRange` for runtime anchoring, set `hasWordTimestamps` accordingly, and ensure no segment retains stale `wordTimings`.
8. Update trace metadata:
   set `sourceTimelineFile` fields to the `SRT` file, recompute `durationSec` from the final cue end, and recompute `segmentCount` from the final segment array.
9. Run a final drift scan:
   verify there are no broken apostrophe tokens, no residual `wordTimings`, no reading segments without `wordRange`, and no note bindings that drifted to the wrong sentence after recut.

## Rebuild Script Layering

For repeated `SRT -> schema` work, keep the rebuild tooling split into two layers instead of copying a one-off episode script.

### Common Layer

The reusable rebuild engine should own only series-generic mechanics:

- `SRT` parsing
- canonical English text normalization and apostrophe repair
- canonical `words` and `sentences` regeneration
- reading-segment `wordRange` alignment against canonical text
- `wordTimings` removal when the target schema is timing-free
- top-level metadata rewrite such as `sourceTimelineFile`, `durationSec`, and `segmentCount`

### Episode Config Layer

Each episode should provide its own config module for the parts that are not safely inferable:

- file paths for the input `SRT` and target `schema`
- `manualBlocks`
- note mapping strategy
- grammar block source
- optional sentence-context detection or other episode-specific semantic hints

### Operational Rule

- Keep the generic runner free of hard-coded episode paths and hard-coded note ids.
- Keep episode-specific mapping logic in config modules under a dedicated config directory.
- A thin episode wrapper script may remain for convenience, but it should only load config and call the shared rebuild engine.

## Script-First Series Workflow

Use this workflow when building or rebuilding schemas across the series so the process stays repeatable instead of becoming an episode-by-episode manual rewrite.

### Step 1: Prepare Episode Inputs

For each new episode, first prepare only the source assets and episode config:

- reviewed `*.srt`
- matching runtime audio under `public/`
- target schema path under `src/data/...`
- one episode config file under `scripts/schema-rebuild/episode-configs/`

The episode config is the stable manual control surface for that episode.

### Step 2: Seed a Base Schema

Before using the rebuild script, create a base `*.schema-v1.json` draft for that episode.

This seed file exists so the shared rebuild engine has a local schema to read and rewrite.

The seed schema may start simple, but it must already contain:

- top-level metadata
- canonical `text`
- canonical `sentences`
- canonical `words`
- a valid `audioTimeline.audioSrc`
- `audioTimeline.segments` with the same cue count and time order as the reviewed `SRT`

#### Seed Minimum Responsibility Split

To keep repeated episode work stable, treat seed generation as four separate layers:

- canonical text layer: final episode-level `text`, `sentences`, and derived `words`
- note donor layer: `notes` plus only the reusable note fields needed later by rebuild
- segment seed layer: one `audioTimeline.segments` entry per reviewed `SRT` cue, carrying only seed-level semantic anchors such as `type`, `sentenceId`, and `noteId`
- generator layer: a short checked-in script that reads `SRT`, assembles the seed, and writes the target `*.schema-v1.json`

Recommended file split for repeated series work:

- `scripts/schema-rebuild/generate-<episode>-seed.js`: keep this file short and mechanical
- `scripts/schema-rebuild/episode-data/<episode>-seed-data.js`: store long canonical text, notes, and cue-level semantic overrides here

Within this split, the seed should already own:

- top-level metadata
- canonical `text`
- canonical `sentences`
- derived `words`
- `notes`
- `audioTimeline.audioSrc`
- seed-level segment semantics such as `type`, `sentenceId`, and `noteId`

Within this split, the seed should not hand-author final deterministic rebuild output such as:

- `audioTimeline.segmentCount`
- final `audioTimeline.durationSec`
- reading `wordRange`
- timing cleanup results
- rewritten factual trace fields that the shared rebuild script already owns

#### Seed Generation Safety Note

When generating the seed schema through terminal automation, do not rely on a very long inline shell command or a very long heredoc passed in one tool call.

In this repo workflow, long inline script payloads may be truncated by the tool transport layer or interrupted with errors such as `stream disconnected`, `incomplete response`, or `content_filter`, even when the schema task itself is valid.

This failure mode is especially common when one tool call combines several of the following at once:

- a large `apply_patch` payload
- long inline JSON or JavaScript source
- mojibake or mixed non-ASCII subtitle text copied directly into the tool payload
- a create-and-run flow that tries to finish seed generation in one shot

Treat these errors as transport-shape problems first, not as proof that the episode logic is wrong.

Prefer one of these safer patterns instead:

- create or update a short local script file first, then execute it
- keep long episode content in a separate checked-in data file instead of embedding it in the generator
- keep each terminal command small and single-purpose
- use the shared rebuild scripts and episode config files as the primary control surface instead of embedding episode logic directly in one shell command
- split large file creation into several small `apply_patch` updates instead of one oversized patch
- avoid pasting long corrupted subtitle text directly into patch payloads when the same text already exists in `SRT` source files

If a seed-generation command is long enough that it is awkward to review in one screen, treat that as a sign to move the logic into a checked-in script or a small temporary local script before running it.

Practical operating rule for this repo:

1. Create or repair the episode config first.
2. Create the short seed generator script in small patches.
3. Create or update the separate episode seed-data file in small patches.
4. Run the seed generator and confirm the target schema file exists.
5. Only then run the shared rebuild wrapper.
6. If a patch fails mid-stream, inspect the target path before retrying so you do not assume the previous write succeeded.

### Step 3: Fill the Episode Config Manually

These parts are episode-specific and must be authored or reviewed manually in the config:

- file paths
- `manualBlocks`
- note mapping strategy
- grammar block source
- optional sentence-context detection

Do not try to infer these fully automatically from `SRT`.
They encode teaching structure, not just timing structure.

### Step 4: Run the Shared Rebuild Script

After the base schema and episode config exist, run the shared rebuild flow.

Recommended entry points:

- `node scripts/rebuild-schema-from-srt.js <episode-config-path>`
- or the thin per-episode wrapper script such as `scripts/rebuild-hps01-ch01-03-from-srt.js`

### What the Script Should Generate

The rebuild script should own only deterministic, repeatable transformations:

- parse `SRT`
- normalize apostrophes in the canonical English layer
- rebuild `words` and `sentences` from canonical `text`
- align reading cues to canonical text and generate `wordRange`
- rebuild `audioTimeline.segments` from `SRT` cue order and times
- remove `wordTimings` when the target schema is intentionally timing-free
- rewrite factual metadata such as `segmentCount`, `durationSec`, `sourceTimelineFile`, and `correction`

### What Must Still Be Filled Manually

These parts are not safe to leave to generic automation and should be authored or reviewed by a human:

- final canonical English text when `SRT` wording is noisy or inconsistent
- sentence boundaries when punctuation or clause grouping is ambiguous
- `manualBlocks`
- note content
- `noteId` binding strategy
- grammar note structure and `blocks`
- phrase-level teaching focus
- any episode-specific repair of subtitle wording or explanation wording

### Practical Division of Responsibility

Treat the process as:

- script for structure, indexing, timing, and repeatable normalization
- human for teaching semantics, note design, and ambiguous text decisions

If a field affects learning design or explanation intent, it should be assumed manual unless a reviewed episode config explicitly defines it.

### Series Repeatability Rule

For every new episode in the series, keep the same artifact pattern:

- one source `SRT`
- one runtime audio asset
- one base schema file
- one episode config file
- optional one thin wrapper script

Do not fold multiple episodes into one config file.
Do not rely on ad hoc shell history as the episode build recipe.
Each episode should remain independently rebuildable from its own config plus the shared rebuild engine.

## Recommended Conversion Sequence

1. Confirm the final English reading text.
2. Build `text`.
3. Build `words`.
4. Build `sentences`.
5. Author `notes`.
6. Import and clean the source timeline structure.
7. Split mixed bilingual segments where needed.
8. Build `audioTimeline.segments`.
9. Attach `wordRange`, `wordTimings`, `noteId`, `focusIndices`, and `grammarBlocks`.
10. Verify runtime constraints with the validation checklist.

## Non-Goals

This document does not define:

- how to generate source timelines
- how to write teaching content from scratch
- how to change the frontend runtime contract

If the runtime contract changes, update this guide together with the code.
