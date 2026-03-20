/**
 * 绮捐瑙嗛涓绘ā鏉?
 * 
 * 鍩轰簬涓夊眰鏋舵瀯鐨勭簿璇昏棰戠粍浠躲€?
 * 鏁村悎鎵€鏈?UI 缁勪欢鍜屽紩鎿庨€昏緫锛屽疄鐜版暟鎹┍鍔ㄧ殑瑙嗛娓叉煋銆?
 * 
 * 浣跨敤鏂瑰紡锛?
 * ```tsx
 * import { paragraph001 } from '../data/hp_book1/chapter01';
 * <CloseReadingVideo data={paragraph001} />
 * ```
 */

import React from 'react';
import { AbsoluteFill, Audio, useCurrentFrame, useVideoConfig, Sequence, interpolate, staticFile } from 'remotion';
import { useReadingState } from '../engine';
import { ParagraphData, WordData } from '../engine/types';
import { TextStage, NoteCard, SubtitleBar, HeaderSection } from '../components';
import { IntroStage } from '../components/IntroStage';
import { EndingStage } from '../components/EndingStage';

import '../index.css';

export interface CloseReadingVideoProps {
  data: ParagraphData;
  seriesTitle?: string;
  subtitle?: string;
}

function getPodcastSubtitle(data: ParagraphData, frame: number, fps: number): string {
  const currentTimeSec = frame / fps;
  const activeRound = data.podcast?.rounds.find((round) => {
    return currentTimeSec >= round.startSec && currentTimeSec < round.endSec;
  });

  return activeRound?.text ?? '';
}

function convertToWordData(words: string[]): WordData[] {
  return words.map((text, index) => ({
    text,
    index,
  }));
}

function generateSubtitle(data: ParagraphData): string {
  const { meta, sentences } = data;
  const sentenceCount = sentences.length;
  return `Sentence ${sentenceCount > 1 ? '1-' + sentenceCount : '1'} 路 Chapter ${meta.chapter}`;
}

export const CloseReadingVideo: React.FC<CloseReadingVideoProps> = ({
  data,
  seriesTitle = 'HARRY POTTER 绮捐',
  subtitle: subtitleOverride,
}) => {
  const state = useReadingState(data);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const subtitle = subtitleOverride || generateSubtitle(data);
  const podcastSubtitle = getPodcastSubtitle(data, frame, fps);
  const activeSubtitle = state.subtitle || podcastSubtitle;

  const introDurationInFrames = 240;
  const introText = data.meta.introText || "鎴戜滑缁х画鏉ヨ銆婂搱鍒╂尝鐗广€嬨€備笉璧惰繘搴︼紝閫愬彞绮捐锛屾劅鍙楀師姹佸師鍛崇殑琛ㄨ揪涓庢儏缁€傚厛鏉ョ湅浠婂ぉ杩欐鍘熸枃銆?";
  const coverImage = "intro-cover3.png";

  const endingDurationInFrames = 210;
  const totalFrames = 3500;
  const mainStageStart = introDurationInFrames - 15;
  const endingStart = totalFrames - endingDurationInFrames;

  const contentOpacity = interpolate(
    frame,
    [mainStageStart, introDurationInFrames],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }
  );

  return (
    <>
      {data.podcast ? <Audio src={staticFile(data.podcast.audioSrc)} /> : null}

      <Sequence durationInFrames={introDurationInFrames} name="Intro">
        <IntroStage coverImage={coverImage} introText={introText} />
      </Sequence>

      <Sequence from={mainStageStart} durationInFrames={totalFrames - mainStageStart}>
        <AbsoluteFill style={{ opacity: contentOpacity }}>
          <div style={{
            width: '100%',
            height: '100%',
            backgroundColor: '#F4EAE0',
            boxSizing: 'border-box'
          }}>
            <AbsoluteFill>
              <HeaderSection
                seriesTitle={seriesTitle}
                subtitle={subtitle}
              />

              <TextStage
                words={convertToWordData(data.words)}
                highlight={state.highlight}
                scrollOffset={state.scrollOffset}
                stageLabel={state.stageLabel}
              />

              {state.note && (
                <NoteCard
                  content={state.note}
                  visible={state.noteVisible}
                />
              )}

              <SubtitleBar
                text={activeSubtitle}
                visible={!!activeSubtitle && frame < (totalFrames - endingDurationInFrames - mainStageStart)}
              />
            </AbsoluteFill>
          </div>
        </AbsoluteFill>
      </Sequence>

      <Sequence from={endingStart} durationInFrames={endingDurationInFrames} name="Ending">
        <EndingStage ending={data.ending} />
      </Sequence>
    </>
  );
};

export default CloseReadingVideo;
