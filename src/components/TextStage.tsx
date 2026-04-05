/**
 * 正文主舞台组件。
 *
 * 负责渲染英文正文区域，支持逐字高亮、焦点词高亮、语法高亮和滚动视窗。
 * UI 设计与当前 schema 驱动精读模板保持一致。
 */

import React from 'react';
import {getWordStyle, type HighlightColors} from '../engine/highlightEngine';
import type {HighlightState, WordData} from '../engine/types';
import {
  COLORS,
  FONTS,
  LAYOUT,
  TEXT_STAGE_VIEWPORT,
  TEXT_STYLES,
  getTextStageViewportMetrics,
} from './constants';

export interface TextStageProps {
  /** 词序列数据 */
  words: WordData[];
  /** 当前高亮状态 */
  highlight: HighlightState;
  /** 文本滚动偏移量，单位为像素 */
  scrollOffset?: number;
  /** 底部流程标签 */
  stageLabel?: string;
}

const HIGHLIGHT_COLORS: HighlightColors = {
  textUnread: COLORS.textUnread,
  textRead: COLORS.textRead,
  highlightBg: COLORS.highlightBg,
  currentWordBg: COLORS.currentWordBg,
};

const {textViewportHeight, textRegionHeight} = getTextStageViewportMetrics();

interface WordSpanProps {
  word: WordData;
  highlight: HighlightState;
}

const WordSpan: React.FC<WordSpanProps> = ({word, highlight}) => {
  if (word.text === '\n') {
    return <br key={`br-${word.index}`} />;
  }

  const styleResult = getWordStyle(word.index, highlight, HIGHLIGHT_COLORS);

  const wordStyle: React.CSSProperties = {
    fontSize: TEXT_STYLES.stage.fontSize,
    lineHeight: 1.2, // Tighter line height for the word itself to reduce background height
    fontFamily: FONTS.serif,
    fontWeight: 400, // 取消所有目标词的加粗处理，统一保持正常字重
    padding: '2px 4px',
    margin: '0 -4px',
    borderRadius: 4,
    // Remotion 依赖逐帧确定性渲染，这里避免原生 CSS transition 引入时间轴抖动。
    color: styleResult.color,
    backgroundColor: styleResult.backgroundColor,
    boxShadow: styleResult.boxShadow,
  };

  if (highlight.mode === 'grammar' && highlight.grammarBlocks) {
    const block = highlight.grammarBlocks.find((item) => item.indices.includes(word.index));
    if (block) {
      wordStyle.borderBottom = `2px solid ${block.color}`;
      wordStyle.paddingBottom = 3;
    }
  }

  const containerStyle: React.CSSProperties = {
    display: 'inline-flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center', // 垂直居中，让顶部和底部都流出天然的安全余量
    verticalAlign: 'bottom',
    marginRight: 14,
    // 强行把每一个单词块的物理高度锁死为我们精确计算出来的理论行高！
    height: TEXT_STYLES.stage.fontSize * TEXT_STYLES.stage.lineHeight,
  };

  const phoneticStyle: React.CSSProperties = {
    fontSize: Math.max(20, TEXT_STYLES.stage.fontSize * 0.45),
    color: '#A09D96',
    fontFamily: 'sans-serif',
    minHeight: Math.max(20, TEXT_STYLES.stage.fontSize * 0.45), // Reserve space even if empty to keep baseline aligned
    zIndex: 1,
    // 之前有的 `-8px` margin 也是影响正常物理高度的罪魁祸首，去除掉
  };

  return (
    <span key={word.index} style={containerStyle}>
      <span style={phoneticStyle}>{word.phonetic ? word.phonetic : ''}</span>
      <span style={wordStyle}>{word.text}</span>
    </span>
  );
};

export const TextStage: React.FC<TextStageProps> = ({
  words,
  highlight,
  scrollOffset = 0,
  stageLabel = 'Reading',
}) => {
  // 这里直接使用引擎给出的确定性滚动值，避免 useRef 或 CSS transition 带来的帧间不一致。
  const smoothScroll = scrollOffset;

  return (
    <div
      style={{
        position: 'absolute',
        left: LAYOUT.textStage.x,
        top: LAYOUT.textStage.y,
        width: LAYOUT.textStage.w,
        height: LAYOUT.textStage.h,
        backgroundColor: COLORS.stageBg,
        border: `1px solid ${COLORS.stageBorder}`,
        borderRadius: 12,
        boxShadow: '0 8px 30px rgba(0,0,0,0.03)',
        padding: `${TEXT_STAGE_VIEWPORT.paddingY}px ${TEXT_STAGE_VIEWPORT.paddingX}px`,
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <span
        style={{
          fontSize: TEXT_STAGE_VIEWPORT.labelFontSize,
          fontFamily: FONTS.sans,
          color: COLORS.accent,
          letterSpacing: 4,
          fontWeight: 600,
          marginBottom: TEXT_STAGE_VIEWPORT.labelMarginBottom,
          opacity: 0.6,
        }}
      >
        THE TEXT
      </span>

      <div
        style={{
          flex: '0 0 auto',
          height: textRegionHeight,
          width: '100%',
          position: 'relative',
          marginBottom: TEXT_STAGE_VIEWPORT.contentBottomMargin,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: TEXT_STAGE_VIEWPORT.viewportTopPadding,
            left: 0,
            right: 0,
            height: textViewportHeight, // 恢复为严谨计算的整数行高视窗，去掉野蛮增加的 padding
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              display: 'block',
              textAlign: 'left',
              transform: `translateY(${-smoothScroll}px)`, // 依靠精准滚动，不加多余的偏移
            }}
          >
            <div style={{
              margin: 0, 
              width: '100%', 
              wordWrap: 'break-word',
              // 现在内部单元格已经是绝对精确的定高了，不需要再做粗暴的偏移托举
            }}>
              {words.map((word) => (
                <WordSpan key={word.index} word={word} highlight={highlight} />
              ))}
            </div>
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: TEXT_STAGE_VIEWPORT.viewportBottomSafe,
            width: '100%',
            pointerEvents: 'none',
          }}
        />
      </div>

      <div
        style={{
          marginTop: 'auto',
          paddingTop: TEXT_STAGE_VIEWPORT.navTopPadding,
          borderTop: `1px solid ${COLORS.stageBorder}`,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 20,
          justifyContent: 'center',
        }}
      >
        {['Reading', 'Expression', 'Grammar', 'Meaning'].map((step, idx) => {
          let currentStep = 'Reading';
          if (['Phrase', 'Expression', 'Phrase Focus'].includes(stageLabel)) currentStep = 'Expression';
          else if (stageLabel === 'Grammar') currentStep = 'Grammar';
          else if (['Translation', 'Meaning'].includes(stageLabel)) currentStep = 'Meaning';

          const isActive = step === currentStep;
          const isPassed = ['Reading', 'Expression', 'Grammar', 'Meaning'].indexOf(currentStep) > idx;

          return (
            <React.Fragment key={step}>
              <span
                style={{
                  fontSize: 16,
                  fontFamily: FONTS.sans,
                  color: isActive ? COLORS.accent : COLORS.textMuted,
                  letterSpacing: 2.5,
                  fontWeight: isActive ? 900 : isPassed ? 600 : 500,
                  opacity: isActive ? 1 : isPassed ? 0.7 : 0.5,
                  transition: 'opacity 0.3s, color 0.3s',
                }}
              >
                {step.toUpperCase()}
              </span>
              {idx < 3 && (
                <span style={{fontSize: 14, color: COLORS.textMuted, margin: '0 4px', opacity: 0.4}}>
                  →
                </span>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export default TextStage;
