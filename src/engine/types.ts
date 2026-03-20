/**
 * 精读视频引擎 - 类型定义
 * 
 * 这是流程引擎层的核心类型文件，定义了所有数据结构和状态接口。
 * 所有组件和引擎模块都应该从这里导入类型。
 */

// ========================================
// 阶段类型定义
// ========================================

/**
 * 讲解阶段类型
 * 遵循「统一讲解协议」的固定流程
 */
export type StageType =
  | 'PARAGRAPH_READ'    // 整段朗读：逐字推进，无背景高亮
  | 'SENTENCE_READ'     // 单句朗读：逐字推进，无背景高亮
  | 'PHRASE_EXPLAIN'    // 短语/词汇/语气讲解：焦点词高亮
  | 'GRAMMAR_EXPLAIN'   // 语法结构讲解：多色块标注（可选）
  | 'MEANING_EXPLAIN';  // 译文讲解：显示中文译文

/**
 * 高亮模式类型
 */
export type HighlightMode =
  | 'progressive'  // 逐字推进模式（朗读阶段）
  | 'focus'        // 焦点高亮模式（短语讲解）
  | 'grammar'      // 语法高亮模式（语法讲解）
  | 'none';        // 无高亮（译文讲解）

// ========================================
// 注释卡内容类型
// ========================================

/**
 * Note 提示内容
 */
export interface NoteTip {
  prefix: string;   // 前缀，如 "Note:" 或 "语气:"
  content: string;  // 提示内容
}

/**
 * 标题分段（支持下划线）
 */
export interface NoteTitlePart {
  text: string;
  underline?: boolean;
}

/**
 * 语法块展示（用于注释卡）
 */
export interface GrammarBlockDisplay {
  text: string;
  label: string;
}

/**
 * 注释卡完整内容
 */
export interface NoteContent {
  label: string;                    // 标签：PHRASE | EXPRESSION | TONE | GRAMMAR | 译文
  title: string;                    // 主标题
  titleParts?: NoteTitlePart[];     // 可选：分段标题（带下划线）
  description: string;              // 主要描述/解释
  tip?: NoteTip | null;             // 可选：额外提示
  blocks?: GrammarBlockDisplay[];   // 可选：语法块列表（GRAMMAR 模式）
}

// ========================================
// 高亮配置类型
// ========================================

/**
 * 语法块配置（用于正文区渲染）
 */
export interface GrammarBlock {
  indices: number[];  // 词索引数组
  color: string;      // 背景颜色
  label: string;      // 成分标签，如 "主语"、"谓语"
}

// ========================================
// 时间轴相关类型
// ========================================

/**
 * 段落朗读时间轴
 */
export interface ParagraphReadTimeline {
  startFrame: number;
  wordFrames: number[];  // 每个词开始朗读的帧数
}

/**
 * 基础阶段配置
 */
export interface BaseStage {
  type: StageType;
  startFrame: number;
  endFrame: number;
  subtitle?: string;
}

/**
 * 单句朗读阶段
 */
export interface SentenceReadStage extends BaseStage {
  type: 'SENTENCE_READ';
  wordFrames: number[];  // 该句内每个词的朗读时间
}

/**
 * 短语讲解阶段
 */
export interface PhraseExplainStage extends BaseStage {
  type: 'PHRASE_EXPLAIN';
  focusIndices: number[];  // 高亮的词索引
  note: NoteContent;
}

/**
 * 语法讲解阶段
 */
export interface GrammarExplainStage extends BaseStage {
  type: 'GRAMMAR_EXPLAIN';
  grammarBlocks: GrammarBlock[];
  note: NoteContent;
}

/**
 * 译文讲解阶段
 */
export interface MeaningExplainStage extends BaseStage {
  type: 'MEANING_EXPLAIN';
  note: NoteContent;
}

/**
 * 所有讲解阶段的联合类型
 */
export type ExplainStage =
  | SentenceReadStage
  | PhraseExplainStage
  | GrammarExplainStage
  | MeaningExplainStage;

/**
 * 单句讲解配置
 */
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

// ========================================
// 段落数据类型（JSON 文件结构）
// ========================================

