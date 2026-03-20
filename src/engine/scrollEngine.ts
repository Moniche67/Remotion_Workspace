/**
 * 精读视频引擎 - 滚动计算
 * 
 * 计算正文区的滚动偏移量。
 * 
 * 滚动规则：
 * - 只在 progressive（逐字推进）模式下滚动
 * - 当前行最后一个词开始读时触发滚动
 * - 滚动是平滑的，使用 interpolate 进行过渡
 */

import { interpolate } from 'remotion';
import type { HighlightState } from './types';

// ========================================
// 类型定义
// ========================================

/**
 * 滚动配置
 */
export interface ScrollConfig {
  /** 单行行高（像素） */
  lineHeight: number;
  /** 可视区域可显示的行数 */
  visibleLines: number;
  /** 每行大约的词数（估算值） */
  wordsPerLine: number;
  /** 总词数 */
  totalWords: number;
  /** 滚动动画持续帧数 */
  scrollDuration?: number;
}

/**
 * 行位置信息
 */
export interface LineInfo {
  /** 行号（0-based） */
  lineNumber: number;
  /** 该行起始词索引 */
  startWordIndex: number;
  /** 该行结束词索引 */
  endWordIndex: number;
  /** 是否是当前行的最后一个词 */
  isLastWordInLine: boolean;
}

/**
 * 词位置映射（用于精确计算行号）
 */
export interface WordLineMap {
  /** 每个词所在的行号 */
  wordToLine: number[];
  /** 每行的词索引范围 [start, end] */
  lineRanges: [number, number][];
  /** 总行数 */
  totalLines: number;
}

// ========================================
// 核心计算函数
// ========================================

/**
 * 估算词所在的行号
 * 
 * 简单实现：假设每行词数相同
 * 
 * @param wordIndex 词索引
 * @param wordsPerLine 每行词数
 * @returns 行号（0-based）
 */
export function estimateWordLine(wordIndex: number, wordsPerLine: number): number {
  if (wordIndex < 0 || wordsPerLine <= 0) return 0;
  return Math.floor(wordIndex / wordsPerLine);
}

/**
 * 判断词是否是该行的最后一个词
 */
export function isLastWordInLine(
  wordIndex: number,
  wordsPerLine: number
): boolean {
  if (wordIndex < 0 || wordsPerLine <= 0) return false;
  return (wordIndex + 1) % wordsPerLine === 0;
}

/**
 * 计算当前应该滚动的行数
 * 
 * 规则：当前行最后一个词开始读时触发滚动
 * 
 * @param currentWordIndex 当前读到的词索引
 * @param config 滚动配置
 * @returns 应该滚动的行数
 */
export function calculateScrollLines(
  currentWordIndex: number,
  config: ScrollConfig
): number {
  if (currentWordIndex < 0) return 0;

  const { visibleLines, wordsPerLine } = config;

  // 计算当前词所在的行号（0-based）
  const currentLine = estimateWordLine(currentWordIndex, wordsPerLine);

  // 只有当当前行超过可见区域的最后一行时才需要滚动
  // 例如：可见 5 行，当读到第 5 行（index=4）时开始滚动
  if (currentLine < visibleLines - 1) {
    return 0;
  }

  // 计算需要滚动的行数
  // 保持当前行在可见区域的最后一行
  return currentLine - (visibleLines - 1);
}

/**
 * 计算滚动偏移量（像素）
 * 
 * @param highlight 高亮状态
 * @param config 滚动配置
 * @returns 滚动偏移量（像素）
 */
export function calculateScrollOffset(
  highlight: HighlightState,
  config: ScrollConfig
): number {
  const { mode, readIndex } = highlight;

  // 只在 progressive 模式下计算滚动
  if (mode !== 'progressive' || readIndex === undefined || readIndex < 0) {
    return 0;
  }

  const { lineHeight } = config;
  const scrollLines = calculateScrollLines(readIndex, config);

  return scrollLines * lineHeight;
}

/**
 * 计算带动画的滚动偏移量
 * 
 * 使用 Remotion 的 interpolate 进行平滑过渡
 * 
 * @param frame 当前帧
 * @param targetOffset 目标偏移量
 * @param previousOffset 上一个偏移量
 * @param duration 动画持续帧数
 * @param startFrame 动画开始帧
 * @returns 当前帧的偏移量
 */
export function interpolateScroll(
  frame: number,
  targetOffset: number,
  previousOffset: number,
  duration: number,
  startFrame: number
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
    }
  );
}

// ========================================
// 配置生成函数
// ========================================

/**
 * 估算每行词数
 * 
 * 基于容器宽度和平均词宽估算
 * 
 * @param containerWidth 容器宽度（像素）
 * @param fontSize 字体大小（像素）
 * @param avgWordLength 平均词长（字符数），默认 6
 * @returns 估算的每行词数
 */
