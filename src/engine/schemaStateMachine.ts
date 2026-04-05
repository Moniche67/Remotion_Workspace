import {STAGE_LABELS} from '../shared/constants';
import type {SchemaData, SchemaSegment, SchemaSegmentType} from './schemaTypes';

export interface SchemaStageInfo {
  segment: SchemaSegment | null;
  segmentIndex: number;
  type: SchemaSegmentType | null;
  progress: number;
  isIntro: boolean;
  isFirstStage: boolean;
  isLastStage: boolean;
}

export const getCurrentSchemaSegmentIndex = (
  currentTimeSec: number,
  segments: SchemaSegment[],
): number => {
  const activeIndex = segments.findIndex((segment) => {
    return currentTimeSec >= segment.startSec && currentTimeSec < segment.endSec;
  });

  if (activeIndex >= 0) {
    return activeIndex;
  }

  let previousIndex = -1;
  for (let index = 0; index < segments.length; index++) {
    if (segments[index].startSec <= currentTimeSec) {
      previousIndex = index;
      continue;
    }
    break;
  }

  return previousIndex;
};

export const getCurrentSchemaSegment = (
  currentTimeSec: number,
  segments: SchemaSegment[],
): SchemaSegment | null => {
  const currentIndex = getCurrentSchemaSegmentIndex(currentTimeSec, segments);
  return currentIndex >= 0 ? segments[currentIndex] ?? null : null;
};

export const getSchemaStageProgress = (
  currentTimeSec: number,
  segment: SchemaSegment | null,
): number => {
  if (!segment) {
    return 0;
  }

  const durationSec = Math.max(segment.endSec - segment.startSec, 0.001);
  return Math.min(Math.max((currentTimeSec - segment.startSec) / durationSec, 0), 1);
};

export const getSchemaStageLabel = (
  stageType: SchemaSegmentType | null,
): string => {
  if (!stageType) {
    return 'Reading';
  }

  return STAGE_LABELS[stageType] ?? 'Reading';
};

export const getSchemaHeaderTitle = (data: SchemaData): string => {
  const chapterPart =
    typeof data.meta.chapter === 'number' ? `Chapter ${data.meta.chapter}` : null;
  const titlePart = data.meta.chapterTitle ?? data.meta.series ?? data.meta.sourceName ?? data.id;

  if (chapterPart) {
    return `${chapterPart} ${titlePart}`;
  }

  return titlePart;
};

export const getSchemaHeaderSubtitle = (data: SchemaData): string => {
  return typeof data.meta.episode === 'number'
    ? `EP${String(data.meta.episode).padStart(2, '0')}`
    : '';
};

export const getSchemaReadingOpacity = (
  frame: number,
  fps: number,
  segments: SchemaSegment[],
): number => {
  void frame;
  void fps;
  void segments;
  return 1;
};

export const getCurrentSchemaStage = (
  frame: number,
  fps: number,
  data: SchemaData,
): SchemaStageInfo => {
  const currentTimeSec = frame / fps;
  const segments = data.audioTimeline.segments;
  const segmentIndex = getCurrentSchemaSegmentIndex(currentTimeSec, segments);
  const segment = segmentIndex >= 0 ? segments[segmentIndex] ?? null : null;
  const type = segment?.type ?? null;

  return {
    segment,
    segmentIndex,
    type,
    progress: getSchemaStageProgress(currentTimeSec, segment),
    isIntro: type === 'INTRO',
    isFirstStage: segmentIndex <= 0,
    isLastStage: segmentIndex >= 0 && segmentIndex === segments.length - 1,
  };
};
