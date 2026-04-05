import React from 'react';
import type {GrammarBlockDisplay, NoteContent, NoteTitlePart} from '../engine/types';
import {COLORS, FONTS, LAYOUT} from './constants';

export interface NoteCardProps {
  content: NoteContent;
  visible?: boolean;
}

const isGrammarMode = (label: string): boolean => {
  return label.toUpperCase() === 'GRAMMAR';
};

const isTranslationMode = (label: string): boolean => {
  return label === '译文' || label.toUpperCase() === 'TRANSLATION';
};

interface TitleDisplayProps {
  title: string;
  titleParts?: NoteTitlePart[];
}

const TitleDisplay: React.FC<TitleDisplayProps> = ({title, titleParts}) => {
  if (titleParts && titleParts.length > 0) {
    return (
      <p
        style={{
          fontSize: 40,
          fontFamily: FONTS.serif,
          color: COLORS.noteTitle,
          fontWeight: 700,
          margin: 0,
          lineHeight: 1.3,
        }}
      >
        {titleParts.map((part, index) => (
          <span
            key={index}
            style={{
              textDecoration: part.underline ? 'underline' : 'none',
              textDecorationColor: part.underline
                ? 'rgba(42, 75, 58, 0.3)'
                : undefined,
              textUnderlineOffset: part.underline ? 4 : undefined,
            }}
          >
            {part.text}
          </span>
        ))}
      </p>
    );
  }

  return (
    <p
      style={{
        fontSize: 40,
        fontFamily: FONTS.serif,
        color: COLORS.noteTitle,
        fontWeight: 700,
        margin: 0,
        lineHeight: 1.3,
        textDecoration: 'underline',
        textDecorationColor: 'rgba(42, 75, 58, 0.3)',
        textUnderlineOffset: 4,
      }}
    >
      {title}
    </p>
  );
};

interface GeneralContentProps {
  content: NoteContent;
}

const GeneralContent: React.FC<GeneralContentProps> = ({content}) => (
  <>
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        marginBottom: 16,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: -8,
          width: 90,
          height: 24,
          background: COLORS.noteTipBg,
          borderRadius: '4px 12px 8px 4px',
          transform: 'rotate(-1deg)',
          pointerEvents: 'none',
        }}
      />
      <span
        style={{
          fontSize: 16,
          fontFamily: FONTS.handwriting,
          color: '#B24C38',
          letterSpacing: 2,
          fontWeight: 600,
          textTransform: 'uppercase',
          position: 'relative',
        }}
      >
        {content.label}
      </span>
    </div>

    <TitleDisplay title={content.title} titleParts={content.titleParts} />

    <p
      style={{
        fontSize: 36,
        fontFamily: FONTS.cursiveChinese,
        color: '#3A3631',
        fontWeight: 400,
        margin: 0,
        marginTop: 16,
        marginBottom: 20,
        lineHeight: 1.7,
      }}
    >
      {content.description}
    </p>

    {content.tip ? (
      <div
        style={{
          display: 'flex',
          gap: 16,
          alignItems: 'flex-start',
          backgroundColor: 'rgba(255, 243, 203, 0.5)',
          padding: '16px 20px',
          borderRadius: '8px 24px 8px 16px',
          boxShadow: 'inset 0 0 12px rgba(255, 180, 50, 0.08)',
          transform: 'rotate(0.5deg)',
        }}
      >
        <span
          style={{
            fontSize: 30,
            fontFamily: FONTS.handwriting,
            color: '#D67A32',
            fontWeight: 700,
            marginTop: 6,
            transform: 'rotate(-2deg)',
          }}
        >
          {content.tip.prefix}
        </span>
        <p
          style={{
            fontSize: 36,
            fontFamily: FONTS.cursiveChinese,
            color: '#bb7d55',
            fontWeight: 600,
            margin: 0,
            lineHeight: 1.6,
            flex: 1,
          }}
        >
          {content.tip.content}
        </p>
      </div>
    ) : null}
  </>
);

interface GrammarBlocksDisplayProps {
  blocks: GrammarBlockDisplay[];
  label: string;
}

type GrammarColorToken = {
  bg: string;
  label: string;
};

const GRAMMAR_COLOR_TOKENS: GrammarColorToken[] = [
  {bg: '#E8D5B7', label: '#AD7931'},
  {bg: '#D4E8D4', label: '#6E986E'},
  {bg: '#D5E5F2', label: '#6E8B9E'},
  {bg: '#F2E5D5', label: '#B8824A'},
  {bg: '#E8D8E8', label: '#9C809C'},
];

