/**
 * 底部字幕区组件
 * 
 * 显示当前讲解的字幕文本
 * 支持显示/隐藏控制
 * 
 * UI 设计保持与原有 HarryPotterReading.tsx 一致
 */

import React from 'react';
import { CANVAS } from './constants';
import { useCurrentFrame, spring, useVideoConfig } from 'remotion';

const SUBTITLE_UI_ENABLED = false;

// ========================================
// 字幕动画容器组件（新建）
// ========================================

const SubtitleAnimationWrapper: React.FC<{ children: React.ReactNode, textKey?: string }> = ({ children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  
  // 依赖外部通过 key 强制重挂载组件来重新触发动画
  
  // 0.28秒完成淡入 + 上浮。30fps 下 0.28s ≈ 8.4 帧。我们取 9 帧。
  const animationProgress = spring({
    frame,
    fps,
    config: {
      damping: 24, // 阻尼适中，微反弹但干净
      stiffness: 120, // 刚度
      mass: 0.8,
    },
    durationInFrames: 9, // 约 0.3 秒，落在 0.18~0.28s 的尾部感知区间
  });
  
  // 透明度 0 -> 1
  const opacity = animationProgress;
  // Y轴位移：从下方 12px 处往上浮至 0
  const translateY = (1 - animationProgress) * 12;

  return (
    <div style={{ opacity, transform: `translateY(${translateY}px)`, maxWidth: '100%', boxSizing: 'border-box', textAlign: 'center' }}>
      {children}
    </div>
  );
};

// ========================================
// 类型定义
// ========================================

export interface SubtitleBarProps {
  /** 字幕文本 */
  text: string;
  /** 是否可见 */
  visible?: boolean;
}

// ========================================
// 主组件
// ========================================

/**
 * 底部字幕区组件
 */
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
        bottom: 80, // 悬浮高度微调，给底框留出呼吸空间
        width: CANVAS.width,
        display: 'flex',
        justifyContent: 'center',
        padding: '0 40px',
        boxSizing: 'border-box',
        pointerEvents: 'none',
        zIndex: 100, // 增加层级，确保在最上层
      }}
    >
      <SubtitleAnimationWrapper key={text}>
        {/* 经典底框字幕设计：暖棕色底框 + 暖白色文字 */}
        <div 
          style={{
            backgroundColor: '#A8703F', // 指定的暖棕色底框
            padding: '16px 40px', // 宽松的内部留白
            borderRadius: 16, // 圆角，增加亲和力
            boxShadow: '0 8px 24px rgba(168, 112, 63, 0.25), 0 4px 8px rgba(0,0,0,0.1)', // 稍微带点同色系光晕的阴影，让底框浮起来
            // 解决字幕被截断问题：允许换行及适当的宽度
            maxWidth: '100%',
            textAlign: 'center',
            wordWrap: 'break-word',
            whiteSpace: 'pre-wrap', // 允许换行，保留空白
            overflowWrap: 'break-word',
            display: 'inline-block', // 修改为 inline-block 以使 maxWidth 更好地生效
            boxSizing: 'border-box',
          }}
        >
          <span
            style={{
              fontSize: 38, // 降级为 38px，标准手机竖屏短视频字幕舒适区间
              fontFamily: '"Source Han Sans CN", "Noto Sans CJK SC", "PingFang SC", "Microsoft YaHei", sans-serif', // 指定思源黑体及后备无衬线体系
              fontWeight: 500, // Medium 字重
              letterSpacing: 0, // 修改为 0，收紧中文字符间距
              lineHeight: 1.4, // 增加行高，让多行字幕更易读
              color: '#FDF8F0', // 暖白色字幕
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
