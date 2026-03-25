import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {HeaderSection, NoteCard, SubtitleBar, TextStage} from '../components';
import {EndingStage} from '../components/EndingStage';
import {IntroStage} from '../components/IntroStage';
import {LAYOUT} from '../components/constants';
import {calculateScrollOffset, createScrollConfig} from '../engine/scrollEngine';
import type {
  EpisodeEnding,
  HighlightState,
  NoteContent,
  WordData,
} from '../engine/types';

import '../index.css';

type BackgroundMode = 'paper' | 'poster' | 'solid';

const ACTIVE_BACKGROUND_MODE: BackgroundMode = 'poster';

const BACKGROUND_ASSETS = {
  paper: 'paper-bg.png',
  poster: 'hp-collage-poster-7.png',
} as const;

interface SchemaNote {
  id: string;
  type: string;
  title: string;
  description: string;
  focusIndices?: number[];
  tip?: {
    prefix: string;
    content: string;
  } | null;
  blocks?: {
    text: string;
    label: string;
  }[];
}

interface SchemaSegment {
  id: string;
  type:
    | 'INTRO'
    | 'PARAGRAPH_READ'
    | 'SENTENCE_READ'
    | 'PHRASE_EXPLAIN'
    | 'GRAMMAR_EXPLAIN'
    | 'MEANING_EXPLAIN'
    | 'SUMMARY'
    | 'ENDING';
  startSec: number;
  endSec: number;
  subtitle: string;
  sentenceId?: string;
  wordRange?: [number, number];
  noteId?: string;
  focusIndices?: number[];
  grammarBlocks?: {
    indices: number[];
    label: string;
    color: string;
  }[];
}

interface SchemaData {
  id: string;
  meta: {
    series?: string;
    sourceName?: string;
    chapter?: number;
    chapterTitle?: string;
    episode?: number;
  };
  text: string;
  words: string[];
  notes: SchemaNote[];
  ending?: EpisodeEnding;
  audioTimeline: {
    audioSrc: string;
    durationSec: number;
    segments: SchemaSegment[];
  };
}

export interface SchemaCloseReadingVideoProps {
  data: SchemaData;
  seriesTitle?: string;
  subtitle?: string;
}

const toWordData = (words: string[]): WordData[] => {
  return words.map((text, index) => ({text, index}));
};

const mapNoteTypeToLabel = (type: string): string => {
  switch (type) {
    case 'GRAMMAR':
      return 'GRAMMAR';
    case 'TRANSLATION':
      return 'TRANSLATION';
    default:
      return type;
  }
};

const buildNoteContent = (note: SchemaNote | undefined): NoteContent | null => {
  if (!note) {
    return null;
  }

  return {
    label: mapNoteTypeToLabel(note.type),
    title: note.title,
    description: note.description,
    tip: note.tip ?? null,
    blocks: note.blocks,
  };
};

const getStageLabel = (segment: SchemaSegment | null): string => {
  switch (segment?.type) {
    case 'PHRASE_EXPLAIN':
      return 'Phrase';
    case 'GRAMMAR_EXPLAIN':
      return 'Grammar';
    case 'MEANING_EXPLAIN':
    case 'SUMMARY':
      return 'Translation';
    default:
      return 'Reading';
  }
};

const getHeaderTitle = (data: SchemaData): string => {
  return data.meta.chapterTitle ?? data.meta.series ?? data.meta.sourceName ?? data.id;
};

const getHeaderSubtitle = (data: SchemaData): string => {
  const chapterPart =
    typeof data.meta.chapter === 'number' ? `Chapter ${data.meta.chapter}` : null;
  const episodePart =
    typeof data.meta.episode === 'number'
      ? `Episode ${String(data.meta.episode).padStart(2, '0')}`
      : null;

  if (chapterPart && episodePart) {
    return `${chapterPart}  ${episodePart}`;
  }

  return chapterPart ?? episodePart ?? data.meta.sourceName ?? data.id;
};

