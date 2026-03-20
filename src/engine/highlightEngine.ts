/**
 * 精读视频引擎 - 高亮计算
 * 
 * 根据当前阶段和帧数计算高亮状态。
 * 
 * 高亮模式：
 * - progressive: 逐字推进（朗读阶段），只有颜色变化，无背景
 * - focus: 焦点高亮（短语讲解），焦点词有背景
 * - grammar: 语法高亮（语法讲解），不同成分不同背景色
 * - none: 无高亮（译文讲解）
 */

import type { 
  HighlightState, 
  HighlightMode, 
  StageType,
  ParagraphData,
  ExplainStage,
  PhraseExplainStage,
  GrammarExplainStage,
  SentenceReadStage,
  SentenceRange,
} from './types';

// ========================================
// 核心计算函数
// ========================================

/**
 * 计算逐字朗读模式下当前读到第几个词
 * 
 * @param frame 当前帧
 * @param wordFrames 每个词的开始帧数组
 * @returns 当前已读到的词索引（-1 表示还没开始）
 */
export function calculateReadIndex(frame: number, wordFrames: number[]): number {
  if (wordFrames.length === 0) return -1;
  
  let readIndex = -1;
  
  for (let i = 0; i < wordFrames.length; i++) {
    if (frame >= wordFrames[i]) {
      readIndex = i;
    } else {
      break;
    }
  }
  
  return readIndex;
}

/**
 * 根据阶段类型获取高亮模式
 */
export function getHighlightMode(stageType: StageType): HighlightMode {
  switch (stageType) {
    case 'PARAGRAPH_READ':
    case 'SENTENCE_READ':
      return 'progressive';
    case 'PHRASE_EXPLAIN':
      return 'focus';
    case 'GRAMMAR_EXPLAIN':
      return 'grammar';
    case 'MEANING_EXPLAIN':
    default:
      return 'none';
  }
}

/**
 * 获取句子的词索引范围
 * 
 * @param sentenceId 句子 ID
 * @param sentences 句子数组
 * @returns 词索引范围 [start, end]，如果找不到返回 null
 */
export function getSentenceWordRange(
  sentenceId: string,
  sentences: SentenceRange[]
): [number, number] | null {
  const sentence = sentences.find(s => s.id === sentenceId);
  return sentence ? sentence.range : null;
}

/**
 * 计算 SENTENCE_READ 阶段的全局词索引
 * 
 * 因为 SENTENCE_READ 的 wordFrames 是相对于句子的，
 * 需要转换为相对于段落的全局索引
 */
export function calculateSentenceReadIndex(
  frame: number,
  stage: SentenceReadStage,
  sentenceRange: [number, number]
): number {
  const localIndex = calculateReadIndex(frame, stage.wordFrames);
  
  if (localIndex < 0) return -1;
  
  // 转换为全局索引
  return sentenceRange[0] + localIndex;
}

// ========================================
// 主计算函数
// ========================================

/**
 * 计算当前帧的高亮状态
 * 
 * @param frame 当前帧
 * @param stageType 当前阶段类型
 * @param stage 当前阶段配置
 * @param data 段落数据
 * @param sentenceId 当前句子 ID（用于 SENTENCE_READ）
 * @param progress 阶段进度（0-1），用于判断阶段是否已完成
 * @returns 高亮状态
 */
