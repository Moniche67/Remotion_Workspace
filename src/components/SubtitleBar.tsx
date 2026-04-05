/**
 * 底部字幕栏组件。
 *
 * 显示当前讲解字幕文本，并支持显示/隐藏控制。
 * UI 设计与当前 schema 驱动精读模板保持一致。
 */

import React from 'react';
import {spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {CANVAS} from './constants';

const SUBTITLE_UI_ENABLED = false;

const SubtitleAnimationWrapper: React.FC<{children: React.ReactNode}> = ({children}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // 通过组件重新挂载触发字幕入场动画。
  const animationProgress = spring({
    frame,
    fps,
    config: {
      damping: 24,
      stiffness: 120,
      mass: 0.8,
    },
    durationInFrames: 9,
  });

  const opacity = animationProgress;
  const translateY = (1 - animationProgress) * 12;

  return (
    <div
      style={{
        opacity,
        transform: `translateY(${translateY}px)`,
        maxWidth: '100%',
        boxSizing: 'border-box',
        textAlign: 'center',
      }}
    >
      {children}
    </div>
  );
};

export interface SubtitleBarProps {
  /** 字幕文本 */
  text: string;
  /** 是否显示 */
  visible?: boolean;
}

export const SubtitleBar: React.FC<SubtitleBarProps> = ({
  text,
  visible = true,
}) => {
  if (!SUBTITLE_UI_ENABLED || !visible || !text) return null;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        bottom: 80,
        width: CANVAS.width,
        display: 'flex',
        justifyContent: 'center',
        padding: '0 40px',
        boxSizing: 'border-box',
        pointerEvents: 'none',
        zIndex: 100,
      }}
    >
      <SubtitleAnimationWrapper key={text}>
        <div
          style={{
            backgroundColor: 'rgba(58, 58, 58, 0.8)',
            padding: '16px 40px',
            borderRadius: 40,
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.25), 0 4px 8px rgba(0,0,0,0.1)',
            maxWidth: '100%',
            textAlign: 'center',
            wordWrap: 'break-word',
            whiteSpace: 'pre-wrap',
            overflowWrap: 'break-word',
            display: 'inline-block',
            boxSizing: 'border-box',
          }}
        >
          <span
            style={{
              fontSize: 38,
              fontFamily:
                '"Source Han Sans CN", "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif',
              fontWeight: 500,
              letterSpacing: 0,
              lineHeight: 1.4,
              color: '#ffd4b7',
            }}
          >
            {text}
          </span>
        </div>
      </SubtitleAnimationWrapper>
    </div>
  );
};

export default SubtitleBar;
