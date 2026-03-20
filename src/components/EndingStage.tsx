import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import type {EpisodeEnding} from '../engine/types';

const FADE_START = 30;
const FADE_END = 75;

interface EndingStageProps {
  ending?: EpisodeEnding;
}

export const EndingStage: React.FC<EndingStageProps> = ({ending}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [FADE_START, FADE_END], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const title = ending?.endCardTitle ?? '感谢观看';
  const subtitle = ending?.endCardSubtitle ?? '下期见';

  return (
    <AbsoluteFill>
      <AbsoluteFill
        style={{
          opacity,
          backgroundColor: '#F0F2ED',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            fontSize: 72,
            fontFamily: '"Source Han Sans CN", "Noto Sans CJK SC", sans-serif',
            fontWeight: 500,
            color: '#4A453E',
            margin: 0,
            letterSpacing: 4,
            textAlign: 'center',
            opacity,
          }}
        >
          {title}
        </div>
        <div
          style={{
            fontSize: 48,
            fontFamily: '"Source Han Sans CN", "Noto Sans CJK SC", sans-serif',
            fontWeight: 400,
            color: '#9B9590',
            margin: 0,
            letterSpacing: 8,
            textAlign: 'center',
            opacity,
          }}
        >
          {subtitle}
        </div>
      </AbsoluteFill>

    </AbsoluteFill>
  );
};

export default EndingStage;
