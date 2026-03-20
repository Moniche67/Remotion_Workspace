/**
 * 注释卡组件
 *
 * 负责渲染底部的知识讲解卡片，支持：
 * 短语/词汇讲解（PHRASE / EXPRESSION）
 * 语气讲解（TONE）
 * 语法结构讲解（GRAMMAR）
 * 译文讲解（TRANSLATION）
 *
 * UI 设计保持与原有 HarryPotterReading.tsx 一致
 */
import React from 'react';
import type { NoteContent, GrammarBlockDisplay, NoteTitlePart } from '../engine/types';
import { LAYOUT, COLORS, FONTS } from './constants';

// ========================================
// 类型定义
// ========================================

export interface NoteCardProps {
  /** 注释内容 */
  content: NoteContent;
  /** 是否可见 */
  visible?: boolean;
}

// ========================================
// 辅助函数
// ========================================

/**
 * 判断是否是语法模式
 */
const isGrammarMode = (label: string): boolean => {
  return label.toUpperCase() === 'GRAMMAR';
};

/**
 * 判断是否是译文模式
 */
const isTranslationMode = (label: string): boolean => {
  return label === '译文' || label.toUpperCase() === 'TRANSLATION';
};

/// ========================================
// 子组件
// ========================================

/**
 * 标题渲染组件（支持分段下划线）
 */
interface TitleDisplayProps {
  title: string;
  titleParts?: NoteTitlePart[];
}

const TitleDisplay: React.FC<TitleDisplayProps> = ({ title, titleParts }) => {
  // 如果有分段标题，渲染带下划线的版本
  if (titleParts && titleParts.length > 0) {
    return (
      <p
        style={{
          fontSize: 40,
          fontFamily: FONTS.serif,
          color: COLORS.noteTitle,
          fontWeight: 700,
          margin: 0,
          lineHeight: 1.3,
        }}
      >
        {titleParts.map((part, index) => (
          <span
            key={index}
            style={{
              textDecoration: part.underline ? 'underline' : 'none',
              textDecorationColor: part.underline ? 'rgba(42, 75, 58, 0.3)' : undefined,
              textUnderlineOffset: part.underline ? 4 : undefined,
            }}
          >
            {part.text}
          </span>
        ))}
      </p>
    );
  }

  // 默认整体下划线
  return (
    <p
      style={{
        fontSize: 40,
        fontFamily: FONTS.serif,
        color: COLORS.noteTitle,
        fontWeight: 700,
        margin: 0,
        lineHeight: 1.3,
        textDecoration: 'underline',
        textDecorationColor: 'rgba(42, 75, 58, 0.3)',
        textUnderlineOffset: 4,
      }}
    >
      {title}
    </p>
  );
};

/**
 * 通用讲解内容（PHRASE / EXPRESSION / TONE）
 */
interface GeneralContentProps {
  content: NoteContent;
}

const GeneralContent: React.FC<GeneralContentProps> = ({ content }) => (
  <>
    {/* 第一层：标签 + 类型提示 */}
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        marginBottom: 16,
      }}
    >
      {/* 标签背景条 - 鹅黄底色 */}
      <div
        style={{
          position: 'absolute',
          left: -8,
          width: 90,
          height: 24,
          background: COLORS.noteTipBg,
          borderRadius: '4px 12px 8px 4px',
          transform: 'rotate(-1deg)',
          pointerEvents: 'none',
        }}
      />
      <span
        style={{
          fontSize: 16,
          fontFamily: FONTS.handwriting,
          color: '#B24C38',
          letterSpacing: 2,
          fontWeight: 600,
          textTransform: 'uppercase',
          position: 'relative',
        }}
      >
        {content.label}
      </span>
    </div>

    {/* 第二层：当前讲解对象 */}
    <TitleDisplay title={content.title} titleParts={content.titleParts} />

    {/* 第三层：中文核心解释 */}
    <p
      style={{
        fontSize: 36,
        fontFamily: FONTS.cursiveChinese,
        color: '#3A3631',
        fontWeight: 400,
        margin: 0,
        marginTop: 16,
        marginBottom: 20,
        lineHeight: 1.7,
      }}
    >
      {content.description}
    </p>

    {/* 第四层：精读提示 (Note 区引入马克笔高亮包围) */}
    {content.tip && (
      <div
        style={{
          display: 'flex',
          gap: 16,
          alignItems: 'flex-start',
          backgroundColor: 'rgba(255, 243, 203, 0.5)', // 增加透明度，更有呼吸感
          padding: '16px 20px',
          borderRadius: '8px 24px 8px 16px', // 不规则手写涂抹圆角
          boxShadow: 'inset 0 0 12px rgba(255, 180, 50, 0.08)',
          transform: 'rotate(0.5deg)', // 轻微倾斜，手绘画底的松弛感
        }}
      >
        <span
          style={{
            fontSize: 30,
            fontFamily: FONTS.handwriting,
            color: '#D67A32', // Note 文字采用更鲜艳的花色亮橘色点缀
            fontWeight: 700,
            marginTop: 6,
            transform: 'rotate(-2deg)',
          }}
        >
          {content.tip.prefix}
        </span>
        <p
          style={{
            fontSize: 36,
            fontFamily: FONTS.cursiveChinese,
            color: '#bb7d55', // 补充知识点的字体颜色
            fontWeight: 600,
            margin: 0,
            lineHeight: 1.6,
            flex: 1,
          }}
        >
          {content.tip.content}
        </p>
      </div>
    )}
  </>
);

