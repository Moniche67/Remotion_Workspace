import React from 'react';
import { AbsoluteFill, Img, staticFile } from 'remotion';
import { SubtitleBar } from './SubtitleBar';

export interface IntroStageProps {
  coverImage: string;
  introText: string;
}

export const IntroStage: React.FC<IntroStageProps> = ({ coverImage, introText }) => {
  // 去除前 15 帧的渐入效果，直接满状态展示（因为这是视频第 0 帧，视频起始不需要从黑场渐入）
  return (
    <AbsoluteFill style={{ backgroundColor: '#000' }}>
      {/* 封面背景全屏平铺 */}
      <Img 
        src={staticFile(coverImage)} 
        style={{ 
          width: '100%', 
          height: '100%', 
          objectFit: 'cover' 
        }} 
      />
      
      {/* 底部字幕展示 */}
      <SubtitleBar text={introText} visible={true} />
    </AbsoluteFill>
  );
};

export default IntroStage;
