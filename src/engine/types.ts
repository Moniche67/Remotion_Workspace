export type StageType =
  | 'PARAGRAPH_READ'
  | 'SENTENCE_READ'
  | 'PHRASE_EXPLAIN'
  | 'GRAMMAR_EXPLAIN'
  | 'MEANING_EXPLAIN';

export type HighlightMode =
  | 'progressive'
  | 'focus'
  | 'grammar'
  | 'none';

export interface NoteTip {
  prefix: string;
  content: string;
}

export interface NoteTitlePart {
  text: string;
  underline?: boolean;
}

export interface GrammarBlockDisplay {
  text: string;
  label: string;
}

export interface NoteContent {
  label: string;
  title: string;
  titleParts?: NoteTitlePart[];
  description: string;
  tip?: NoteTip | null;
  blocks?: GrammarBlockDisplay[];
}

export interface GrammarBlock {
  indices: number[];
  color: string;
  label: string;
}

export interface ParagraphReadTimeline {
  startFrame: number;
  wordFrames: number[];
}

export interface BaseStage {
  type: StageType;
  startFrame: number;
  endFrame: number;
  subtitle?: string;
}

export interface SentenceReadStage extends BaseStage {
  type: 'SENTENCE_READ';
  wordFrames: number[];
}

export interface PhraseExplainStage extends BaseStage {
  type: 'PHRASE_EXPLAIN';
  focusIndices: number[];
  note: NoteContent;
}

export interface GrammarExplainStage extends BaseStage {
  type: 'GRAMMAR_EXPLAIN';
  grammarBlocks: GrammarBlock[];
  note: NoteContent;
}

export interface MeaningExplainStage extends BaseStage {
  type: 'MEANING_EXPLAIN';
  note: NoteContent;
}

export type ExplainStage =
  | SentenceReadStage
  | PhraseExplainStage
  | GrammarExplainStage
  | MeaningExplainStage;

export interface SentenceExplain {
  sentenceId: string;
  stages: ExplainStage[];
}

export interface PodcastSubtitleRound {
  roundId: number;
  speaker: string;
  text: string;
  durationSec: number;
  startSec: number;
  endSec: number;
}

export interface PodcastTrack {
  audioSrc: string;
  durationSec: number;
  durationFrames: number;
  rounds: PodcastSubtitleRound[];
}

export interface ParagraphMeta {
  book: string;
  chapter: number;
  chapterTitle?: string;
  paragraphIndex?: number;
  paragraph?: number;
  introText?: string;
}

export interface SentenceRange {
  id: string;
  range: [number, number];
  text: string;
}

export interface ParagraphData {
  id: string;
  meta: ParagraphMeta;
  podcast?: PodcastTrack;
  text: string;
  sentences: SentenceRange[];
  words: string[];
  timeline: {
    paragraphRead: ParagraphReadTimeline;
    sentenceExplains: SentenceExplain[];
  };
}

export interface HighlightState {
  mode: HighlightMode;
  readIndex?: number;
  focusIndices?: number[];
  grammarBlocks?: GrammarBlock[];
}

export interface ReadingState {
  stage: StageType;
  stageLabel: string;
  highlight: HighlightState;
  scrollOffset: number;
  note: NoteContent | null;
  noteVisible: boolean;
  subtitle: string;
  subtitleVisible: boolean;
}

export interface WordData {
  text: string;
  index: number;
  phonetic?: string;
}

export interface FrameRange {
  start: number;
  end: number;
}

export function isFrameInRange(frame: number, range: FrameRange): boolean {
  return frame >= range.start && frame < range.end;
}
