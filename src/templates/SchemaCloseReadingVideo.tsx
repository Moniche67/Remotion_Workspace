import React from 'react';
import {AbsoluteFill, Audio, Img, staticFile} from 'remotion';
import {HeaderSection, NoteCard, SubtitleBar, TextStage} from '../components';
import {
  type SchemaData,
  type SchemaSegment,
  useSchemaReadingState,
} from '../engine';
import type {HighlightState, NoteContent, WordData} from '../engine/types';

import '../index.css';

type BackgroundMode = 'paper' | 'poster' | 'solid';

const ACTIVE_BACKGROUND_MODE: BackgroundMode = 'poster';

const BACKGROUND_ASSETS = {
  paper: 'paper-bg.png',
  poster: 'hp-collage-poster-7.png',
} as const;

export interface SchemaCloseReadingVideoProps {
  data: SchemaData;
  seriesTitle?: string;
  subtitle?: string;
}

const toWordData = (words: {text: string; phonetic?: string}[]): WordData[] => {
  return words.map((w, index) => ({text: w.text, phonetic: w.phonetic, index}));
};

const ReadingCanvas: React.FC<{
  data: SchemaData;
  currentSegment: SchemaSegment | null;
  currentHighlight: HighlightState;
  currentNote: NoteContent | null;
  scrollOffset: number;
  seriesTitle: string;
  subtitle: string;
  opacity: number;
  stageLabel: string;
}> = ({
  data,
  currentSegment,
  currentHighlight,
  currentNote,
  scrollOffset,
  seriesTitle,
  subtitle,
  opacity,
  stageLabel,
}) => {
  const backgroundMode = ACTIVE_BACKGROUND_MODE as BackgroundMode;
  const backgroundImage =
    backgroundMode === 'paper'
      ? BACKGROUND_ASSETS.paper
      : backgroundMode === 'poster'
        ? BACKGROUND_ASSETS.poster
        : null;

  return (
    <AbsoluteFill style={{opacity}}>
      <AbsoluteFill
        style={{
          width: '100%',
          height: '100%',
          backgroundColor: backgroundMode === 'solid' ? '#F0F2ED' : 'transparent',
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        {backgroundImage ? (
          <Img
            src={staticFile(backgroundImage)}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: backgroundMode === 'paper' ? 0.2 : 1,
              mixBlendMode: backgroundMode === 'paper' ? 'multiply' : 'normal',
            }}
          />
        ) : null}
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(circle at top, rgba(255,255,255,0.5), transparent 36%), linear-gradient(180deg, rgba(243,240,234,0.2), rgba(240,242,237,0.08))',
          }}
        />
        <HeaderSection seriesTitle={seriesTitle} subtitle={subtitle} />
        <TextStage
          words={toWordData(data.words)}
          highlight={currentHighlight}
          scrollOffset={scrollOffset}
          stageLabel={stageLabel}
        />
        {currentNote ? <NoteCard content={currentNote} visible /> : null}
        <SubtitleBar
          text={currentSegment?.subtitle ?? ''}
          visible={!!currentSegment?.subtitle}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const SchemaCloseReadingVideo: React.FC<SchemaCloseReadingVideoProps> = ({
  data,
}) => {
  const {
    currentSegment,
    currentHighlight,
    currentNote,
    scrollOffset,
    seriesTitle,
    subtitle,
    readingOpacity,
    stageLabel,
  } = useSchemaReadingState(data);

  return (
    <>
      <Audio src={staticFile(data.audioTimeline.audioSrc)} />
      <ReadingCanvas
        data={data}
        currentSegment={currentSegment}
        currentHighlight={currentHighlight}
        currentNote={currentNote}
        scrollOffset={scrollOffset}
        seriesTitle={seriesTitle}
        subtitle={subtitle}
        opacity={readingOpacity}
        stageLabel={stageLabel}
      />
    </>
  );
};

export default SchemaCloseReadingVideo;
