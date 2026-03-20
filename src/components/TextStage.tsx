/**
 * 正文主舞台组件
 * 
 * 负责渲染英文原文区域，支持：
 * - 逐字跟读高亮（progressive 模式）
 * - 焦点词高亮（focus 模式）
 * - 语法高亮（grammar 模式）
 * - 滚动视窗
 * 
 * UI 璁捐淇濇寔涓庡師鏈?HarryPotterReading.tsx 涓€鑷?
 */

import React from 'react';
import type { HighlightState, WordData } from '../engine/types';
import { getWordStyle, type HighlightColors } from '../engine/highlightEngine';
import { LAYOUT, COLORS, FONTS } from './constants';

// ========================================
// 删除原来基于 ref 的动效 Hook
// ========================================

// ========================================
// 绫诲瀷瀹氫箟
// ========================================

export interface TextStageProps {
  /** 词数据数组 */
  words: WordData[];
  /** 高亮状态（来自 useReadingState） */
  highlight: HighlightState;
  /** 滚动偏移量（像素） */
  scrollOffset?: number;
  /** 阶段标签（显示在底部） */
  stageLabel?: string;
}

// ========================================
// 常量
// ========================================

/** 高亮颜色配置 */
const HIGHLIGHT_COLORS: HighlightColors = {
  textUnread: COLORS.textUnread,
  textRead: COLORS.textRead,
  highlightBg: COLORS.highlightBg,
  currentWordBg: COLORS.currentWordBg,
};

// ========================================
// 子组件
// ========================================

/**
 * 单词渲染组件
 */
interface WordSpanProps {
  word: WordData;
  highlight: HighlightState;
}

const WordSpan: React.FC<WordSpanProps> = ({ word, highlight }) => {
  // 换行符特殊处理
  if (word.text === '\n') {
    return <br key={`br-${word.index}`} />;
  }

  // 获取词的样式
  const styleResult = getWordStyle(word.index, highlight, HIGHLIGHT_COLORS);

  const wordStyle: React.CSSProperties = {
    fontSize: 40,
    lineHeight: 1.6,
    fontFamily: FONTS.serif,
    fontWeight: highlight.mode === 'focus' && highlight.focusIndices?.includes(word.index) ? 600 : 400,
    // 抖动修复的重要一步：删除了原本写在组件里的 `transition: 'all 0.15s ease'`
    // 因为在 Remotion 视频渲染期间，原生的浏览器 CSS Time-based Animations
    // 会和 Remotion 基于帧（Frame）步进的无头渲染时间轴严重撕裂，导致画面鬼畜和抽帧跳跃！
    color: styleResult.color,
    backgroundColor: styleResult.backgroundColor,
    borderRadius: styleResult.borderRadius ? parseInt(styleResult.borderRadius) : undefined,
    padding: styleResult.padding,
    margin: styleResult.margin,
    boxShadow: styleResult.boxShadow,
  };

  // 语法模式下添加下划线效果
  if (highlight.mode === 'grammar' && highlight.grammarBlocks) {
    const block = highlight.grammarBlocks.find(b => b.indices.includes(word.index));
    if (block) {
      wordStyle.borderBottom = `2px solid ${block.color}`;
      wordStyle.paddingBottom = 3;
    }
  }

  return (
    <span key={word.index}>
      <span style={wordStyle}>{word.text}</span>
      <span style={{ display: 'inline-block', width: 10 }}> </span> {/* 显式空格，确保间距 */}
    </span>
  );
};

// ========================================
// 主组件
// ========================================

/**
 * 正文主舞台组件
 */
