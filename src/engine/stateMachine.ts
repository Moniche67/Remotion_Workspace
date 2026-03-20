/**
 * 精读视频引擎 - 状态机
 * 
 * 根据当前帧数计算所处的讲解阶段。
 * 
 * 遵循「统一讲解协议」：
 * PARAGRAPH_READ → [SENTENCE_READ → PHRASE_EXPLAIN × N → GRAMMAR_EXPLAIN? → MEANING_EXPLAIN] × M
 */

import type { 
  StageType, 
  ParagraphData, 
  ExplainStage,
  FrameRange,
} from './types';

// ========================================
// 类型定义
// ========================================

/**
 * 当前阶段信息
 */
export interface CurrentStageInfo {
  /** 阶段类型 */
  type: StageType;
  /** 阶段配置（PARAGRAPH_READ 时为 null） */
  stage: ExplainStage | null;
  /** 当前句子索引（PARAGRAPH_READ 时为 -1） */
  sentenceIndex: number;
  /** 当前阶段在句子内的索引 */
  stageIndexInSentence: number;
  /** 是否是最后一个阶段 */
  isLastStage: boolean;
  /** 是否是第一个阶段 */
  isFirstStage: boolean;
  /** 阶段进度（0-1） */
  progress: number;
}

/**
 * 段落朗读阶段信息
 */
export interface ParagraphReadInfo {
  startFrame: number;
  endFrame: number;
  /** 段落朗读后的间隔帧数 */
  gapFrames: number;
}

// ========================================
// 常量
// ========================================

/** 段落朗读结束后到句子讲解开始的默认间隔帧数 */
const DEFAULT_PARAGRAPH_GAP = 30;

// ========================================
// 核心函数
// ========================================

/**
 * 计算段落朗读阶段的帧范围
 */
export function getParagraphReadRange(data: ParagraphData): FrameRange {
  const { paragraphRead } = data.timeline;
  const wordFrames = paragraphRead.wordFrames;
  
  if (wordFrames.length === 0) {
    return { start: 0, end: 0 };
  }
  
  const startFrame = paragraphRead.startFrame;
  // 最后一个词的帧 + 额外时间（让用户看到最后一个词）
  const lastWordFrame = wordFrames[wordFrames.length - 1];
  const endFrame = lastWordFrame + DEFAULT_PARAGRAPH_GAP;
  
  return { start: startFrame, end: endFrame };
}

/**
 * 获取当前帧所处的阶段
 * 
 * 处理策略：
 * - 在阶段范围内：返回当前阶段
 * - 在 gap 期间：返回上一个阶段（progress=1）
 * - 超出所有阶段：返回最后一个阶段（progress=1）
 * 
 * @param frame 当前帧
 * @param data 段落数据
 * @returns 当前阶段信息
 */