/**
 * 语法块展示组件
 * 显示格式：标签在左上角，成分横向排列，标注在每个成分正下方居中
 */
interface GrammarBlocksDisplayProps {
  blocks: GrammarBlockDisplay[];
  label: string;
  description?: string;
}

type GrammarColorToken = {
  bg: string;
  label: string;
};

// 语法解析卡动态配色池：单次渲染时按顺序分配，不再与固定句法名称绑定
const GRAMMAR_COLOR_TOKENS: GrammarColorToken[] = [
  { bg: '#E8D5B7', label: '#AD7931' }, // 暖米棕
  { bg: '#D4E8D4', label: '#6E986E' }, // 灰绿色
  { bg: '#D5E5F2', label: '#6E8B9E' }, // 灰蓝色
  { bg: '#F2E5D5', label: '#B8824A' }, // 焦糖暖褐
  { bg: '#E8D8E8', label: '#9C809C' }, // 灰紫色
];

const getGrammarColorTokensForBlocks = (count: number): GrammarColorToken[] => {
  const assigned: GrammarColorToken[] = [];

  for (let index = 0; index < count; index++) {
    let tokenIndex = index % GRAMMAR_COLOR_TOKENS.length;

    if (assigned.length > 0) {
      const previous = assigned[assigned.length - 1];
      let guard = 0;
      while (
        GRAMMAR_COLOR_TOKENS[tokenIndex].bg === previous.bg &&
        GRAMMAR_COLOR_TOKENS.length > 1 &&
        guard < GRAMMAR_COLOR_TOKENS.length
      ) {
        tokenIndex = (tokenIndex + 1) % GRAMMAR_COLOR_TOKENS.length;
        guard++;
      }
    }

    assigned.push(GRAMMAR_COLOR_TOKENS[tokenIndex]);
  }

  return assigned;
};