const getGrammarColorTokensForBlocks = (count: number): GrammarColorToken[] => {
  const assigned: GrammarColorToken[] = [];

  for (let index = 0; index < count; index++) {
    let tokenIndex = index % GRAMMAR_COLOR_TOKENS.length;

    if (assigned.length > 0) {
      const previous = assigned[assigned.length - 1];
      let guard = 0;
      while (
        GRAMMAR_COLOR_TOKENS[tokenIndex].bg === previous.bg &&
        GRAMMAR_COLOR_TOKENS.length > 1 &&
        guard < GRAMMAR_COLOR_TOKENS.length
      ) {
        tokenIndex = (tokenIndex + 1) % GRAMMAR_COLOR_TOKENS.length;
        guard++;
      }
    }

    assigned.push(GRAMMAR_COLOR_TOKENS[tokenIndex]);
  }

  return assigned;
};

const GrammarBlocksDisplay: React.FC<GrammarBlocksDisplayProps> = ({blocks, label}) => {
  const colorTokens = getGrammarColorTokensForBlocks(blocks.length);

  return (
    <>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          marginBottom: 20,
        }}
      >
        <div
          style={{
            position: 'absolute',
            left: -8,
            width: 100,
            height: 24,
            background: COLORS.noteTipBg,
            borderRadius: '4px 12px 8px 4px',
            transform: 'rotate(-1deg)',
            pointerEvents: 'none',
          }}
        />
        <span
          style={{
            fontSize: 16,
            fontFamily: FONTS.handwriting,
            color: '#B24C38',
            letterSpacing: 2,
            fontWeight: 600,
            textTransform: 'uppercase',
            position: 'relative',
          }}
        >
          {label}
        </span>
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'stretch',
          gap: 18,
          lineHeight: 1.2,
          width: '100%',
        }}
      >
        {blocks.map((block, index) => {
          const colorToken = colorTokens[index];
          return (
            <div
              key={index}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                width: '100%',
              }}
            >
              <span
                style={{
                  display: 'block',
                  fontSize: 34,
                  fontFamily: FONTS.serif,
                  fontStyle: 'italic',
                  color: COLORS.textPrimary,
                  backgroundColor: colorToken.bg,
                  padding: '4px 12px',
                  borderRadius: 4,
                  whiteSpace: 'normal',
                  overflowWrap: 'anywhere',
                  wordBreak: 'break-word',
                  lineHeight: 1.35,
                  width: '100%',
                  boxSizing: 'border-box',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.05)',
                }}
              >
                {block.text}
              </span>
              <span
                style={{
                  fontSize: 20,
                  fontFamily: FONTS.handwriting,
                  color: colorToken.label,
                  marginTop: 8,
                  letterSpacing: 1,
                  fontWeight: 600,
                }}
              >
                {block.label}
              </span>
            </div>
          );
        })}
      </div>
    </>
  );
};

interface TranslationContentProps {
  content: NoteContent;
}

const TranslationContent: React.FC<TranslationContentProps> = ({content}) => (
  <>
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        marginBottom: 16,
      }}
    >
      <span
        style={{
          fontSize: 16,
          fontFamily: FONTS.handwriting,
          color: '#6B8E6B',
          letterSpacing: 2,
          fontWeight: 600,
        }}
      >
        {content.label}
      </span>
    </div>

    <p
      style={{
        fontSize: 38,
        fontFamily: FONTS.cursiveChinese,
        color: '#2C2924',
        fontWeight: 500,
        margin: 0,
        lineHeight: 1.8,
      }}
    >
      {content.description}
    </p>
  </>
);

export const NoteCard: React.FC<NoteCardProps> = ({
  content,
  visible = true,
}) => {
  if (!visible) {
    return null;
  }

  const renderContent = () => {
    if (isGrammarMode(content.label)) {
      return content.blocks && content.blocks.length > 0 ? (
        <GrammarBlocksDisplay blocks={content.blocks} label={content.label} />
      ) : (
        <GeneralContent content={content} />
      );
    }

    if (isTranslationMode(content.label)) {
      return <TranslationContent content={content} />;
    }

    return <GeneralContent content={content} />;
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: LAYOUT.noteCard.x,
        top: LAYOUT.noteCard.y,
        width: LAYOUT.noteCard.w,
        height: LAYOUT.noteCard.h,
        backgroundColor: COLORS.noteBg,
        borderRadius: 12,
        boxShadow: '2px 8px 24px rgba(0,0,0,0.06), 0 1px 3px rgba(0,0,0,0.04)',
        padding: '36px 40px',
        boxSizing: 'border-box',
      }}
    >
      <div style={{flex: 1, position: 'relative'}}>{renderContent()}</div>
    </div>
  );
};

export default NoteCard;
