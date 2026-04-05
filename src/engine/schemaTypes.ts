import type {GrammarBlock} from './types';

export type SchemaSegmentType =
  | 'INTRO'
  | 'READING_CUE'
  | 'PARAGRAPH_READ'
  | 'SENTENCE_READ'
  | 'PHRASE_EXPLAIN'
  | 'GRAMMAR_EXPLAIN'
  | 'MEANING_EXPLAIN'
  | 'SUMMARY';

export interface SchemaNote {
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

export interface SchemaWordTiming {
  startSec: number;
  endSec: number;
  text?: string;
}

export type SchemaHighlightMode =
  | 'progressive'
  | 'focus'
  | 'grammar'
  | 'none';

export type SchemaProgressUnit = 'word' | 'segment';

export type SchemaTimingMode = 'uniform' | 'word_timestamps';

export interface SchemaSegment {
  id: string;
  type: SchemaSegmentType;
  startSec: number;
  endSec: number;
  subtitle: string;
  sourceSegmentIndex?: number;
  sourceText?: string;
  sentenceId?: string;
  wordRange?: [number, number];
  wordTimings?: SchemaWordTiming[];
  noteId?: string;
  focusIndices?: number[];
  grammarBlocks?: GrammarBlock[];
  highlightMode?: SchemaHighlightMode;
  progressUnit?: SchemaProgressUnit;
  timingMode?: SchemaTimingMode;
}

export interface SchemaMeta {
  series?: string;
  sourceName?: string;
  chapter?: number;
  chapterTitle?: string;
  episode?: number;
  sourceTimelineFile?: string;
  sourceAudioFile?: string;
  generatedFrom?: string;
}

export interface SchemaSentence {
  id: string;
  range: [number, number];
  text: string;
}

export interface SchemaData {
  version?: string;
  id: string;
  meta: SchemaMeta;
  text: string;
  sentences?: SchemaSentence[];
  words: {text: string; phonetic?: string}[];
  notes: SchemaNote[];
  audioTimeline: {
    audioSrc: string;
    durationSec: number;
    segments: SchemaSegment[];
  };
}