const GrammarBlocksDisplay: React.FC<GrammarBlocksDisplayProps> = ({ blocks, label }) => {
  const colorTokens = getGrammarColorTokensForBlocks(blocks.length);

  return (
  <>
    {/* 第一层：标签（和其他模式保持一致） */}
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        marginBottom: 20,
      }}
    >
      {/* 标签背景条 - 鹅黄底色 */}
      <div
        style={{
          position: 'absolute',
          left: -8,
          width: 100,
          height: 24,
          background: COLORS.noteTipBg,
          borderRadius: '4px 12px 8px 4px',
          transform: 'rotate(-1deg)',
          pointerEvents: 'none',
        }}
      />
      <span
        style={{
          fontSize: 16,
          fontFamily: FONTS.handwriting,
          color: '#B24C38',
          letterSpacing: 2,
          fontWeight: 600,
          textTransform: 'uppercase',
          position: 'relative',
        }}
      >
        {label}
      </span>
    </div>

    {/* 第二层：语法成分横向排列，自动换行 */}
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
        gap: '20px 12px', // 优化1：大幅增加行间距和词间距，使得语法块堆叠时有呼吸感，不会显得拥挤
        lineHeight: 1.2,
      }}
    >
      {blocks.map((block, index) => {
        const colorToken = colorTokens[index];
        return (
          <div
            key={index}
            style={{
              display: 'inline-flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
          >
            {/* 成分文本（带背景色） */}
            <span
              style={{
                fontSize: 34, // 优化2：英文字体字号从 28 提升到 34，与短语讲解标题 (40) 和中文解释 (36) 量级匹配，确保视效均衡
                fontFamily: FONTS.serif,
                fontStyle: 'italic', // 保持斜体，强调其"摘录内容"的属性
                color: COLORS.textPrimary,
                backgroundColor: colorToken.bg,
                padding: '4px 12px', // 优化3：内部留白适当放大，让背景色块撑起来，显得更像一张有质感的“小纸条”
                borderRadius: 4, // 圆角微调至4
                whiteSpace: 'nowrap',
                boxShadow: '0 2px 6px rgba(0,0,0,0.05)', // 优化4：给语法小块加一点点投影，增加立体层级
              }}
            >
              {block.text}
            </span>
            {/* 成分标注（小字，居中，手写字体） */}
            <span
              style={{
                fontSize: 20, // 优化5：下方的中文成分标注从 14 提升到 20。14在视频里太小可能糊掉，20既看得清，又能和上面的英文 (34) 形成良好主次比例
                fontFamily: FONTS.handwriting, // 保持手写体，增加笔记感
                color: colorToken.label, // 使用与底色同色系、但更深更饱和的标签色
                marginTop: 8, // 距离上方的英文稍微拉开一点
                letterSpacing: 1, // 字间距稍微拉开一点，手写体更舒展
                fontWeight: 600, // 稍微加粗，防止细字体在屏幕上消失
              }}
            >
              {block.label}
            </span>
          </div>
        );
      })}
    </div>
  </>
  );
};

 /**
 * 译文讲解内容
 */
interface TranslationContentProps {
  content: NoteContent;
}

const TranslationContent: React.FC<TranslationContentProps> = ({ content }) => (
  <>
    {/* 标签 */}
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        marginBottom: 16,
      }}
    >
      <span
        style={{
          fontSize: 16,
          fontFamily: FONTS.handwriting,
          color: '#6B8E6B',
          letterSpacing: 2,
          fontWeight: 600,
        }}
      >
        {content.label}
      </span>
    </div>

    {/* 中文译文 */}
    <p
      style={{
        fontSize: 38,
        fontFamily: FONTS.cursiveChinese,
        color: '#2C2924',
        fontWeight: 500,
        margin: 0,
        lineHeight: 1.8,
      }}
    >
      {content.description}
    </p>
  </>
);

// ========================================
// 主组件
// ========================================

/**
 * 注释卡组件
 */
export const NoteCard: React.FC<NoteCardProps> = ({
  content,
  visible = true,
}) => {
  if (!visible) return null;

  // 根据 label 选择渲染内容
  const renderContent = () => {
    // 语法模式：显示语法块
    if (isGrammarMode(content.label)) {
      return content.blocks && content.blocks.length > 0 ? (
        <GrammarBlocksDisplay
          blocks={content.blocks}
          label={content.label}
        />
      ) : (
        <GeneralContent content={content} />
      );
    }

    // 译文模式
    if (isTranslationMode(content.label)) {
      return <TranslationContent content={content} />;
    }

    // 默认：通用讲解内容（PHRASE / EXPRESSION / TONE）
    return <GeneralContent content={content} />;
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: LAYOUT.noteCard.x,
        top: LAYOUT.noteCard.y,
        width: LAYOUT.noteCard.w,
        height: LAYOUT.noteCard.h,
        backgroundColor: '#FFF9F0', // 恢复带有雏菊暖白/更暖的奶肤色
        borderRadius: 12, // 与 TextStage (12) 保持一致
        boxShadow: '2px 8px 24px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)',
        padding: '36px 40px',
        boxSizing: 'border-box',
      }}
    >
      {/* 内容区 */}
      <div style={{ flex: 1, position: 'relative' }}>
        {renderContent()}
      </div>
    </div>
  );
};

export default NoteCard;