export function getCurrentStage(
  frame: number,
  data: ParagraphData
): CurrentStageInfo {
  const { timeline } = data;
  const { sentenceExplains } = timeline;

  // 1. 检查是否在段落朗读之前
  const paragraphReadRange = getParagraphReadRange(data);
  
  if (frame < paragraphReadRange.start) {
    return {
      type: 'PARAGRAPH_READ',
      stage: null,
      sentenceIndex: -1,
      stageIndexInSentence: -1,
      isFirstStage: true,
      isLastStage: false,
      progress: 0,
    };
  }

  // 2. 检查是否在段落朗读阶段
  if (frame >= paragraphReadRange.start && frame < paragraphReadRange.end) {
    const duration = paragraphReadRange.end - paragraphReadRange.start;
    const elapsed = frame - paragraphReadRange.start;
    
    return {
      type: 'PARAGRAPH_READ',
      stage: null,
      sentenceIndex: -1,
      stageIndexInSentence: -1,
      isFirstStage: true,
      isLastStage: sentenceExplains.length === 0,
      progress: duration > 0 ? elapsed / duration : 0,
    };
  }

  // 3. 段落朗读已结束，检查是否有句子讲解
  const totalSentences = sentenceExplains.length;
  
  if (totalSentences === 0) {
    // 没有句子讲解，保持段落朗读结束状态
    return {
      type: 'PARAGRAPH_READ',
      stage: null,
      sentenceIndex: -1,
      stageIndexInSentence: -1,
      isFirstStage: true,
      isLastStage: true,
      progress: 1,
    };
  }

  // 4. 检查是否在第一个句子讲解开始之前（PARAGRAPH_READ 和第一个 stage 之间的 gap）
  const firstStage = sentenceExplains[0]?.stages[0];
  if (firstStage && frame < firstStage.startFrame) {
    // 在 gap 期间，保持 PARAGRAPH_READ 完成状态
    return {
      type: 'PARAGRAPH_READ',
      stage: null,
      sentenceIndex: -1,
      stageIndexInSentence: -1,
      isFirstStage: true,
      isLastStage: false,
      progress: 1,
    };
  }

  // 5. 遍历句子讲解阶段，寻找当前帧所在的阶段或之前的阶段
  let lastMatchedStage: ExplainStage | null = null;
  let lastMatchedSentenceIdx = -1;
  let lastMatchedStageIdx = -1;
  
  for (let sentenceIdx = 0; sentenceIdx < totalSentences; sentenceIdx++) {
    const sentenceExplain = sentenceExplains[sentenceIdx];
    const totalStages = sentenceExplain.stages.length;
    
    for (let stageIdx = 0; stageIdx < totalStages; stageIdx++) {
      const stage = sentenceExplain.stages[stageIdx];
      
      // 如果帧在当前阶段范围内，直接返回
      if (frame >= stage.startFrame && frame < stage.endFrame) {
        const duration = stage.endFrame - stage.startFrame;
        const elapsed = frame - stage.startFrame;
        
        const isLastSentence = sentenceIdx === totalSentences - 1;
        const isLastStageInSentence = stageIdx === totalStages - 1;
        const isOverallLastStage = isLastSentence && isLastStageInSentence;
        
        return {
          type: stage.type,
          stage,
          sentenceIndex: sentenceIdx,
          stageIndexInSentence: stageIdx,
          isFirstStage: false,
          isLastStage: isOverallLastStage,
          progress: duration > 0 ? elapsed / duration : 0,
        };
      }
      
      // 如果帧已经超过这个阶段，记录它作为候选
      if (frame >= stage.endFrame) {
        lastMatchedStage = stage;
        lastMatchedSentenceIdx = sentenceIdx;
        lastMatchedStageIdx = stageIdx;
      }
      
      // 如果帧还没到这个阶段，但已经有候选（说明在 gap 中）
      if (frame < stage.startFrame && lastMatchedStage) {
        const isLastSentence = lastMatchedSentenceIdx === totalSentences - 1;
        const lastSentenceStages = sentenceExplains[lastMatchedSentenceIdx].stages;
        const isLastStageInSentence = lastMatchedStageIdx === lastSentenceStages.length - 1;
        const isOverallLastStage = isLastSentence && isLastStageInSentence;
        
        return {
          type: lastMatchedStage.type,
          stage: lastMatchedStage,
          sentenceIndex: lastMatchedSentenceIdx,
          stageIndexInSentence: lastMatchedStageIdx,
          isFirstStage: false,
          isLastStage: isOverallLastStage,
          progress: 1, // gap 期间，上一阶段进度为 100%
        };
      }
    }
  }

  // 6. 如果超出所有阶段，返回最后一个阶段
  if (lastMatchedStage) {
    return {
      type: lastMatchedStage.type,
      stage: lastMatchedStage,
      sentenceIndex: lastMatchedSentenceIdx,
      stageIndexInSentence: lastMatchedStageIdx,
      isFirstStage: false,
      isLastStage: true,
      progress: 1,
    };
  }

  // 7. 兜底：返回 PARAGRAPH_READ 完成状态
  return {
    type: 'PARAGRAPH_READ',
    stage: null,
    sentenceIndex: -1,
    stageIndexInSentence: -1,
    isFirstStage: true,
    isLastStage: true,
    progress: 1,
  };
}

// ========================================
// 辅助函数
// ========================================

/**
 * 获取指定句子的讲解阶段列表
 */
export function getSentenceStages(
  data: ParagraphData,
  sentenceIndex: number
): ExplainStage[] {
  const sentenceExplain = data.timeline.sentenceExplains[sentenceIndex];
  return sentenceExplain?.stages || [];
}

/**
 * 获取指定句子的特定类型阶段
 */
export function getSentenceStageByType(
  data: ParagraphData,
  sentenceIndex: number,
  stageType: StageType
): ExplainStage | null {
  const stages = getSentenceStages(data, sentenceIndex);
  return stages.find(s => s.type === stageType) || null;
}

/**
 * 获取所有 PHRASE_EXPLAIN 阶段
 */
export function getAllPhraseStages(
  data: ParagraphData,
  sentenceIndex: number
): ExplainStage[] {
  const stages = getSentenceStages(data, sentenceIndex);
  return stages.filter(s => s.type === 'PHRASE_EXPLAIN');
}

/**
 * 计算视频总帧数
 */
