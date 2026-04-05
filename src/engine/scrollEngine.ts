import {interpolate} from 'remotion';
import type {SchemaSegment} from './schemaTypes';
import type {HighlightState} from './types';

export interface ScrollConfig {
  lineHeight: number;
  visibleLines: number;
  wordsPerLine: number;
  totalWords: number;
  words?: {text: string; phonetic?: string}[];
  containerWidth?: number;
  fontSize?: number;
  fontFamily?: string;
  wordGap?: number;
  scrollDuration?: number;
}

export interface ScrollRuntimeContext {
  currentTimeSec?: number;
  fps?: number;
  segments?: SchemaSegment[];
  preferredIndex?: number;
}

export interface LineInfo {
  lineNumber: number;
  startWordIndex: number;
  endWordIndex: number;
  isLastWordInLine: boolean;
}

export interface WordLineMap {
  wordToLine: number[];
  lineRanges: [number, number][];
  totalLines: number;
}

interface WordTimingRange {
  startSec: number;
  endSec: number;
}

const READ_SEGMENT_TYPES = new Set(['PARAGRAPH_READ', 'SENTENCE_READ']);

export function estimateWordLine(wordIndex: number, wordsPerLine: number): number {
  if (wordIndex < 0 || wordsPerLine <= 0) {
    return 0;
  }

  return Math.floor(wordIndex / wordsPerLine);
}

export function isLastWordInLine(
  wordIndex: number,
  wordsPerLine: number,
): boolean {
  if (wordIndex < 0 || wordsPerLine <= 0) {
    return false;
  }

  return (wordIndex + 1) % wordsPerLine === 0;
}

let measurementCanvas: HTMLCanvasElement | null = null;

const getMeasurementContext = (): CanvasRenderingContext2D | null => {
  if (typeof document === 'undefined') {
    return null;
  }

  if (!measurementCanvas) {
    measurementCanvas = document.createElement('canvas');
  }

  return measurementCanvas.getContext('2d');
};

