/**
 * 精读视频引擎 - 主 Hook
 * 
 * 整合状态机、高亮、滚动计算，返回完整的阅读状态。
 * 组件只需要调用这个 Hook，即可获得当前帧的所有状态。
 */

import { useCurrentFrame } from 'remotion';
import { useMemo } from 'react';
import type { ReadingState, ParagraphData, NoteContent } from './types';
import { getCurrentStage } from './stateMachine';
import { calculateHighlight } from './highlightEngine';
import { calculateScrollOffset, createScrollConfig } from './scrollEngine';
import { LAYOUT, TEXT_STYLES, STAGE_LABELS } from '../shared/constants';

/**
 * 阅读状态 Hook 配置
 */
export interface UseReadingStateConfig {
  /** 容器宽度覆盖（默认使用 LAYOUT.textStage.w） */
  containerWidth?: number;
  /** 容器高度覆盖（默认使用 LAYOUT.textStage.h） */
  containerHeight?: number;
  /** 字体大小覆盖（默认使用 TEXT_STYLES.stage.fontSize） */
  fontSize?: number;
  /** 内边距（默认 60） */
  padding?: number;
}

/**
 * 阅读状态 Hook
 * 
 * 使用示例：
 * ```tsx
 * import { useReadingState } from '../engine';
 * import { hps01Chapter1Episode01 } from '../data/hp_book1/chapter01';
 * 
 * const MyVideo: React.FC = () => {
 *   const state = useReadingState(hps01Chapter1Episode01);
 *   
 *   return (
 *     <TextStage
 *       words={words}
 *       highlight={state.highlight}
 *       scrollOffset={state.scrollOffset}
 *     />
 *   );
 * };
 * ```
 * 
 * @param data 段落数据
 * @param config 可选配置
 * @returns 完整的阅读状态
 */
export function useReadingState(
  data: ParagraphData,
  config?: UseReadingStateConfig
): ReadingState {
  const frame = useCurrentFrame();

  // 配置参数
  const containerWidth = config?.containerWidth ?? (LAYOUT.textStage.w - (config?.padding ?? 60));
  const containerHeight = config?.containerHeight ?? (LAYOUT.textStage.h - (config?.padding ?? 80));
  const fontSize = config?.fontSize ?? TEXT_STYLES.stage.fontSize;

  // 1. 获取当前阶段
  const stageInfo = getCurrentStage(frame, data);
  const { type: stageType, stage, sentenceIndex, progress } = stageInfo;

  // 获取当前句子 ID（用于 SENTENCE_READ 阶段）
  const currentSentenceId = sentenceIndex >= 0 && sentenceIndex < data.timeline.sentenceExplains.length
    ? data.timeline.sentenceExplains[sentenceIndex].sentenceId
    : undefined;

  // 2. 计算高亮状态
  const highlight = calculateHighlight(
    frame,
    stageType,
    stage,
    data,
    currentSentenceId,
    progress  // 传入进度，用于判断阶段是否已完成
  );

  // 3. 璁＄畻婊氬姩鍋忕Щ
  const scrollConfig = useMemo(() => createScrollConfig(
    containerWidth,
    containerHeight,
    fontSize,
    data.words.length
  ), [containerWidth, containerHeight, fontSize, data.words.length]);

  // 我们需要计算 "上一次真正的阶跃时间" 以便进行平滑插值。
  // 注意在 Remotion 的无状态函数式规范里，不推荐使用 useEffect/useRef 来保存动画状态，
  // 最佳实践是直接从数据源(data)推导：找到当前 readIndex 所属的行是"什么时候开始读的"。
  // 但简便起见且为了平滑，由于每个 frame 是从 0 顺序走，所以实际上 interpolateScroll 需要 prev / target / startFrame。
  
  // 基础的目标偏移量
  const targetScrollOffset = calculateScrollOffset(highlight, scrollConfig);

  // 这里实现一个简单的前向寻址算法寻找当前的滚动的起点帧，或者我们用一种退化的 hack: 
  // 由于 readIndex 是基于 timeline，当 readIndex 跨行时就是滚动时机。
  // 为了绝对避免 "抖动" 问题，我们在渲染级使用 Remotion 的 spring 实现更现代的方法。
  // 但我们不能直接在渲染组件用 hook，所以需要一个能记录上一个状态或者基于帧纯净推导的方式。

  // 暂时保留基础值，实际的平滑将通过在 TextStage 中的 react-spring 处理。等待，前面在 TextStage 移除了原生的 transition。
  // 让我们实现一个简单的基于 Remotion spring 的钩子机制，或者在 useReadingState 中不要乱动。
  // 我将会在 TextStage 里面实现基于 `spring` 和目标的追逐动画！是的。
  
  const scrollOffset = targetScrollOffset;

  // 4. 获取注释内容
  // 只在 PHRASE_EXPLAIN, GRAMMAR_EXPLAIN, MEANING_EXPLAIN 阶段显示注释
  let note: NoteContent | null = null;
  let noteVisible = false;

  const shouldShowNote = stageType === 'PHRASE_EXPLAIN' || 
                         stageType === 'GRAMMAR_EXPLAIN' || 
                         stageType === 'MEANING_EXPLAIN';
  
  if (shouldShowNote && stage && 'note' in stage) {
    note = stage.note;
    noteVisible = true;
  }

  // 5. 获取字幕并做长句拆分处理
  let subtitle = '';
  let subtitleVisible = false;

  if (stage && stage.subtitle) {
    subtitleVisible = true;
    
    // 如果字幕过长（例如超过20个中文字符），根据当前阶段的进度按比例切割展示
    // 英文原文的话长度要适当放宽，由于我们目前的 subtitle 主要为中文解释或者翻译使用，所以默认按字符数处理
    const rawSubtitle = stage.subtitle;
    
    // 放宽拆分阈值：在字号降低到 38px 后，单行通常可以容纳约 26~30 个字符，因此我们提高阈值到 26，并强化拆分算法防截断单词。
    if (rawSubtitle.length > 26 && progress !== undefined) {
      
      let splitMid = Math.floor(rawSubtitle.length / 2);
      
      // 避免把英文单词切开：在拆分点周围寻找最好的空格或标点
      // 1. 优先寻找中间区域（30% - 70%）的中文标点或者英文句子分隔符
      const idealRangeStr = rawSubtitle.substring(Math.floor(rawSubtitle.length * 0.3), Math.floor(rawSubtitle.length * 0.7));
      const punctuationMatch = idealRangeStr.match(/[，。；、？！,.;?!]\s*/);
      
      if (punctuationMatch && punctuationMatch.index !== undefined) {
          splitMid = Math.floor(rawSubtitle.length * 0.3) + punctuationMatch.index + punctuationMatch[0].length;
      } else {
          // 2. 如果没有标点，退而找空格（避免切断英文或拼音单词）
          const spaceMatch = idealRangeStr.match(/\s/);
          if (spaceMatch && spaceMatch.index !== undefined) {
             splitMid = Math.floor(rawSubtitle.length * 0.3) + spaceMatch.index + 1;
          }
      }

      if (progress < 0.5) {
          subtitle = rawSubtitle.substring(0, splitMid).trim();
      } else {
          subtitle = rawSubtitle.substring(splitMid).trim();
      }
    } else {
      subtitle = rawSubtitle;
    }
  }

  // 6. 获取阶段标签
  const stageLabel = STAGE_LABELS[stageType] || 'Reading';

  return {
    stage: stageType,
    stageLabel,
    highlight,
    scrollOffset,
    note,
    noteVisible,
    subtitle,
    subtitleVisible,
  };
}