export function calculateHighlight(
  frame: number,
  stageType: StageType,
  stage: ExplainStage | null,
  data: ParagraphData,
  sentenceId?: string,
  progress: number = 0
): HighlightState {
  const mode = getHighlightMode(stageType);

  switch (mode) {
    case 'progressive': {
      // 朗读阶段：计算当前读到第几个词
      if (stageType === 'PARAGRAPH_READ') {
        // 整段朗读：直接使用段落的 wordFrames
        const wordFrames = data.timeline.paragraphRead.wordFrames;
        
        // 如果阶段已完成（progress >= 1），强制返回最后一个词
        if (progress >= 1 && wordFrames.length > 0) {
          return {
            mode: 'progressive',
            readIndex: wordFrames.length - 1,
          };
        }
        
        const readIndex = calculateReadIndex(frame, wordFrames);
        
        return {
          mode: 'progressive',
          readIndex,
        };
      } 
      
      if (stageType === 'SENTENCE_READ' && stage?.type === 'SENTENCE_READ') {
        // 单句朗读：需要转换为全局索引
        const sentenceReadStage = stage as SentenceReadStage;
        
        // 找到句子的词范围
        const sentenceRange = sentenceId 
          ? getSentenceWordRange(sentenceId, data.sentences)
          : null;
        
        if (sentenceRange) {
          // 如果阶段已完成（progress >= 1），强制返回句子的最后一个词
          if (progress >= 1) {
            return {
              mode: 'progressive',
              readIndex: sentenceRange[1], // 句子的最后一个词索引
              focusIndices: Array.from(
                { length: sentenceRange[1] - sentenceRange[0] + 1 },
                (_, i) => sentenceRange[0] + i
              ),
            };
          }
          
          const globalReadIndex = calculateSentenceReadIndex(
            frame,
            sentenceReadStage,
            sentenceRange
          );
          
          return {
            mode: 'progressive',
            readIndex: globalReadIndex,
            // 记录当前句子范围，用于渲染时判断哪些词属于当前句子
            focusIndices: Array.from(
              { length: sentenceRange[1] - sentenceRange[0] + 1 },
              (_, i) => sentenceRange[0] + i
            ),
          };
        }
        
        // fallback：直接使用 wordFrames
        if (progress >= 1 && sentenceReadStage.wordFrames.length > 0) {
          return {
            mode: 'progressive',
            readIndex: sentenceReadStage.wordFrames.length - 1,
          };
        }
        
        const readIndex = calculateReadIndex(frame, sentenceReadStage.wordFrames);
        return {
          mode: 'progressive',
          readIndex,
        };
      }
      
      return {
        mode: 'progressive',
        readIndex: -1,
      };
    }
    
    case 'focus': {
      // 短语讲解：返回焦点词索引
      const phraseStage = stage as PhraseExplainStage | null;
      
      return {
        mode: 'focus',
        focusIndices: phraseStage?.focusIndices || [],
      };
    }
    
    case 'grammar': {
      // 语法讲解：返回语法块配置
      const grammarStage = stage as GrammarExplainStage | null;
      
      return {
        mode: 'grammar',
        grammarBlocks: grammarStage?.grammarBlocks || [],
      };
    }
    
    case 'none':
    default:
      return {
        mode: 'none',
      };
  }
}

// ========================================
// 样式计算函数
// ========================================

/**
 * 词的样式结果
 */
export interface WordStyleResult {
  color: string;
  backgroundColor?: string;
  borderRadius?: string;
  padding?: string;
  margin?: string;
  boxShadow?: string;
}

/**
 * 颜色配置
 */
export interface HighlightColors {
  textUnread: string;
  textRead: string;
  highlightBg: string;
  currentWordBg: string;  // 当前词背景色（逐字朗读时）
}

/**
 * 获取单词的样式（基础版本）
 * 
 * @param wordIndex 词索引
 * @param highlight 高亮状态
 * @param colors 颜色配置
 * @returns 样式对象
 */
