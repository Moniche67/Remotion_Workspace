# Schema Conversion Checklist

## Purpose

This checklist is the short operational version of `docs/schema-conversion-guide.md`.

Use it when converting a reviewed `*.srt` or source `*.tts.timeline.json` file into the canonical `*.schema-v1.json` format for a new episode.

It is intended for repeated use across the series.

## Before You Start

- Confirm the source timeline file path.
- Confirm the matching source audio file.
- Confirm the reference schema file from the same series.
- Confirm the target output path under `src/data/...`.
- Copy the runtime audio asset into `public/` before final validation.
- Create one per-episode config file under `scripts/schema-rebuild/episode-configs/`.
- Decide whether this episode already has a base schema seed or still needs one.
- If you are creating seed scripts or large JSON through terminal tools, keep each patch/command small; do not try to create the whole file in one oversized tool call.
- If a tool reports `stream disconnected`, `incomplete response`, or `content_filter`, first suspect payload size/shape, mojibake text, or patch batching before suspecting the schema logic itself.

## Step 1: Lock the Reference Contract

- Use `src/data/schema-v1.ts` as the type contract.
- Use `src/engine/*.ts` and `src/templates/SchemaCloseReadingVideo.tsx` as the runtime behavior contract.
- Use an existing production schema from the same series as the structural sample.
- If a design note conflicts with runtime code, follow runtime code.

## Step 2: Seed the Base Schema File

- Create the target `*.schema-v1.json` before running the shared rebuild script.
- Ensure the seed file already contains valid top-level metadata, `text`, `sentences`, `words`, `audioTimeline.audioSrc`, and `audioTimeline.segments`.
- Ensure the seed `segments` follow the reviewed `SRT` cue count and time order.
- Treat the seed file as the minimal local source that the rebuild script will rewrite, not as a final hand-authored schema.
- Split seed work into two checked-in files:
- a short generator at `scripts/schema-rebuild/generate-<episode>-seed.js`
- a separate episode data file at `scripts/schema-rebuild/episode-data/<episode>-seed-data.js`
- Keep the generator mechanical: read `SRT`, derive `words` and sentence ranges, assemble the schema, and write the file.
- Keep long episode content and semantic anchors in the episode data file: canonical sentences, notes, `audioSrc`, and cue-level overrides such as `type`, `sentenceId`, and `noteId`.
- Do not hand-author deterministic rebuild output in the seed when the shared rebuild script will rewrite it anyway, including `segmentCount`, final `durationSec`, final `wordRange`, and timing cleanup output.

## Step 3: Build the Canonical English Text Layer

- Confirm the final English reading text for the whole episode.
- Build top-level `text`.
- Build the full `words` array from that final text.
- Build `sentences` from the same token space.
- Do not let cue Chinese, ASR junk, or guessed repairs enter `text`, `words`, or `sentences`.

## Step 4: Fill the Episode Config Manually

- Fill file paths in the per-episode config.
- Author `manualBlocks` manually.
- Keep note mapping strategy explicit.
- Keep grammar block source explicit.
- Add sentence-context detection only when the episode actually needs custom semantic hints.
- Do not try to auto-infer teaching structure from timing alone.

## Step 5: Build Notes First

- Write `notes` as final readable content.
- Keep `description` in written analytical style, not spoken teaching style.
- Add `focusIndices` only after `words` is stable.
- Add `blocks` only when a grammar note actually needs structured display.
- Make sure every note that should appear in the UI has a stable `id`.

## Step 6: Import the Source Timeline

- Copy source timing from `*.tts.timeline.json`.
- Preserve source ordering.
- Preserve source segment count unless you intentionally split or merge segments.
- Record factual corrections in `audioTimeline.correction` when the imported timeline is adjusted.
- If the source audio or source timeline was refreshed after an earlier schema draft, discard the old timing alignment and realign against the refreshed source before continuing.
- If the source timeline was regenerated, do not trust old `sourceSegmentIndex` as the primary anchor; remap schema segments by text and order first.

## Step 7: Run the Shared Rebuild Script

- Run `node scripts/rebuild-schema-from-srt.js <episode-config-path>` or the thin episode wrapper.
- Let the script rebuild deterministic fields such as `segmentCount`, `durationSec`, `wordRange`, `sourceTimelineFile`, and timing-free cleanup.
- Do not hand-patch those mechanical fields before the rebuild script runs.
- Before this step, verify the seed schema file actually exists on disk; do not assume a failed patch or interrupted seed command completed successfully.

## Step 8: Clean Mixed Reading Segments

- Find segments where Chinese cue text and English reading text are mixed together.
- If the Chinese cue is only a leading prefix, merge it into the previous non-reading segment.
- Move the reading segment `startSec` to the first English word timestamp.
- Keep the reading segment `subtitle` and `sourceText` English-only after cleanup.
- Do not leave Chinese cue text inside `PARAGRAPH_READ` or `SENTENCE_READ`.

## Step 9: Align Reading Text with Timed Words

- For every reading segment, rebuild `subtitle` from `wordTimings.text`.
- Keep `sourceText` aligned to the same timed span unless there is a documented reason not to.
- If one sentence is split across multiple reading segments, each segment subtitle must reflect only its own timed range.
- Ensure `wordRange` matches the same English span.
- Ensure `wordTimings.length` matches the number of words covered by `wordRange`.
- After rebuilding reading `wordTimings`, reset that segment's `startSec` and `endSec` to the first and last matched word timestamps.
- If a `READING_CUE` leads into that reading segment, reset the cue `endSec` to the reading segment `startSec`.

## Step 10: Flatten Unwanted Reading Gaps