export const TextStage: React.FC<TextStageProps> = ({
  words,
  highlight,
  scrollOffset = 0,
  stageLabel = 'Reading',
}) => {
  // Remotion 在生成视频时会将工作拆分给多线程的不同进程，
  // 使用 useRef 记录状态的 useSmoothValue 会在多线程下因为没有保留前帧的值而崩坏（随机抽搐）。
  // 因此对于基于纯函数的计算，我们坚决废弃所有的局部状态记录与非确定的 CSS 过渡。

  // 这里的策略是：直接接受引擎提供的确定性 `scrollOffset` 值。
  // 在文字精读视频中：不带平滑缓动的、“瞬间阶跃”（跳行）的滚屏，不仅无抖动，
  // 而且因为不会导致人眼的视觉焦点跟随滑动而模糊，反而极大提升了文字认读的舒适度，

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
        padding: '40px 50px',
        boxSizing: 'border-box',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* 左上角标签 */}
      <span
        style={{
          fontSize: 14,
          fontFamily: FONTS.sans,
          color: COLORS.accent,
          letterSpacing: 4,
          fontWeight: 600,
          marginBottom: 16,
          opacity: 0.6,
        }}
      >
        — THE TEXT
      </span>

      {/* 视窗遮罩层（关键滚动容器） */}
      <div
        style={{
          flex: 1,
          width: '100%',
          overflow: 'hidden', // 闬斀绐楀彛澶栫殑鍐呭
          position: 'relative',
          paddingTop: 8,
          marginBottom: 16,
        }}
      >
        {/* 闀挎枃婊氬姩鍥惧眰 */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            display: 'block',
            textAlign: 'left',
             // 抖动修复：同样去掉了 `transition: 'transform 0.5s ease-out'` 
             // 在离线渲染下，原生的 CSS transition 极易导致不可预测的抽帧与迟滞。
             // 现在通过 remotion spring 来接管这个离散的阶跃数值，实现原生帧平滑。
            transform: `translateY(${-smoothScroll}px)`, // 鎺у埗鍚戜笂婊氬姩
          }}
        >
          {/* 鏂囨湰瀹瑰櫒 */}
          <div style={{ margin: 0, width: '100%', wordWrap: 'break-word' }}>
            {words.map((word) => (
              <WordSpan key={word.index} word={word} highlight={highlight} />
            ))}
          </div>
        </div>
      </div>

      {/* 底部状态指示器 (Progress Tracker) */}
      <div
        style={{
          marginTop: 'auto',
          paddingTop: 20, // 稍微增高顶部间距，更透气 (16 -> 20)
          borderTop: `1px solid ${COLORS.stageBorder}`,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 20, // 增加各个状态之间的间隙 (16 -> 20)
          justifyContent: 'center', // 居中排布，让焦点聚焦中间
        }}
      >
        {['Reading', 'Expression', 'Grammar', 'Meaning'].map((step, idx) => {
          // 当前阶段匹配逻辑：将 stageLabel 映射到步骤
          let currentStep = 'Reading';
          // 修正阶段映射逻辑，因为常量里已经改成了对齐的文本
          if (['Phrase', 'Expression', 'Phrase Focus'].includes(stageLabel)) currentStep = 'Expression';
          else if (stageLabel === 'Grammar') currentStep = 'Grammar';
          else if (['Translation', 'Meaning'].includes(stageLabel)) currentStep = 'Meaning';

          const isActive = step === currentStep;
          const isPassed = ['Reading', 'Expression', 'Grammar', 'Meaning'].indexOf(currentStep) > idx;

          return (
            <React.Fragment key={step}>
              <span
                style={{
                  fontSize: 16, // 稍微增大字号 (14 -> 16)
                  fontFamily: FONTS.sans,
                  color: isActive ? COLORS.accent : COLORS.textMuted,
                  letterSpacing: 2.5, // 稍微增加字母间距 (2 -> 2.5) 让文字呼吸感更强
                  fontWeight: isActive ? 900 : (isPassed ? 600 : 500), // 针对激活状态增加字重 (800 -> 900)，非激活稍微加粗
                  opacity: isActive ? 1 : (isPassed ? 0.7 : 0.5), // 稍微提高非激活状态透明度，使变暗不至于看不清
                  transition: 'opacity 0.3s, color 0.3s',
                }}
              >
                {step.toUpperCase()}
              </span>
              {idx < 3 && (
                <span style={{ fontSize: 14, color: COLORS.textMuted, margin: '0 4px', opacity: 0.4 }}>
                  ➔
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
