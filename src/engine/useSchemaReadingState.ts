import {useCurrentFrame, useVideoConfig} from 'remotion';
import {FONTS, TEXT_STYLES, getTextStageViewportMetrics} from '../shared/constants';
import {calculateScrollOffset, createScrollConfig} from './scrollEngine';
import type {HighlightState, NoteContent} from './types';
import type {SchemaData, SchemaNote, SchemaSegment} from './schemaTypes';
import {
  getCurrentSchemaStage,
  getSchemaHeaderSubtitle,
  getSchemaHeaderTitle,
  getSchemaReadingOpacity,
  getSchemaStageLabel,
} from './schemaStateMachine';
import {calculateSchemaHighlight} from './schemaHighlightEngine';

const EXPLANATION_SEGMENT_TYPES = new Set([
  'PHRASE_EXPLAIN',
  'GRAMMAR_EXPLAIN',
  'MEANING_EXPLAIN',
]);

export interface SchemaReadingState {
  currentSegment: SchemaSegment | null;
  currentHighlight: HighlightState;
  currentNote: NoteContent | null;
  scrollOffset: number;
  stageLabel: string;
  seriesTitle: string;
  subtitle: string;
  readingOpacity: number;
}

const mapNoteTypeToLabel = (type: string): string => {
  switch (type) {
    case 'GRAMMAR':
      return 'GRAMMAR';
    case 'TRANSLATION':
      return 'TRANSLATION';
    default:
      return type;
  }
};

const buildNoteContent = (note: SchemaNote | undefined): NoteContent | null => {
  if (!note) {
    return null;
  }

  return {
    label: mapNoteTypeToLabel(note.type),
    title: note.title,
    description: note.description,
    tip: note.tip ?? null,
    blocks: note.blocks,
  };
};

const getSentenceStartIndex = (
  sentenceId: string | undefined,
  data: SchemaData,
): number | undefined => {
  if (!sentenceId) {
    return undefined;
  }

  const ranges = data.audioTimeline.segments
    .filter((item) => item.sentenceId === sentenceId && item.wordRange)
    .map((item) => item.wordRange as [number, number]);

  if (ranges.length === 0) {
    return undefined;
  }

  return Math.min(...ranges.map((range) => range[0]));
};

const hasOwnDisplayContext = (segment: SchemaSegment): boolean => {
  return Boolean(
    segment.noteId ||
      segment.sentenceId ||
      (segment.focusIndices && segment.focusIndices.length > 0) ||
      (segment.grammarBlocks && segment.grammarBlocks.length > 0),
  );
};

const resolveDisplaySegment = (
  currentSegment: SchemaSegment | null,
  segments: SchemaSegment[],
  currentSegmentIndex: number,
): SchemaSegment | null => {
  if (!currentSegment || currentSegment.type !== 'SUMMARY' || hasOwnDisplayContext(currentSegment)) {
    return currentSegment;
  }

  for (let index = currentSegmentIndex - 1; index >= 0; index--) {
    const candidate = segments[index];
    if (!candidate) {
      break;
    }

    if (candidate.type === 'SUMMARY' && !hasOwnDisplayContext(candidate)) {
      continue;
    }

    if (EXPLANATION_SEGMENT_TYPES.has(candidate.type)) {
      return candidate;
    }

    break;
  }

  return currentSegment;
};

export const useSchemaReadingState = (data: SchemaData): SchemaReadingState => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const currentTimeSec = frame / fps;
  const stageInfo = getCurrentSchemaStage(frame, fps, data);
  const currentSegment = stageInfo.segment;
  const displaySegment = resolveDisplaySegment(
    currentSegment,
    data.audioTimeline.segments,
    stageInfo.segmentIndex,
  );
  const currentHighlight = calculateSchemaHighlight(
    currentTimeSec,
    displaySegment,
    data.audioTimeline.segments,
  );
  const textStageMetrics = getTextStageViewportMetrics();
  const currentNote = buildNoteContent(
    data.notes.find((note) => note.id === displaySegment?.noteId),
  );
  // 对于 PHRASE_EXPLAIN / GRAMMAR_EXPLAIN / MEANING_EXPLAIN 阶段：
  // 优先使用 focusIndices[0] 作为滚动目标，确保焦点词在可视区域内
  // 如果没有 focusIndices，则回退到句子起始位置
  const preferredScrollIndex =
    displaySegment &&
    displaySegment.type !== 'PARAGRAPH_READ' &&
    displaySegment.type !== 'SENTENCE_READ'
      ? (displaySegment.focusIndices?.[0] ?? getSentenceStartIndex(displaySegment.sentenceId, data))
      : undefined;
  const scrollConfig = createScrollConfig(
    textStageMetrics.contentWidth,
    textStageMetrics.textViewportHeight,
    TEXT_STYLES.stage.fontSize,
    data.words.length,
    data.words,
    TEXT_STYLES.stage.lineHeight,
    1,
    FONTS.serif,
    14,
  );

  return {
    currentSegment,
    currentHighlight,
    currentNote,
    scrollOffset: calculateScrollOffset(currentHighlight, scrollConfig, {
      currentTimeSec,
      fps,
      segments: data.audioTimeline.segments,
      preferredIndex: preferredScrollIndex,
    }),
    stageLabel: getSchemaStageLabel(displaySegment?.type ?? stageInfo.type),
    seriesTitle: getSchemaHeaderTitle(data),
    subtitle: getSchemaHeaderSubtitle(data),
    readingOpacity: getSchemaReadingOpacity(frame, fps, data.audioTimeline.segments),
  };
};
