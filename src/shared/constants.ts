export interface ColorSystem {
  canvas: string;
  stageBg: string;
  stageBorder: string;
  noteBg: string;
  noteBorder: string;
  textUnread: string;
  textRead: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textLabel: string;
  highlightBg: string;
  currentWordBg: string;
  grammarSubject: string;
  grammarAttribute: string;
  grammarPredicate: string;
  grammarClause: string;
  grammarParenthetical: string;
  noteTipBg: string;
  noteTitle: string;
  accent: string;
  accentBg: string;
}

export const CANVAS = {
  width: 1080,
  height: 1920,
} as const;

export const LAYOUT = {
  header: {
    x: Math.round(CANVAS.width * 0.04),
    y: Math.round(CANVAS.height * 0.058),
    w: Math.round(CANVAS.width * 0.92),
    h: Math.round(CANVAS.height * 0.075),
  },
  textStage: {
    x: Math.round(CANVAS.width * 0.04),
    y: Math.round(CANVAS.height * 0.12),
    w: Math.round(CANVAS.width * 0.92),
    h: Math.round(CANVAS.height * 0.44),
  },
  noteCard: {
    x: Math.round(CANVAS.width * 0.04),
    y: Math.round(CANVAS.height * 0.58),
    w: Math.round(CANVAS.width * 0.92),
    h: Math.round(CANVAS.height * 0.295),
  },
  subtitle: {
    x: Math.round(CANVAS.width * 0.04),
    y: Math.round(CANVAS.height * 0.88),
    w: Math.round(CANVAS.width * 0.92),
    h: Math.round(CANVAS.height * 0.08),
  },
} as const;

export const COLORS: ColorSystem = {
  canvas: '#F3F0EA',
  stageBg: '#FDFCFA',
  stageBorder: '#E6E2DA',
  noteBg: '#FFF9F0',
  noteBorder: '#E8E4DC',
  textUnread: '#8D877D',
  textRead: '#2D2926',
  textPrimary: '#2C2924',
  textSecondary: '#58524A',
  textMuted: '#9C968C',
  textLabel: '#B5AEA2',
  highlightBg: 'rgba(225, 235, 178, 0.65)',
  currentWordBg: 'rgba(225, 235, 178, 0.65)',
  grammarSubject: '#E8D5B7',
  grammarAttribute: '#D4E8D4',
  grammarPredicate: '#D5E5F2',
  grammarClause: '#F2E5D5',
  grammarParenthetical: '#E8D8E8',
  noteTipBg: 'rgba(255, 215, 140, 0.25)',
  noteTitle: '#506f59',
  accent: '#9A7B5B',
  accentBg: 'rgba(154, 123, 91, 0.08)',
};

export const FONTS = {
  serif: "Georgia, 'Times New Roman', serif",
  sans: "'Microsoft YaHei', 'PingFang SC', -apple-system, sans-serif",
  handwriting: "'Comic Sans MS', cursive, sans-serif",
  cursiveChinese: "'Kaiti SC', STKaiti, 'AR PL UKai CN', '楷体', serif",
} as const;

export const TEXT_STYLES = {
  stage: {
    fontSize: 50, // 将字号调小一个级别
    lineHeight: 1.85,
  },
  note: {
    labelFontSize: 24,
    titleFontSize: 40,
    descriptionFontSize: 38,
    tipFontSize: 36,
  },
  subtitle: {
    fontSize: 32,
  },
} as const;

export const TEXT_STAGE_VIEWPORT = {
  paddingX: 50,
  paddingY: 40,
  labelFontSize: 14,
  labelMarginBottom: 16,
  viewportTopPadding: 2,
  viewportBottomSafe: 4,
  navTopPadding: 4, 
  navRowHeight: 24,
  navBorderHeight: 1,
  contentBottomMargin: 0,
} as const;

export const getTextStageViewportMetrics = () => {
  const lineHeightPx = TEXT_STYLES.stage.fontSize * TEXT_STYLES.stage.lineHeight;
  const labelBlockHeight = TEXT_STAGE_VIEWPORT.labelFontSize + TEXT_STAGE_VIEWPORT.labelMarginBottom;
  const navBlockHeight =
    TEXT_STAGE_VIEWPORT.navTopPadding +
    TEXT_STAGE_VIEWPORT.navRowHeight +
    TEXT_STAGE_VIEWPORT.navBorderHeight;
  const textRegionBudget =
    LAYOUT.textStage.h -
    TEXT_STAGE_VIEWPORT.paddingY * 2 -
    labelBlockHeight -
    navBlockHeight;
  const fullVisibleLineCount = Math.max(
    1,
    Math.floor(
      (textRegionBudget -
        TEXT_STAGE_VIEWPORT.viewportTopPadding -
        TEXT_STAGE_VIEWPORT.viewportBottomSafe) /
        lineHeightPx,
    ),
  );
  const textViewportHeight = fullVisibleLineCount * lineHeightPx;
  const textRegionHeight =
    textViewportHeight +
    TEXT_STAGE_VIEWPORT.viewportTopPadding +
    TEXT_STAGE_VIEWPORT.viewportBottomSafe;
  const contentWidth = LAYOUT.textStage.w - TEXT_STAGE_VIEWPORT.paddingX * 2;

  return {
    lineHeightPx,
    fullVisibleLineCount,
    textViewportHeight,
    textRegionHeight,
    contentWidth,
  };
};

export const ANIMATION = {
  fadeIn: {
    duration: 15,
  },
  slide: {
    duration: 20,
    distance: 30,
  },
  scroll: {
    duration: 25,
  },
} as const;

export const STAGE_LABELS: Record<string, string> = {
  INTRO: 'Opening',
  READING_CUE: 'Reading',
  PARAGRAPH_READ: 'Reading',
  SENTENCE_READ: 'Reading',
  PHRASE_EXPLAIN: 'Expression',
  GRAMMAR_EXPLAIN: 'Grammar',
  MEANING_EXPLAIN: 'Meaning',
  SUMMARY: 'Summary',
} as const;