export function calculateTotalFrames(data: ParagraphData): number {
  const { sentenceExplains } = data.timeline;
  
  if (sentenceExplains.length === 0) {
    const paragraphRange = getParagraphReadRange(data);
    return paragraphRange.end;
  }
  
  // 找到最后一个阶段的结束帧
  const lastSentence = sentenceExplains[sentenceExplains.length - 1];
  const lastStage = lastSentence.stages[lastSentence.stages.length - 1];
  
  return lastStage?.endFrame || getParagraphReadRange(data).end;
}

/**
 * 获取下一个阶段
 */
export function getNextStage(
  data: ParagraphData,
  currentSentenceIndex: number,
  currentStageIndex: number
): { sentenceIndex: number; stageIndex: number; stage: ExplainStage } | null {
  const { sentenceExplains } = data.timeline;
  
  // 当前句子内的下一个阶段
  const currentSentence = sentenceExplains[currentSentenceIndex];
  if (currentSentence && currentStageIndex + 1 < currentSentence.stages.length) {
    return {
      sentenceIndex: currentSentenceIndex,
      stageIndex: currentStageIndex + 1,
      stage: currentSentence.stages[currentStageIndex + 1],
    };
  }
  
  // 下一个句子的第一个阶段
  const nextSentence = sentenceExplains[currentSentenceIndex + 1];
  if (nextSentence && nextSentence.stages.length > 0) {
    return {
      sentenceIndex: currentSentenceIndex + 1,
      stageIndex: 0,
      stage: nextSentence.stages[0],
    };
  }
  
  return null;
}

/**
 * 获取上一个阶段
 */
export function getPreviousStage(
  data: ParagraphData,
  currentSentenceIndex: number,
  currentStageIndex: number
): { sentenceIndex: number; stageIndex: number; stage: ExplainStage } | null {
  const { sentenceExplains } = data.timeline;
  
  // 当前句子内的上一个阶段
  if (currentStageIndex > 0) {
    const currentSentence = sentenceExplains[currentSentenceIndex];
    return {
      sentenceIndex: currentSentenceIndex,
      stageIndex: currentStageIndex - 1,
      stage: currentSentence.stages[currentStageIndex - 1],
    };
  }
  
  // 上一个句子的最后一个阶段
  const prevSentence = sentenceExplains[currentSentenceIndex - 1];
  if (prevSentence && prevSentence.stages.length > 0) {
    const lastIdx = prevSentence.stages.length - 1;
    return {
      sentenceIndex: currentSentenceIndex - 1,
      stageIndex: lastIdx,
      stage: prevSentence.stages[lastIdx],
    };
  }
  
  return null;
}

/**
 * 检查帧是否在指定阶段内
 */
export function isFrameInStage(
  frame: number,
  stage: ExplainStage
): boolean {
  return frame >= stage.startFrame && frame < stage.endFrame;
}

/**
 * 检查帧是否在段落朗读阶段
 */
export function isFrameInParagraphRead(
  frame: number,
  data: ParagraphData
): boolean {
  const range = getParagraphReadRange(data);
  return frame >= range.start && frame < range.end;
}

/**
 * 获取阶段类型的显示名称
 */
export function getStageDisplayName(stageType: StageType): string {
  const names: Record<StageType, string> = {
    PARAGRAPH_READ: '段落朗读',
    SENTENCE_READ: '原句朗读',
    PHRASE_EXPLAIN: '短语讲解',
    GRAMMAR_EXPLAIN: '语法讲解',
    MEANING_EXPLAIN: '译文讲解',
  };
  return names[stageType] || stageType;
}

/**
 * 获取阶段类型的英文标签
 */
export function getStageLabel(stageType: StageType): string {
  const labels: Record<StageType, string> = {
    PARAGRAPH_READ: 'Reading',
    SENTENCE_READ: 'Reading',
    PHRASE_EXPLAIN: 'Phrase',
    GRAMMAR_EXPLAIN: 'Grammar',
    MEANING_EXPLAIN: 'Translation',
  };
  return labels[stageType] || 'Reading';
}

// ========================================
// 调试辅助
// ========================================

/**
 * 打印时间轴信息（调试用）
 */
export function debugPrintTimeline(data: ParagraphData): void {
  console.log('=== Timeline Debug ===');
  
  const paragraphRange = getParagraphReadRange(data);
  console.log(`PARAGRAPH_READ: ${paragraphRange.start} - ${paragraphRange.end}`);
  
  data.timeline.sentenceExplains.forEach((sentence, sIdx) => {
    console.log(`\nSentence ${sIdx + 1} (${sentence.sentenceId}):`);
    sentence.stages.forEach((stage, stIdx) => {
      console.log(`  [${stIdx}] ${stage.type}: ${stage.startFrame} - ${stage.endFrame}`);
    });
  });
  
  console.log(`\nTotal frames: ${calculateTotalFrames(data)}`);
  console.log('=== End Debug ===');
}