/**
 * 段落元数据
 */
export interface ParagraphMeta {
  book: string;
  chapter: number;
  chapterTitle?: string;
  paragraphIndex?: number;
  paragraph?: number;
  introText?: string; // 可选的开场白文本，如果不传则使用默认
}

/**
 * 视频结尾数据
 */
export interface EpisodeEnding {
  closingSummary: string;   // 一句收束
  closingTeaser: string;    // 一句预告
  closingCta?: string;      // 例如：我们下期继续。
  endCardTitle?: string;    // 默认：《哈利波特与魔法石》逐句精读
  endCardSubtitle?: string; // 默认：下期见
}

export interface SentenceRange {
  id: string;
  range: [number, number];    // [startIndex, endIndex] 词的索引范围，左闭右开
  text: string;
}

/**
 * 完整的段落数据（对应 JSON 文件）
 */
export interface ParagraphData {
  id: string;
  meta: ParagraphMeta;
  ending?: EpisodeEnding;
  podcast?: PodcastTrack;
  text: string;
  sentences: SentenceRange[];
  words: string[];
  timeline: {
    paragraphRead: ParagraphReadTimeline;
    sentenceExplains: SentenceExplain[];
  };
}

// ========================================
// 运行时状态类型
// ========================================

/**
 * 高亮状态
 */
export interface HighlightState {
  mode: HighlightMode;
  readIndex?: number;            // progressive 模式：当前读到第几个词
  focusIndices?: number[];       // focus 模式：焦点词索引数组
  grammarBlocks?: GrammarBlock[]; // grammar 模式：语法块配置
}

/**
 * 完整的阅读状态（由 useReadingState Hook 返回）
 */
export interface ReadingState {
  // 当前阶段
  stage: StageType;
  stageLabel: string;  // 用于 UI 显示的阶段标签
  
  // 高亮状态
  highlight: HighlightState;
  
  // 滚动状态
  scrollOffset: number;
  
  // 注释卡状态
  note: NoteContent | null;
  noteVisible: boolean;
  
  // 字幕状态
  subtitle: string;
  subtitleVisible: boolean;
}

// ========================================
// 组件 Props 类型
// ========================================

/**
 * 词数据（用于渲染）
 */
export interface WordData {
  text: string;
  index: number;
}

/**
 * TextStage 组件 Props
 */
export interface TextStageProps {
  words: WordData[];
  highlight: HighlightState;
  scrollOffset: number;
  stageLabel?: string;
}

/**
 * NoteCard 组件 Props
 */
export interface NoteCardProps {
  content: NoteContent | null;
  visible: boolean;
}

/**
 * SubtitleBar 组件 Props
 */
export interface SubtitleBarProps {
  text: string;
  visible: boolean;
}

/**
 * HeaderSection 组件 Props
 */
export interface HeaderSectionProps {
  seriesTitle?: string;
  subtitle?: string;
}

// ========================================
// 颜色常量类型
// ========================================

/**
 * 颜色系统
 */
export interface ColorSystem {
  // 基础色
  canvas: string;
  stageBg: string;
  stageBorder: string;
  noteBg: string;
  noteBorder: string;
  
  // 文字色
  textUnread: string;      // 未读文字
  textRead: string;        // 已读/焦点文字
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textLabel: string;
  
  // 高亮色
  highlightBg: string;     // 焦点词背景（PHRASE_EXPLAIN）
  currentWordBg: string;   // 当前词背景（逐字朗读时）
  
  // 语法高亮色
  grammarSubject: string;
  grammarAttribute: string;
  grammarPredicate: string;
  grammarClause: string;
  grammarParenthetical: string;
  
  // 注释卡色
  noteTipBg: string;
  noteTitle: string;
  
  // 强调色
  accent: string;
  accentBg: string;
}

// ========================================
// 工具类型
// ========================================

/**
 * 帧范围
 */
export interface FrameRange {
  start: number;
  end: number;
}

/**
 * 判断当前帧是否在范围内
 */
export function isFrameInRange(frame: number, range: FrameRange): boolean {
  return frame >= range.start && frame < range.end;
}