export function getWordStyle(
  wordIndex: number,
  highlight: HighlightState,
  colors: HighlightColors
): WordStyleResult {
  const { mode, readIndex, focusIndices, grammarBlocks } = highlight;

  switch (mode) {
    case 'progressive': {
      // 逐字推进模式：
      // - 已读词：深色
      // - 当前词：深色 + 暖橙粉背景
      // - 未读词：浅灰色
      // 
      // 两种情况：
      // 1. PARAGRAPH_READ（无 focusIndices）：整段逐字高亮
      // 2. SENTENCE_READ（有 focusIndices）：只高亮当前句子，其他词保持灰色
      
      // 如果有焦点范围限制（SENTENCE_READ）
      if (focusIndices && focusIndices.length > 0) {
        // 不在当前句子范围内的词，始终显示未读色
        if (!focusIndices.includes(wordIndex)) {
          return { color: colors.textUnread };
        }
        // 当前词：有背景高亮
        if (readIndex !== undefined && wordIndex === readIndex) {
          return {
            color: colors.textRead,
            backgroundColor: colors.currentWordBg,
            borderRadius: '4px',
            padding: '2px 4px',
            margin: '0 -4px',
          };
        }
        // 已读词：深色，无背景
        if (readIndex !== undefined && readIndex >= 0 && wordIndex < readIndex) {
          return { color: colors.textRead };
        }
        return { color: colors.textUnread };
      }
      
      // 无焦点范围（PARAGRAPH_READ）：整段逐字高亮
      // 当前词：有背景高亮
      if (readIndex !== undefined && wordIndex === readIndex) {
        return {
          color: colors.textRead,
          backgroundColor: colors.currentWordBg,
          borderRadius: '4px',
          padding: '2px 4px',
          margin: '0 -4px',
        };
      }
      // 已读词：深色，无背景
      if (readIndex !== undefined && readIndex >= 0 && wordIndex < readIndex) {
        return { color: colors.textRead };
      }
      return { color: colors.textUnread };
    }
    
    case 'focus': {
      // 焦点模式：焦点词有背景高亮
      if (focusIndices?.includes(wordIndex)) {
        return {
          color: colors.textRead,
          backgroundColor: colors.highlightBg,
          borderRadius: '4px',
          padding: '2px 4px',
          margin: '0 -4px',
          // 荧光笔晕染效果
          boxShadow: `0 0 0 2px ${colors.highlightBg}`,
        };
      }
      return { color: colors.textUnread };
    }
    
    case 'grammar': {
      // 语法模式：整句用浅绿色背景高亮（和 focus 模式一样）
      // grammarBlocks 中的所有词都高亮
      if (grammarBlocks && grammarBlocks.length > 0) {
        // 收集所有语法块中的词索引
        const allGrammarIndices = grammarBlocks.flatMap(block => block.indices);
        
        if (allGrammarIndices.includes(wordIndex)) {
          return {
            color: colors.textRead,
            backgroundColor: colors.highlightBg,
            borderRadius: '4px',
            padding: '2px 4px',
            margin: '0 -4px',
            boxShadow: `0 0 0 2px ${colors.highlightBg}`,
          };
        }
      }
      return { color: colors.textUnread };
    }
    
    case 'none':
    default:
      // 无高亮模式：所有词显示为已读色
      return { color: colors.textRead };
  }
}

/**
 * 获取单词的样式（增强版本，支持句子范围）
 * 
 * 用于 SENTENCE_READ 阶段，非当前句子的词显示为浅灰色
 * 
 * @param wordIndex 词索引
 * @param highlight 高亮状态
 * @param colors 颜色配置
 * @param currentSentenceRange 当前句子的词索引范围（可选）
 */
export function getWordStyleEnhanced(
  wordIndex: number,
  highlight: HighlightState,
  colors: HighlightColors,
  currentSentenceRange?: [number, number]
): WordStyleResult {
  const { mode, readIndex, focusIndices } = highlight;

  // 如果有句子范围限制，且当前词不在句子范围内
  if (currentSentenceRange) {
    const [start, end] = currentSentenceRange;
    if (wordIndex < start || wordIndex > end) {
      // 不在当前句子范围内的词显示为浅灰
      return { color: colors.textUnread };
    }
  }

  // 对于 SENTENCE_READ 模式的特殊处理
  if (mode === 'progressive' && focusIndices && focusIndices.length > 0) {
    // focusIndices 存储了当前句子的所有词索引
    if (!focusIndices.includes(wordIndex)) {
      // 不在当前句子的词显示为浅灰
      return { color: colors.textUnread };
    }
    
    // 在当前句子内，根据 readIndex 判断
    if (readIndex !== undefined && readIndex >= 0 && wordIndex <= readIndex) {
      return { color: colors.textRead };
    }
    return { color: colors.textUnread };
  }

  // 其他情况使用基础样式计算
  return getWordStyle(wordIndex, highlight, colors);
}

// ========================================
// 辅助函数
// ========================================

/**
 * 检查词是否应该显示为已读
 */
export function isWordRead(
  wordIndex: number,
  highlight: HighlightState
): boolean {
  const { mode, readIndex } = highlight;
  
  if (mode !== 'progressive') return true;
  if (readIndex === undefined || readIndex < 0) return false;
  
  return wordIndex <= readIndex;
}

/**
 * 检查词是否是焦点词
 */
export function isWordFocused(
  wordIndex: number,
  highlight: HighlightState
): boolean {
  const { mode, focusIndices } = highlight;
  
  if (mode !== 'focus') return false;
  
  return focusIndices?.includes(wordIndex) || false;
}

/**
 * 获取词所属的语法块
 */
export function getWordGrammarBlock(
  wordIndex: number,
  highlight: HighlightState
): { color: string; label: string } | null {
  const { mode, grammarBlocks } = highlight;
  
  if (mode !== 'grammar' || !grammarBlocks) return null;
  
  for (const block of grammarBlocks) {
    if (block.indices.includes(wordIndex)) {
      return { color: block.color, label: block.label };
    }
  }
  
  return null;
}
