import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {SubtitleBar} from './SubtitleBar';

export interface IntroStageProps {
  coverImage: string;
  introText: string;
}

export const IntroStage: React.FC<IntroStageProps> = ({coverImage, introText}) => {
  // 视频起始帧直接展示封面，不再使用额外的淡入动画。
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {/* 封面背景全屏铺满 */}
      <Img
        src={staticFile(coverImage)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
        }}
      />

      {/* 底部字幕 */}
      <SubtitleBar text={introText} visible={true} />
    </AbsoluteFill>
  );
};

export default IntroStage;
