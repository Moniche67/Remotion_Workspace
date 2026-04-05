import type {
  SchemaData,
  SchemaHighlightMode,
  SchemaMeta,
  SchemaNote,
  SchemaProgressUnit,
  SchemaSegment,
  SchemaTimingMode,
  SchemaWordTiming,
} from '../engine';

export interface RawSchemaNote {
  id: string;
  type: string;
  title: string;
  description: string;
  focusIndices?: number[];
  tip?: {
    prefix: string;
    content: string;
  } | null;
  blocks?: {
    text: string;
    label: string;
  }[];
}

export interface RawSchemaSegment {
  id: string;
  type:
    | 'INTRO'
    | 'READING_CUE'
    | 'PARAGRAPH_READ'
    | 'SENTENCE_READ'
    | 'PHRASE_EXPLAIN'
    | 'GRAMMAR_EXPLAIN'
    | 'MEANING_EXPLAIN'
    | 'SUMMARY';
  startSec: number;
  endSec: number;
  subtitle: string;
  sourceSegmentIndex?: number;
  sourceText?: string;
  sentenceId?: string;
  wordRange?: number[];
  wordTimings?: {
    startSec: number;
    endSec: number;
    text?: string;
  }[];
  noteId?: string;
  focusIndices?: number[];
  grammarBlocks?: {
    indices: number[];
    label: string;
    color: string;
  }[];
  highlightMode?: SchemaHighlightMode;
  progressUnit?: SchemaProgressUnit;
  timingMode?: SchemaTimingMode;
}

export interface RawSchemaDataV1 {
  version: string;
  id: string;
  meta: SchemaMeta & {
    sourceTimelineFile?: string;
    sourceAudioFile?: string;
    generatedFrom?: string;
  };
  text: string;
  sentences?: {
    id: string;
    range: number[];
    text: string;
  }[];
  words: {
    text: string;
    phonetic?: string;
  }[];
  notes: RawSchemaNote[];
  audioTimeline: {
    audioSrc: string;
    durationSec: number;
    segmentCount?: number;
    hasWordTimestamps?: boolean;
    source?: string;
    sourceTimelineFile?: string;
    sourceAudioFile?: string;
    correction?: {
      status: string;
      method: string;
    };
    segments: RawSchemaSegment[];
  };
}

const normalizeNote = (note: RawSchemaNote): SchemaNote => {
  return {
    id: note.id,
    type: note.type,
    title: note.title,
    description: note.description,
    focusIndices: note.focusIndices,
    tip: note.tip ?? null,
    blocks: note.blocks,
  };
};

const normalizeSegment = (segment: RawSchemaSegment): SchemaSegment => {
  const normalizedWordRange =
    segment.wordRange && segment.wordRange.length >= 2
      ? ([segment.wordRange[0], segment.wordRange[1]] as [number, number])
      : undefined;
  const normalizedWordTimings: SchemaWordTiming[] | undefined =
    segment.wordTimings?.map((timing) => ({
      startSec: timing.startSec,
      endSec: timing.endSec,
      text: timing.text,
    }));

  return {
    id: segment.id,
    type: segment.type,
    startSec: segment.startSec,
    endSec: segment.endSec,
    subtitle: segment.subtitle,
    sourceSegmentIndex: segment.sourceSegmentIndex,
    sourceText: segment.sourceText,
    sentenceId: segment.sentenceId,
    wordRange: normalizedWordRange,
    wordTimings: normalizedWordTimings,
    noteId: segment.noteId,
    focusIndices: segment.focusIndices,
    grammarBlocks: segment.grammarBlocks,
    highlightMode: segment.highlightMode,
    progressUnit: segment.progressUnit,
    timingMode: segment.timingMode,
  };
};

export const normalizeSchemaV1 = (raw: RawSchemaDataV1): SchemaData => {
  return {
    version: raw.version,
    id: raw.id,
    meta: {
      series: raw.meta.series,
      sourceName: raw.meta.sourceName,
      chapter: raw.meta.chapter,
      chapterTitle: raw.meta.chapterTitle,
      episode: raw.meta.episode,
      sourceTimelineFile: raw.meta.sourceTimelineFile,
      sourceAudioFile: raw.meta.sourceAudioFile,
      generatedFrom: raw.meta.generatedFrom,
    },
    text: raw.text,
    sentences: raw.sentences?.map((s) => ({
      id: s.id,
      range: [s.range[0], s.range[1]] as [number, number],
      text: s.text,
    })),
    words: raw.words,
    notes: raw.notes.map(normalizeNote),
    audioTimeline: {
      audioSrc: raw.audioTimeline.audioSrc,
      durationSec: raw.audioTimeline.durationSec,
      segments: raw.audioTimeline.segments.map(normalizeSegment),
    },
  };
};