const estimateWordVisualWidth = (word: string, fontSize: number): number => {
  let width = 0;

  for (const char of word) {
    if (/[A-Z]/.test(char)) {
      width += fontSize * 0.42;
    } else if (/[a-z]/.test(char)) {
      width += fontSize * 0.31;
    } else if (/[0-9]/.test(char)) {
      width += fontSize * 0.3;
    } else if (/[.,;:'"!?]/.test(char)) {
      width += fontSize * 0.14;
    } else if (char === '-' || char === '–' || char === '—') {
      width += fontSize * 0.2;
    } else {
      width += fontSize * 0.28;
    }
  }

  return width;
};

const measureWordVisualWidth = (
  word: string,
  fontSize: number,
  fontFamily: string,
): number => {
  const context = getMeasurementContext();
  if (!context) {
    return estimateWordVisualWidth(word, fontSize);
  }

  context.font = `400 ${fontSize}px ${fontFamily}`;
  return context.measureText(word).width;
};

const buildEstimatedLineMap = (
  totalWords: number,
  wordsPerLine: number,
  words?: {text: string; phonetic?: string}[],
  containerWidth?: number,
  fontSize: number = 40,
  fontFamily: string = 'serif',
  wordGap: number = 10,
): WordLineMap => {
  const safeWordsPerLine = Math.max(wordsPerLine, 1);
  const wordToLine: number[] = [];
  const lineRanges: [number, number][] = [];

  if (totalWords <= 0) {
    return {
      wordToLine,
      lineRanges,
      totalLines: 0,
    };
  }

  if (words && words.length === totalWords && containerWidth && containerWidth > 0) {
    const usableWidth = containerWidth;
    let lineStart = 0;
    let lineWidth = 0;
    let lineNumber = 0;

    for (let index = 0; index < totalWords; index++) {
      const wordWidth = measureWordVisualWidth(words[index].text, fontSize, fontFamily);
      const nextWidth = lineWidth === 0 ? wordWidth : lineWidth + wordGap + wordWidth;

      if (lineWidth > 0 && nextWidth > usableWidth) {
        lineRanges.push([lineStart, index - 1]);
        lineNumber++;
        lineStart = index;
        lineWidth = wordWidth;
      } else {
        lineWidth = nextWidth;
      }

      wordToLine[index] = lineNumber;
    }

    lineRanges.push([lineStart, totalWords - 1]);

    return {
      wordToLine,
      lineRanges,
      totalLines: lineRanges.length,
    };
  }

  for (let start = 0; start < totalWords; start += safeWordsPerLine) {
    const end = Math.min(totalWords - 1, start + safeWordsPerLine - 1);
    lineRanges.push([start, end]);
    const lineNumber = lineRanges.length - 1;

    for (let index = start; index <= end; index++) {
      wordToLine[index] = lineNumber;
    }
  }

  return {
    wordToLine,
    lineRanges,
    totalLines: lineRanges.length,
  };
};

const getPagingInfo = (totalLines: number, visibleLines: number) => {
  const pageStep = Math.max(visibleLines - 1, 1);
  const maxScrollLines = Math.max(0, totalLines - 1);
  return {pageStep, maxScrollLines};
};

const getScrollOffsetForIndex = (
  targetWordIndex: number,
  lineMap: WordLineMap,
  config: ScrollConfig,
): number => {
  if (targetWordIndex < 0 || targetWordIndex >= config.totalWords) {
    return 0;
  }

  const currentLine = lineMap.wordToLine[targetWordIndex] ?? 0;
  if (currentLine < config.visibleLines - 1) {
    return 0;
  }

  const {pageStep, maxScrollLines} = getPagingInfo(
    lineMap.totalLines,
    config.visibleLines,
  );
  const currentPage = Math.floor(currentLine / pageStep);
  return Math.min(currentPage * pageStep, maxScrollLines) * config.lineHeight;
};

export function calculateScrollLines(
  currentWordIndex: number,
  config: ScrollConfig,
): number {
  if (currentWordIndex < 0) {
    return 0;
  }

  const lineMap = buildEstimatedLineMap(
    config.totalWords,
    config.wordsPerLine,
    config.words,
    config.containerWidth,
    config.fontSize ?? 40,
    config.fontFamily,
    config.wordGap,
  );

  if (lineMap.totalLines <= config.visibleLines) {
    return 0;
  }

  const currentLine =
    lineMap.wordToLine[Math.min(currentWordIndex, config.totalWords - 1)] ?? 0;

  if (currentLine < config.visibleLines - 1) {
    return 0;
  }

  const {pageStep, maxScrollLines} = getPagingInfo(
    lineMap.totalLines,
    config.visibleLines,
  );
  const currentPage = Math.floor(currentLine / pageStep);
  return Math.min(currentPage * pageStep, maxScrollLines);
}

const buildWordTimingRanges = (
  segments: SchemaSegment[],
  totalWords: number,
): Array<WordTimingRange | null> => {
  const timingRanges: Array<WordTimingRange | null> = Array.from(
    {length: totalWords},
    () => null,
  );

  const readSegments = segments
    .filter((segment) => {
      return (
        READ_SEGMENT_TYPES.has(segment.type) &&
        !!segment.wordRange &&
        !!segment.wordTimings &&
        segment.wordTimings.length === segment.wordRange[1] - segment.wordRange[0] + 1
      );
    })
    .sort((left, right) => left.startSec - right.startSec);

  for (const segment of readSegments) {
    const [startIndex] = segment.wordRange as [number, number];

    for (let offset = 0; offset < segment.wordTimings!.length; offset++) {
      const wordIndex = startIndex + offset;
      if (wordIndex < 0 || wordIndex >= totalWords) {
        continue;
      }

      const timing = segment.wordTimings![offset];
      const existing = timingRanges[wordIndex];

      if (!existing || timing.startSec < existing.startSec) {
        timingRanges[wordIndex] = {
          startSec: timing.startSec,
          endSec: timing.endSec,
        };
      }
    }
  }

  return timingRanges;
};

const getLineTimingRange = (
  lineNumber: number,
  lineMap: WordLineMap,
  wordTimings: Array<WordTimingRange | null>,
): WordTimingRange | null => {
  const lineRange = lineMap.lineRanges[lineNumber];
  if (!lineRange) {
    return null;
  }

  const [startIndex, endIndex] = lineRange;
  let startSec: number | null = null;
  let endSec: number | null = null;

  for (let index = startIndex; index <= endIndex; index++) {
    const timing = wordTimings[index];
    if (!timing) {
      continue;
    }

    if (startSec === null || timing.startSec < startSec) {
      startSec = timing.startSec;
    }

    if (endSec === null || timing.endSec > endSec) {
      endSec = timing.endSec;
    }
  }

  if (startSec === null || endSec === null) {
    return null;
  }

  return {startSec, endSec};
};

export function calculateScrollOffset(
  highlight: HighlightState,
  config: ScrollConfig,
  runtime?: ScrollRuntimeContext,
): number {
  const {readIndex} = highlight;

  if (readIndex === undefined || readIndex < 0) {
    return 0;
  }

  const lineMap = buildEstimatedLineMap(
    config.totalWords,
    config.wordsPerLine,
    config.words,
    config.containerWidth,
    config.fontSize ?? 40,
    config.fontFamily,
    config.wordGap,
  );

  if (lineMap.totalLines <= config.visibleLines) {
    return 0;
  }

  if (runtime?.preferredIndex !== undefined) {
    return getScrollOffsetForIndex(
      Math.min(Math.max(runtime.preferredIndex, 0), config.totalWords - 1),
      lineMap,
      config,
    );
  }

  const currentWordIndex = Math.min(readIndex, config.totalWords - 1);
  const currentLine = lineMap.wordToLine[currentWordIndex] ?? 0;
  const {pageStep, maxScrollLines} = getPagingInfo(
    lineMap.totalLines,
    config.visibleLines,
  );

  if (currentLine < config.visibleLines - 1 || maxScrollLines <= 0) {
    return 0;
  }

  const maxPage = Math.ceil(maxScrollLines / pageStep);
  const currentPage = Math.min(Math.floor(currentLine / pageStep), maxPage);
  const targetScrollLines = Math.min(currentPage * pageStep, maxScrollLines);
  const targetOffset = targetScrollLines * config.lineHeight;

  if (!runtime?.segments || runtime.currentTimeSec === undefined || currentPage === 0) {
    return targetOffset;
  }

  const triggerLine = currentPage * pageStep;
  const triggerTiming = getLineTimingRange(
    triggerLine,
    lineMap,
    buildWordTimingRanges(runtime.segments, config.totalWords),
  );

  if (!triggerTiming) {
    return targetOffset;
  }

  const previousScrollLines = Math.min((currentPage - 1) * pageStep, maxScrollLines);
  const previousOffset = previousScrollLines * config.lineHeight;

  if (runtime.currentTimeSec <= triggerTiming.startSec) {
    return previousOffset;
  }

  return targetOffset;
}

export function interpolateScroll(
  frame: number,
  targetOffset: number,
  previousOffset: number,
  duration: number,
  startFrame: number,
): number {
  if (frame < startFrame) {
    return previousOffset;
  }

  if (frame >= startFrame + duration) {
    return targetOffset;
  }

  return interpolate(
    frame,
    [startFrame, startFrame + duration],
    [previousOffset, targetOffset],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );
}

export function estimateWordsPerLine(
  containerWidth: number,
  fontSize: number,
  avgWordLength: number = 6,
): number {
  const charWidth = fontSize * 0.55;
  const spaceWidth = fontSize * 0.3;
  const wordWidth = charWidth * avgWordLength + spaceWidth;
  const effectiveWidth = containerWidth * 0.9;

  return Math.max(1, Math.floor(effectiveWidth / wordWidth));
}

export function calculateVisibleLines(
  containerHeight: number,
  fontSize: number,
  lineHeightMultiplier: number = 1.6,
  heightUsageRatio: number = 0.85,
): number {
  const lineHeight = fontSize * lineHeightMultiplier;
  const effectiveHeight = containerHeight * heightUsageRatio;
  return Math.max(1, Math.floor(effectiveHeight / lineHeight));
}

export function calculateLineHeight(
  fontSize: number,
  lineHeightMultiplier: number = 1.6,
): number {
  return fontSize * lineHeightMultiplier;
}

export function createScrollConfig(
  containerWidth: number,
  containerHeight: number,
  fontSize: number,
  totalWords: number,
  words?: {text: string; phonetic?: string}[],
  lineHeightMultiplier: number = 1.6,
  heightUsageRatio: number = 0.85,
  fontFamily: string = 'serif',
  wordGap: number = 10,
): ScrollConfig {
  const lineHeight = calculateLineHeight(fontSize, lineHeightMultiplier);
  const visibleLines = calculateVisibleLines(
    containerHeight,
    fontSize,
    lineHeightMultiplier,
    heightUsageRatio,
  );
  const wordsPerLine = estimateWordsPerLine(containerWidth, fontSize);

  return {
    lineHeight,
    visibleLines,
    wordsPerLine,
    totalWords,
    words,
    containerWidth,
    fontSize,
    fontFamily,
    wordGap,
    scrollDuration: 20,
  };
}

export function buildWordLineMap(
  wordWidths: number[],
  containerWidth: number,
  spacing: number = 8,
): WordLineMap {
  const wordToLine: number[] = [];
  const lineRanges: [number, number][] = [];

  let currentLine = 0;
  let currentLineWidth = 0;
  let lineStartIndex = 0;

  for (let i = 0; i < wordWidths.length; i++) {
    const wordWidth = wordWidths[i] + spacing;

    if (currentLineWidth + wordWidth > containerWidth && currentLineWidth > 0) {
      lineRanges.push([lineStartIndex, i - 1]);
      currentLine++;
      currentLineWidth = 0;
      lineStartIndex = i;
    }

    wordToLine.push(currentLine);
    currentLineWidth += wordWidth;
  }

  if (lineStartIndex < wordWidths.length) {
    lineRanges.push([lineStartIndex, wordWidths.length - 1]);
  }

  return {
    wordToLine,
    lineRanges,
    totalLines: currentLine + 1,
  };
}

export function calculateScrollOffsetWithMap(
  currentWordIndex: number,
  wordLineMap: WordLineMap,
  lineHeight: number,
  visibleLines: number,
): number {
  if (currentWordIndex < 0 || currentWordIndex >= wordLineMap.wordToLine.length) {
    return 0;
  }

  const currentLine = wordLineMap.wordToLine[currentWordIndex];
  if (currentLine < visibleLines - 1) {
    return 0;
  }

  const {pageStep, maxScrollLines} = getPagingInfo(
    wordLineMap.totalLines,
    visibleLines,
  );
  const currentPage = Math.floor(currentLine / pageStep);
  return Math.min(currentPage * pageStep, maxScrollLines) * lineHeight;
}

export function calculateTotalContentHeight(
  totalWords: number,
  wordsPerLine: number,
  lineHeight: number,
): number {
  const totalLines = Math.ceil(totalWords / wordsPerLine);
  return totalLines * lineHeight;
}

export function needsScroll(
  totalWords: number,
  config: ScrollConfig,
): boolean {
  const totalLines = Math.ceil(totalWords / config.wordsPerLine);
  return totalLines > config.visibleLines;
}

export function getMaxScrollOffset(
  totalWords: number,
  config: ScrollConfig,
): number {
  const totalLines = Math.ceil(totalWords / config.wordsPerLine);
  const scrollableLines = Math.max(0, totalLines - config.visibleLines);
  return scrollableLines * config.lineHeight;
}

export function resolveScrollConfig(
  containerHeight: number,
  containerWidth: number,
  totalWords: number,
  words?: {text: string; phonetic?: string}[],
  fontSize: number = 40,
  fontFamily: string = 'serif',
  lineHeightMultiplier: number = 1.6,
  wordGap: number = 10,
): ScrollConfig {
  const lineHeight = calculateLineHeight(fontSize, lineHeightMultiplier);
  const visibleLines = calculateVisibleLines(
    containerHeight,
    fontSize,
    lineHeightMultiplier,
  );
  const wordsPerLine = estimateWordsPerLine(containerWidth, fontSize);

  return {
    lineHeight,
    visibleLines,
    wordsPerLine,
    totalWords,
    words,
    containerWidth,
    fontSize,
    fontFamily,
    wordGap,
    scrollDuration: 20,
  };
}