const getHighlight = (
  currentTimeSec: number,
  segment: SchemaSegment | null,
): HighlightState => {
  if (!segment) {
    return {mode: 'none'};
  }

  switch (segment.type) {
    case 'PARAGRAPH_READ':
    case 'SENTENCE_READ': {
      const wordRange = segment.wordRange;
      if (!wordRange) {
        return {mode: 'progressive', readIndex: -1};
      }

      const [startIndex, endIndex] = wordRange;
      const wordCount = endIndex - startIndex + 1;
      const durationSec = Math.max(segment.endSec - segment.startSec, 0.001);
      const progress = Math.min(
        Math.max((currentTimeSec - segment.startSec) / durationSec, 0),
        0.999999,
      );
      const localReadIndex = Math.min(
        wordCount - 1,
        Math.floor(progress * wordCount),
      );

      return {
        mode: 'progressive',
        readIndex: startIndex + localReadIndex,
        focusIndices: Array.from({length: wordCount}, (_, idx) => startIndex + idx),
      };
    }
    case 'PHRASE_EXPLAIN':
      return {
        mode: 'focus',
        focusIndices: segment.focusIndices ?? [],
      };
    case 'GRAMMAR_EXPLAIN':
      return {
        mode: 'grammar',
        grammarBlocks: segment.grammarBlocks ?? [],
      };
    default:
      return {mode: 'none'};
  }
};

const getCurrentSegment = (
  currentTimeSec: number,
  segments: SchemaSegment[],
): SchemaSegment | null => {
  return (
    segments.find((segment) => {
      return currentTimeSec >= segment.startSec && currentTimeSec < segment.endSec;
    }) ?? null
  );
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
}> = ({
  data,
  currentSegment,
  currentHighlight,
  currentNote,
  scrollOffset,
  seriesTitle,
  subtitle,
  opacity,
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
          stageLabel={getStageLabel(currentSegment)}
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
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const currentTimeSec = frame / fps;
  const currentSegment = getCurrentSegment(currentTimeSec, data.audioTimeline.segments);
  const currentHighlight = getHighlight(currentTimeSec, currentSegment);
  const currentNote = buildNoteContent(
    data.notes.find((note) => note.id === currentSegment?.noteId),
  );
  const scrollConfig = createScrollConfig(
    LAYOUT.textStage.w - 100,
    LAYOUT.textStage.h - 80,
    40,
    data.words.length,
  );
  const scrollOffset = calculateScrollOffset(currentHighlight, scrollConfig);
  const introSegments = data.audioTimeline.segments.filter((segment) => segment.type === 'INTRO');
  const introEndSec = introSegments.length
    ? introSegments[introSegments.length - 1].endSec
    : 0;
  const introEndFrame = Math.round(introEndSec * fps);
  const readingOpacity = interpolate(
    frame,
    [Math.max(0, introEndFrame - 18), introEndFrame],
    [0, 1],
    {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    },
  );
  const resolvedSeriesTitle = getHeaderTitle(data);
  const resolvedSubtitle = getHeaderSubtitle(data);

  if (currentSegment?.type === 'INTRO') {
    return (
      <>
        <Audio src={staticFile(data.audioTimeline.audioSrc)} />
        <IntroStage
          coverImage="intro-cover3.png"
          introText={currentSegment.subtitle}
        />
      </>
    );
  }

  if (currentSegment?.type === 'ENDING') {
    return (
      <>
        <Audio src={staticFile(data.audioTimeline.audioSrc)} />
        <EndingStage ending={data.ending} />
      </>
    );
  }

  return (
    <>
      <Audio src={staticFile(data.audioTimeline.audioSrc)} />
      <ReadingCanvas
        data={data}
        currentSegment={currentSegment}
        currentHighlight={currentHighlight}
        currentNote={currentNote}
        scrollOffset={scrollOffset}
        seriesTitle={resolvedSeriesTitle}
        subtitle={resolvedSubtitle}
        opacity={readingOpacity}
      />
    </>
  );
};

export default SchemaCloseReadingVideo;