export function estimateWordsPerLine(
  containerWidth: number,
  fontSize: number,
  avgWordLength: number = 6
): number {
  // 估算单个字符宽度约为字体大小的 0.55 倍（英文）
  const charWidth = fontSize * 0.55;
  // 词宽 = 字符宽度 × 词长 + 空格宽度
  const spaceWidth = fontSize * 0.3;
  const wordWidth = charWidth * avgWordLength + spaceWidth;
  
  // 考虑左右内边距
  const effectiveWidth = containerWidth * 0.9;
  
  return Math.max(1, Math.floor(effectiveWidth / wordWidth));
}

/**
 * 计算可见行数
 * 
 * @param containerHeight 容器高度（像素）
 * @param fontSize 字体大小（像素）
 * @param lineHeightMultiplier 行高倍数，默认 1.6
 * @returns 可见行数
 */
export function calculateVisibleLines(
  containerHeight: number,
  fontSize: number,
  lineHeightMultiplier: number = 1.6
): number {
  const lineHeight = fontSize * lineHeightMultiplier;
  // 考虑上下内边距
  const effectiveHeight = containerHeight * 0.85;
  return Math.max(1, Math.floor(effectiveHeight / lineHeight));
}

/**
 * 计算单行行高
 */
export function calculateLineHeight(
  fontSize: number,
  lineHeightMultiplier: number = 1.6
): number {
  return fontSize * lineHeightMultiplier;
}

/**
 * 生成默认滚动配置
 * 
 * @param containerWidth 容器宽度
 * @param containerHeight 容器高度
 * @param fontSize 字体大小
 * @param totalWords 总词数
 * @param lineHeightMultiplier 行高倍数
 * @returns 滚动配置
 */
export function createScrollConfig(
  containerWidth: number,
  containerHeight: number,
  fontSize: number,
  totalWords: number,
  lineHeightMultiplier: number = 1.6
): ScrollConfig {
  const lineHeight = calculateLineHeight(fontSize, lineHeightMultiplier);
  const visibleLines = calculateVisibleLines(containerHeight, fontSize, lineHeightMultiplier);
  const wordsPerLine = estimateWordsPerLine(containerWidth, fontSize);

  return {
    lineHeight,
    visibleLines,
    wordsPerLine,
    totalWords,
    scrollDuration: 20, // 默认 20 帧过渡
  };
}

// ========================================
// 高级功能：精确词位置映射
// ========================================

/**
 * 根据实际测量的词宽度构建精确的词-行映射
 * 
 * 注意：这个函数需要在 DOM 渲染后才能使用
 * 
 * @param wordWidths 每个词的实际宽度数组
 * @param containerWidth 容器宽度
 * @param spacing 词间距
 * @returns 词位置映射
 */
export function buildWordLineMap(
  wordWidths: number[],
  containerWidth: number,
  spacing: number = 8
): WordLineMap {
  const wordToLine: number[] = [];
  const lineRanges: [number, number][] = [];
  
  let currentLine = 0;
  let currentLineWidth = 0;
  let lineStartIndex = 0;

  for (let i = 0; i < wordWidths.length; i++) {
    const wordWidth = wordWidths[i] + spacing;
    
    // 如果当前词放不下，换行
    if (currentLineWidth + wordWidth > containerWidth && currentLineWidth > 0) {
      // 记录上一行的范围
      lineRanges.push([lineStartIndex, i - 1]);
      
      // 开始新行
      currentLine++;
      currentLineWidth = 0;
      lineStartIndex = i;
    }
    
    wordToLine.push(currentLine);
    currentLineWidth += wordWidth;
  }
  
  // 记录最后一行
  if (lineStartIndex < wordWidths.length) {
    lineRanges.push([lineStartIndex, wordWidths.length - 1]);
  }

  return {
    wordToLine,
    lineRanges,
    totalLines: currentLine + 1,
  };
}

/**
 * 根据词-行映射计算滚动偏移
 */
export function calculateScrollOffsetWithMap(
  currentWordIndex: number,
  wordLineMap: WordLineMap,
  lineHeight: number,
  visibleLines: number
): number {
  if (currentWordIndex < 0 || currentWordIndex >= wordLineMap.wordToLine.length) {
    return 0;
  }

  const currentLine = wordLineMap.wordToLine[currentWordIndex];
  
  if (currentLine < visibleLines - 1) {
    return 0;
  }

  const scrollLines = currentLine - (visibleLines - 1);
  return scrollLines * lineHeight;
}

// ========================================
// 辅助函数
// ========================================

/**
 * 计算内容总高度
 */
export function calculateTotalContentHeight(
  totalWords: number,
  wordsPerLine: number,
  lineHeight: number
): number {
  const totalLines = Math.ceil(totalWords / wordsPerLine);
  return totalLines * lineHeight;
}

/**
 * 判断是否需要滚动
 */
export function needsScroll(
  totalWords: number,
  config: ScrollConfig
): boolean {
  const totalLines = Math.ceil(totalWords / config.wordsPerLine);
  return totalLines > config.visibleLines;
}

/**
 * 获取最大滚动偏移量
 */
export function getMaxScrollOffset(
  totalWords: number,
  config: ScrollConfig
): number {
  const totalLines = Math.ceil(totalWords / config.wordsPerLine);
  const scrollableLines = Math.max(0, totalLines - config.visibleLines);
  return scrollableLines * config.lineHeight;
}
