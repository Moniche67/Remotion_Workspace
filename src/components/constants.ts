/**
 * 精读视频引擎 - 常量定义
 * 
 * 包含布局、颜色、字体等所有视觉常量。
 * 组件应该从这里导入常量，而不是硬编码。
 */

import type { ColorSystem } from '../engine/types';

// ===== 画布尺寸 =====
export const CANVAS = {
  width: 1080,
  height: 1920,
} as const;

// ===== 精确布局常量 =====
export const LAYOUT = {
  header: {
    x: Math.round(CANVAS.width * 0.04),
    y: Math.round(CANVAS.height * 0.045),
    w: Math.round(CANVAS.width * 0.92),
    h: Math.round(CANVAS.height * 0.055),
  },
  textStage: {
    x: Math.round(CANVAS.width * 0.04),
    y: Math.round(CANVAS.height * 0.12),
    w: Math.round(CANVAS.width * 0.92),
    h: Math.round(CANVAS.height * 0.44),
  },
  noteCard: {
    x: Math.round(CANVAS.width * 0.04),
    y: Math.round(CANVAS.height * 0.58),
    w: Math.round(CANVAS.width * 0.92),
    h: Math.round(CANVAS.height * 0.28),
  },
  subtitle: {
    x: Math.round(CANVAS.width * 0.04),
    y: Math.round(CANVAS.height * 0.88),
    w: Math.round(CANVAS.width * 0.92),
    h: Math.round(CANVAS.height * 0.08),
  },
} as const;

// ===== 颜色系统 =====
export const COLORS: ColorSystem = {
  // 基础色
  canvas: '#F3F0EA',
  stageBg: '#FDFCFA',
  stageBorder: '#E6E2DA',
  noteBg: '#FAF6F0',
  noteBorder: '#E8E4DC',
  
  // 文字色
  textUnread: '#8D877D',      // 未读文字（加深一档，保留暖灰质感，提升手机端可读性）
  textRead: '#2D2926',        // 已读文字（更深，增强对比）
  textPrimary: '#2C2924',
  textSecondary: '#58524A',
  textMuted: '#9C968C',
  textLabel: '#B5AEA2',
  
  // 高亮色
  highlightBg: 'rgba(225, 235, 178, 0.65)',  // 焦点词背景（荧光绿）
  currentWordBg: 'rgba(225, 235, 178, 0.65)', // 当前词背景（改为浅绿色，与焦点词一致）
  
  // 语法高亮色
  grammarSubject: '#E8D5B7',       // 主语
  grammarAttribute: '#D4E8D4',     // 定语
  grammarPredicate: '#D5E5F2',     // 谓语
  grammarClause: '#F2E5D5',        // 从句
  grammarParenthetical: '#E8D8E8', // 插入语
  
  // 注释卡色
  noteTipBg: 'rgba(255, 215, 140, 0.25)',  // Note 提示背景（增加透明度，更有呼吸感）
  noteTitle: '#506f59',                     // 注释卡标题（改为指定绿色）
  
  // 强调色
  accent: '#9A7B5B',
  accentBg: 'rgba(154, 123, 91, 0.08)',
};

// ===== 字体系统 =====
export const FONTS = {
  // 英文正文 - 衬线体
  serif: "Georgia, 'Times New Roman', serif",
  // 中文/UI - 无衬线
  sans: "'Microsoft YaHei', 'PingFang SC', -apple-system, sans-serif",
  // 手写感（标签等）
  handwriting: "'Comic Sans MS', cursive, sans-serif",
  // 中文楷体（解释文字）
  cursiveChinese: "'Kaiti SC', STKaiti, 'AR PL UKai CN', '楷体', serif",
} as const;

// ===== 文字样式常量 =====
export const TEXT_STYLES = {
  // 正文区
  stage: {
    fontSize: 40,
    lineHeight: 1.6,
  },
  // 注释卡
  note: {
    labelFontSize: 24,
    titleFontSize: 40,
    descriptionFontSize: 38,
    tipFontSize: 36,
  },
  // 字幕
  subtitle: {
    fontSize: 32,
  },
} as const;

// ===== 动画常量 =====
export const ANIMATION = {
  // 淡入动画
  fadeIn: {
    duration: 15,  // 帧数
  },
  // 滑动动画
  slide: {
    duration: 20,
    distance: 30,
  },
  // 滚动动画
  scroll: {
    duration: 25,
  },
} as const;

// ===== 阶段标签映射 =====
export const STAGE_LABELS: Record<string, string> = {
  PARAGRAPH_READ: 'Reading',
  SENTENCE_READ: 'Reading',
  // Phrase阶段不仅指词组，也在tracker中映射向 'Expression'
  PHRASE_EXPLAIN: 'Expression', 
  GRAMMAR_EXPLAIN: 'Grammar',
  MEANING_EXPLAIN: 'Meaning', // 统一名称，或者由内部组件做匹配，这里直接改过来更直观
} as const;