/**
 * 简化版：只获取高亮状态
 */
export function useHighlightState(data: ParagraphData) {
  const frame = useCurrentFrame();
  const stageInfo = getCurrentStage(frame, data);
  const { type: stageType, stage, sentenceIndex } = stageInfo;
  
  const currentSentenceId = sentenceIndex >= 0 && sentenceIndex < data.timeline.sentenceExplains.length
    ? data.timeline.sentenceExplains[sentenceIndex].sentenceId
    : undefined;

  return calculateHighlight(frame, stageType, stage, data, currentSentenceId);
}

/**
 * 简化版：只获取滚动偏移
 */
export function useScrollOffset(
  data: ParagraphData,
  config?: UseReadingStateConfig
) {
  const frame = useCurrentFrame();
  
  const containerWidth = config?.containerWidth ?? (LAYOUT.textStage.w - (config?.padding ?? 60));
  const containerHeight = config?.containerHeight ?? (LAYOUT.textStage.h - (config?.padding ?? 80));
  const fontSize = config?.fontSize ?? TEXT_STYLES.stage.fontSize;

  const stageInfo = getCurrentStage(frame, data);
  const { type: stageType, stage, sentenceIndex } = stageInfo;
  
  const currentSentenceId = sentenceIndex >= 0 && sentenceIndex < data.timeline.sentenceExplains.length
    ? data.timeline.sentenceExplains[sentenceIndex].sentenceId
    : undefined;

  const highlight = calculateHighlight(frame, stageType, stage, data, currentSentenceId);
  
  const scrollConfig = createScrollConfig(
    containerWidth,
    containerHeight,
    fontSize,
    data.words.length
  );
  
  return calculateScrollOffset(highlight, scrollConfig);
}

/**
 * 简化版：只获取当前阶段信息
 */
export function useCurrentStage(data: ParagraphData) {
  const frame = useCurrentFrame();
  return getCurrentStage(frame, data);
}

/**
 * 简化版：只获取注释内容
 */
export function useNoteContent(data: ParagraphData): {
  note: NoteContent | null;
  visible: boolean;
} {
  const frame = useCurrentFrame();
  const stageInfo = getCurrentStage(frame, data);
  const { stage } = stageInfo;

  if (stage && 'note' in stage) {
    return {
      note: stage.note,
      visible: true,
    };
  }

  return {
    note: null,
    visible: false,
  };
}
