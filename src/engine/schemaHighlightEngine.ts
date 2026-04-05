import type { HighlightState } from "./types";
import type { SchemaSegment } from "./schemaTypes";

const READ_SEGMENT_TYPES = new Set(["PARAGRAPH_READ", "SENTENCE_READ"]);
const PASSIVE_PROGRESS_TYPES = new Set([
  "INTRO",
  "READING_CUE",
  "SUMMARY",
]);

const getLastReadIndexBeforeTime = (
  currentTimeSec: number,
  segments: SchemaSegment[],
): number => {
  for (let index = segments.length - 1; index >= 0; index--) {
    const segment = segments[index];
    if (segment.endSec > currentTimeSec) {
      continue;
    }

    if (!READ_SEGMENT_TYPES.has(segment.type)) {
      continue;
    }

    if (segment.wordRange) {
      return segment.wordRange[1];
    }
  }

  return -1;
};

const getSentenceWordRange = (
  sentenceId: string | undefined,
  segments: SchemaSegment[],
): [number, number] | null => {
  if (!sentenceId) {
    return null;
  }

  const ranges = segments
    .filter((segment) => segment.sentenceId === sentenceId && segment.wordRange)
    .map((segment) => segment.wordRange as [number, number]);

  if (ranges.length === 0) {
    return null;
  }

  const start = Math.min(...ranges.map((range) => range[0]));
  const end = Math.max(...ranges.map((range) => range[1]));
  return [start, end];
};

export const calculateSchemaHighlight = (
  currentTimeSec: number,
  segment: SchemaSegment | null,
  segments: SchemaSegment[] = [],
): HighlightState => {
  if (!segment) {
    const lastReadIndex = getLastReadIndexBeforeTime(currentTimeSec, segments);
    return lastReadIndex >= 0
      ? {
          mode: "progressive",
          readIndex: lastReadIndex + 1,
        }
      : { mode: "none" };
  }

  switch (segment.type) {
    case "PARAGRAPH_READ":
    case "SENTENCE_READ": {
      const wordRange = segment.wordRange;
      if (!wordRange) {
        return { mode: "progressive", readIndex: -1 };
      }

      const [startIndex, endIndex] = wordRange;
      const wordCount = endIndex - startIndex + 1;
      const durationSec = Math.max(segment.endSec - segment.startSec, 0.001);
      const progress = Math.min(
        Math.max((currentTimeSec - segment.startSec) / durationSec, 0),
        0.999999,
      );
      const localReadIndex = Math.min(
        wordCount - 1,
        Math.floor(progress * wordCount),
      );

      const currentGlobalReadIndex = startIndex + localReadIndex;

      return {
        mode: "progressive",
        // SentenceRead 的时候也是全局阅读，readIndex 就代表之前长长的累积轨道读到了哪
        readIndex: currentGlobalReadIndex,
        focusIndices:
          segment.type === "SENTENCE_READ"
            ? Array.from({ length: wordCount }, (_, idx) => startIndex + idx)
            : undefined,
      };
    }
    case "PHRASE_EXPLAIN":
      return {
        mode: "focus",
        readIndex: getLastReadIndexBeforeTime(currentTimeSec, segments),
        focusIndices: segment.focusIndices ?? [],
      };
    case "GRAMMAR_EXPLAIN":
      return {
        mode: "grammar",
        readIndex: getLastReadIndexBeforeTime(currentTimeSec, segments),
        grammarBlocks: segment.grammarBlocks ?? [],
      };
    case "MEANING_EXPLAIN": {
      const sentenceRange = getSentenceWordRange(segment.sentenceId, segments);
      if (sentenceRange) {
        const [startIndex, endIndex] = sentenceRange;
        return {
          mode: "progressive",
          readIndex: endIndex + 1,
          focusIndices: Array.from(
            { length: endIndex - startIndex + 1 },
            (_, idx) => startIndex + idx,
          ),
        };
      }
      return { mode: "none" };
    }
    default:
      if (PASSIVE_PROGRESS_TYPES.has(segment.type)) {
        const lastReadIndex = getLastReadIndexBeforeTime(
          currentTimeSec,
          segments,
        );
        return {
          mode: "progressive",
          readIndex: lastReadIndex >= 0 ? lastReadIndex + 1 : -1,
        };
      }
      return { mode: "none" };
  }
};