- Check adjacent English reading segments for small positive gaps.
- If the gap is not intentional, extend the previous segment `endSec` to the next segment `startSec`.
- Do not move a segment earlier than its first word timestamp.
- Do not introduce overlaps.
- If schema timing is flattened but audio is not trimmed, note the sync risk before using it for final rendering.

## Step 11: Fill Runtime-Critical Metadata

- Set `audioTimeline.audioSrc` to a real file under `public/`.
- Set `durationSec` to match the actual runtime audio asset.
- Set `segmentCount` to the final `segments.length`.
- Keep `sourceTimelineFile` and `sourceAudioFile` traceable.
- Update `generatedFrom` and `correction` factually.
- If the refreshed source timeline contains new tail content, append a new schema segment instead of stretching the previous segment.

## Step 12: Link Notes and Highlights

- Add `noteId` to explanation segments that should open a note card.
- Add `sentenceId` where runtime sentence context is needed.
- Add `focusIndices` only from the canonical `words` array.
- Add `grammarBlocks[].indices` only from the same canonical token space.
- Verify all indices stay in range.
- Verify that each note-linked segment is semantically aligned with the linked note title and description, not just structurally linked.
- Judge `MEANING_EXPLAIN` note binding by teaching context, not by a mechanical half-sentence rule.
- If multiple consecutive `MEANING_EXPLAIN` segments together deliver one sentence's full translation, they may share one sentence-level translation note.
- If a segment is only a brief in-passing gloss during a walkthrough and does not need its own note card, it may omit `noteId` instead of reusing a broader translation note.
- Only create a part-scoped translation note such as `First Half Meaning` or `Second Half Meaning` when the teaching unit itself is intentionally scoped to that clause and the note card is meant to explain that clause on its own.
- If a `SUMMARY` segment is only a local wrap-up for the immediately preceding explanation and does not have its own note context, the UI should continue displaying the previous explanation state instead of clearing the note card or sentence anchor.

## Step 13: Run the Final Checks

- JSON parses successfully.
- File is UTF-8 encoded.
- No mojibake remains.
- No placeholder artifacts such as `???` remain.
- No reading segment contains mixed Chinese cue text plus English reading text.
- Every reading `subtitle` matches the exact `wordTimings` text span.
- Every reading `sourceText` matches the same timed span.
- Every note `focusIndices` actually highlights the phrase named by that note title.
- Every note-linked segment teaches the same point named by its linked note title and description.
- Every `MEANING_EXPLAIN` binding makes sense in context: it either points to the intended sentence-level translation note, intentionally omits `noteId`, or uses a deliberate part-scoped translation note.
- No brief gloss segment reuses a broad translation note in a way that makes the note card feel misleading for the current subtitle.
- Every context-only `SUMMARY` that follows an explanation keeps the prior explanation UI state unless it intentionally introduces its own note card or display context.
- Long grammar blocks wrap inside the note card and do not overflow the frame.
- The tallest note card state in the episode is fully visible and not clipped at the bottom.
- `segmentCount === audioTimeline.segments.length`.
- All `noteId` references resolve.
- All `sentenceId` references resolve.
- All word-based indices are valid.
- Segment ordering is monotonic.
- No unintended gaps remain between consecutive reading segments.
- `audioSrc` exists in `public/`.
- `durationSec` matches the intended runtime audio file.
- If the original audio file is still in use, every final segment boundary that affects stage switching is restored to source-audio timing unless the audio was regenerated.
- Every refreshed `READING_CUE` that leads into a reading segment ends exactly where that reading segment begins.
- Every refreshed reading segment `startSec/endSec` equals its first and last word timing.

## Script vs Manual Boundary

The script should generate or rewrite:

- `SRT` parsing
- canonical token regeneration
- reading `wordRange`
- timing-axis rebuild
- `segmentCount`
- `durationSec`
- `sourceTimelineFile`
- timing-free `wordTimings` cleanup when required

The seed generator should generate:

- top-level metadata assembly
- canonical `words` from approved canonical text
- `sentences[].range` from approved sentence text
- one seed segment per reviewed `SRT` cue
- seed-level segment semantics merged from episode data and episode config

The episode seed-data file should own:

- canonical sentences or equivalent canonical text source
- notes
- `audioSrc`
- cue-level semantic overrides such as `noteId`, `sentenceId`, and seed `type` adjustments

Human review or authoring is still required for:

- canonical English text when the source wording is noisy
- `manualBlocks`
- notes
- `noteId`
- grammar note structure
- phrase focus design
- explanation subtitle wording

## Fast Failure Scan

Before finalizing, explicitly scan for these high-risk problems:

- Chinese text turned into mojibake or `???`
- Reading subtitle does not match highlighted words
- One sentence was accidentally split into mismatched subtitle spans
- Chinese cue text remains inside a reading segment
- `wordRange` and `wordTimings` cover different spans
- Explanation segment has no valid `noteId`
- Explanation segment has a valid `noteId`, but the linked note teaches a different point than the segment subtitle
- A brief gloss segment is forced to reuse a broad sentence-level translation note, so the note card overstates what that segment is actually doing
- One full-sentence translation is spoken across multiple consecutive segments, but the schema mechanically splits it into unnecessary `First Half Meaning` / `Second Half Meaning` notes
- A local `SUMMARY` immediately after an explanation clears the note card / stage anchor even though it is only wrapping the same teaching unit
- Audio file exists but does not match the flattened schema timing
- Source files were refreshed, but the schema still uses old `sourceSegmentIndex` values or old split boundaries
- Source file was resegmented, but reading `wordTimings` were copied forward from the old draft instead of rebuilt from the refreshed source
- New tail summary or ending content exists in the refreshed timeline but is missing from the schema

## Output Rule

The final schema must be:

- structurally compatible with the series runtime
- readable as a standalone data file
- traceable back to its source timeline and audio
- free of placeholder text, encoding corruption, and highlight drift
