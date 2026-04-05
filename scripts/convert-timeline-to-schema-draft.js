#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const SEGMENT_TYPES = {
  INTRO: 'INTRO',
  READING_CUE: 'READING_CUE',
  PARAGRAPH_READ: 'PARAGRAPH_READ',
  SENTENCE_READ: 'SENTENCE_READ',
  SUMMARY: 'SUMMARY',
};

const DEFAULT_SERIES = 'Close Reading';
const DEFAULT_VERSION = '1.1';
const SENTENCE_ABBREVIATIONS = new Set([
  'Mr.',
  'Mrs.',
  'Ms.',
  'Dr.',
  'Prof.',
  'Jr.',
  'Sr.',
  'St.',
]);

const parseArgs = (argv) => {
  const args = {};

  for (let index = 0; index < argv.length; index++) {
    const part = argv[index];
    if (!part.startsWith('--')) {
      continue;
    }

    const key = part.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith('--')) {
      args[key] = 'true';
      continue;
    }

    args[key] = next;
    index += 1;
  }

  return args;
};

const printUsageAndExit = (message) => {
  if (message) {
    console.error(message);
  }

  console.error(`
Usage:
  node scripts/convert-timeline-to-schema-draft.js \\
    --input <timeline.tts.timeline.json> \\
    --output <target.schema-v1.json> \\
    [--reference-schema <reference.schema-v1.json>] \\
    [--report-output <report.json>] \\
    [--audio-src <runtime-audio-file>] \\
    [--source-audio-file <source-audio-file>] \\
    [--source-name <source-name>] \\
    [--id <schema-id>] \\
    [--series <series-title>] \\
    [--chapter <chapter-number>] \\
    [--chapter-title <chapter-title>] \\
    [--episode <episode-number>]
`);
  process.exit(1);
};

const readJson = (filePath) => {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
};

const ensureDir = (filePath) => {
  fs.mkdirSync(path.dirname(filePath), {recursive: true});
};

const stripBom = (value) => {
  if (value.charCodeAt(0) === 0xfeff) {
    return value.slice(1);
  }

  return value;
};

const readJsonSafe = (filePath) => {
  const content = stripBom(fs.readFileSync(filePath, 'utf8'));
  return JSON.parse(content);
};

const isEnglishToken = (token) => /[A-Za-z]/.test(token);

const normalizeWhitespace = (value) => value.replace(/\s+/g, ' ').trim();

const joinTokenTexts = (tokens, separator = '') =>
  normalizeWhitespace(tokens.map((token) => token.text ?? '').join(separator));

const joinEnglishWords = (words) =>
  normalizeWhitespace(words.map((word) => word.text ?? '').join(' '));

const isSentenceBoundaryWord = (word) => {
  if (!/[.!?]["']?$/.test(word)) {
    return false;
  }

  return !SENTENCE_ABBREVIATIONS.has(word);
};

const parseSourceName = (sourceName) => {
  const match = /^([A-Za-z]+)(\d+)Chapter(\d+)_(\d+)$/.exec(sourceName);
  if (!match) {
    return null;
  }

  return {
    seriesCode: `${match[1].toLowerCase()}${match[2]}`,
    chapter: Number(match[3]),
    episode: Number(match[4]),
  };
};

const buildSchemaId = (sourceName) => {
  const parsed = parseSourceName(sourceName);
  if (!parsed) {
    return sourceName
      .replace(/([a-z])([A-Z])/g, '$1_$2')
      .replace(/[^\w]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .toLowerCase();
  }

  return `${parsed.seriesCode}_ch${String(parsed.chapter).padStart(2, '0')}_${String(
    parsed.episode,
  ).padStart(2, '0')}`;
};

const buildGeneratedFrom = (timelineFileName) =>
  `schema-v1.1 draft generated from ${timelineFileName}`;

const getSentenceRanges = (words) => {
  const ranges = [];
  let sentenceStart = 0;

  for (let index = 0; index < words.length; index++) {
    if (isSentenceBoundaryWord(words[index])) {
      ranges.push([sentenceStart, index]);
      sentenceStart = index + 1;
    }
  }

  if (sentenceStart < words.length) {
    ranges.push([sentenceStart, words.length - 1]);
  }

  return ranges;
};

const buildSentenceObjects = (words) => {
  const ranges = getSentenceRanges(words);
  return ranges.map(([start, end], index) => ({
    id: `s${String(index + 1).padStart(3, '0')}`,
    range: [start, end],
    text: words.slice(start, end + 1).join(' '),
  }));
};

const findSentenceIdForRange = (sentences, start, end) => {
  const sentence = sentences.find(
    (item) => start >= item.range[0] && end <= item.range[1],
  );
  return sentence?.id;
};

const extractSegmentData = (segment) => {
  const words = Array.isArray(segment.words) ? segment.words : [];
  const englishWords = words.filter((word) => isEnglishToken(word.text ?? ''));
  const englishCount = englishWords.length;
  const totalCount = words.length;
  const englishRatio = totalCount === 0 ? 0 : englishCount / totalCount;
  const firstEnglishIndex = words.findIndex((word) =>
    isEnglishToken(word.text ?? ''),
  );
  const lastEnglishIndex =
    firstEnglishIndex === -1
      ? -1
      : words.length -
        1 -
        [...words]
          .reverse()
          .findIndex((word) => isEnglishToken(word.text ?? ''));

  const prefixTokens =
    firstEnglishIndex > 0 ? words.slice(0, firstEnglishIndex) : [];
  const suffixTokens =
    lastEnglishIndex >= 0 && lastEnglishIndex + 1 < words.length
      ? words.slice(lastEnglishIndex + 1)
      : [];

  return {
    ...segment,
    words,
    englishWords,
    englishCount,
    englishRatio,
    prefixTokens,
    suffixTokens,
  };
};

const findInitialReadingEnd = (segments, startIndex) => {
  let currentIndex = startIndex;
  let lastEnglishEnd = null;
  let accumulatedWords = 0;

  while (currentIndex < segments.length) {
    const segment = segments[currentIndex];
    if (segment.englishCount === 0) {
      break;
    }

    const hasPrefixCue = segment.prefixTokens.length > 0;
    const englishTexts = segment.englishWords.map((word) => word.text);
    const endsSentence =
      englishTexts.length > 0 &&
      isSentenceBoundaryWord(englishTexts[englishTexts.length - 1]);
    const gapFromPrevious =
      lastEnglishEnd === null ? 0 : Math.max(0, segment.start - lastEnglishEnd);

    if (
      currentIndex > startIndex &&
      hasPrefixCue &&
      accumulatedWords > 0 &&
      gapFromPrevious >= 0.3
    ) {
      break;
    }

    accumulatedWords += segment.englishCount;
    lastEnglishEnd = segment.end;

    if (
      currentIndex > startIndex &&
      hasPrefixCue &&
      endsSentence &&
      gapFromPrevious >= 0.3
    ) {
      return currentIndex - 1;
    }

    currentIndex += 1;
  }

  return currentIndex - 1;
};

const isLikelyRereadSegment = (segment) => {
  return segment.englishCount >= 4 && segment.englishRatio >= 0.5;
};

const findWordRange = (canonicalWords, targetWords) => {
  if (targetWords.length === 0) {
    return null;
  }

  const maxStart = canonicalWords.length - targetWords.length;
  for (let start = 0; start <= maxStart; start++) {
    let matched = true;
    for (let offset = 0; offset < targetWords.length; offset++) {
      if (canonicalWords[start + offset] !== targetWords[offset]) {
        matched = false;
        break;
      }
    }

    if (matched) {
      return [start, start + targetWords.length - 1];
    }
  }

  return null;
};

const createPassiveSegment = ({
  id,
  sourceSegmentIndex,
  startSec,
  endSec,
  subtitle,
  sourceText,
  type,
}) => ({
  id,
  sourceSegmentIndex,
  startSec,
  endSec,
  subtitle,
  sourceText,
  type,
});

const createReadingSegment = ({
  id,
  sourceSegmentIndex,
  startSec,
  endSec,
  subtitle,
  sourceText,
  type,
  wordRange,
  wordTimings,
  sentenceId,
}) => ({
  id,
  sourceSegmentIndex,
  startSec,
  endSec,
  subtitle,
  sourceText,
  type,
  wordRange,
  wordTimings,
  sentenceId,
  highlightMode: 'progressive',
  progressUnit: 'word',
  timingMode: 'word_timestamps',
});

const buildMeta = ({args, inputPath, sourceName, referenceSchema}) => {
  const inferred = parseSourceName(sourceName);
  const referenceMeta = referenceSchema?.meta ?? {};

  return {
    series: args.series ?? referenceMeta.series ?? DEFAULT_SERIES,
    sourceName,
    chapter: Number(args.chapter ?? referenceMeta.chapter ?? inferred?.chapter ?? 0),
    chapterTitle: args['chapter-title'] ?? referenceMeta.chapterTitle ?? '',
    episode: Number(args.episode ?? referenceMeta.episode ?? inferred?.episode ?? 0),
    sourceTimelineFile: path.basename(inputPath),
    sourceAudioFile:
      args['source-audio-file'] ??
      referenceMeta.sourceAudioFile ??
      `${sourceName}.mp3`,
    generatedFrom: buildGeneratedFrom(path.basename(inputPath)),
  };
};

const convertTimelineToDraft = ({
  timeline,
  args,
  inputPath,
  outputPath,
  referenceSchema,
}) => {
  const sourceName =
    args['source-name'] ??
    path.basename(inputPath).replace(/\.tts\.timeline\.json$/i, '');
  const schemaId = args.id ?? buildSchemaId(sourceName);
  const meta = buildMeta({args, inputPath, sourceName, referenceSchema});
  const processedSegments = timeline.segments.map(extractSegmentData);
  const firstReadingIndex = processedSegments.findIndex(
    (segment) => segment.englishCount > 0,
  );

  if (firstReadingIndex === -1) {
    throw new Error('No English reading segment found in source timeline.');
  }

  const initialReadingEnd = findInitialReadingEnd(processedSegments, firstReadingIndex);
  const canonicalWords = processedSegments
    .slice(firstReadingIndex, initialReadingEnd + 1)
    .flatMap((segment) => segment.englishWords.map((word) => word.text));

  if (canonicalWords.length === 0) {
    throw new Error('Unable to build canonical English text from source timeline.');
  }

  const sentences = buildSentenceObjects(canonicalWords);
  const generatedSegments = [];
  const report = {
    input: path.resolve(inputPath),
    output: path.resolve(outputPath),
    sourceName,
    schemaId,
    summary: {
      sourceSegments: processedSegments.length,
      generatedSegments: 0,
      canonicalWordCount: canonicalWords.length,
      sentenceCount: sentences.length,
      notesGenerated: 0,
      splitMixedSegments: 0,
      rereadSegmentsRecovered: 0,
      summaryFallbackSegments: 0,
    },
    warnings: [],
    todos: [
      'Author notes[] manually. The script leaves notes empty.',
      'Review all SUMMARY fallback segments and reclassify them into PHRASE_EXPLAIN / GRAMMAR_EXPLAIN / MEANING_EXPLAIN as needed.',
      'Repair mojibake or broken Chinese subtitle text where present in the source timeline.',
      'Verify sentence boundaries, especially if the canonical English text uses non-standard punctuation.',
      'Verify audioTimeline.audioSrc points to an existing asset under public/ before final rendering.',
    ],
    segments: [],
  };

  let segmentCounter = 1;
  const nextSegmentId = () => `seg_${String(segmentCounter++).padStart(3, '0')}`;

  for (let index = 0; index < processedSegments.length; index++) {
    const segment = processedSegments[index];
    const sourceSegmentIndex = index;
    const sourceText = normalizeWhitespace(segment.text ?? '');
    const cueText = joinTokenTexts(segment.prefixTokens);
    const englishText = joinEnglishWords(segment.englishWords);
    const hasPrefixCue = cueText.length > 0 && segment.englishCount > 0;

    if (index < firstReadingIndex) {
      const type =
        generatedSegments.length === 0
          ? SEGMENT_TYPES.INTRO
          : SEGMENT_TYPES.READING_CUE;
      generatedSegments.push(
        createPassiveSegment({
          id: nextSegmentId(),
          sourceSegmentIndex,
          startSec: segment.start,
          endSec: segment.end,
          subtitle: sourceText,
          sourceText,
          type,
        }),
      );
      report.segments.push({
        sourceSegmentIndex,
        strategy: type,
      });
      continue;
    }

    if (index <= initialReadingEnd) {
      if (hasPrefixCue) {
        const firstEnglishStart = segment.englishWords[0].start;
        generatedSegments.push(
          createPassiveSegment({
            id: nextSegmentId(),
            sourceSegmentIndex,
            startSec: segment.start,
            endSec: firstEnglishStart,
            subtitle: cueText,
            sourceText: cueText,
            type: SEGMENT_TYPES.READING_CUE,
          }),
        );
        report.summary.splitMixedSegments += 1;
      }

      const wordRange = findWordRange(
        canonicalWords,
        segment.englishWords.map((word) => word.text),
      );
      if (!wordRange) {
        throw new Error(
          `Unable to map initial reading segment ${index} to canonical word space.`,
        );
      }

      generatedSegments.push(
        createReadingSegment({
          id: nextSegmentId(),
          sourceSegmentIndex,
          startSec:
            hasPrefixCue && segment.englishWords[0]
              ? segment.englishWords[0].start
              : segment.start,
          endSec: segment.end,
          subtitle: englishText,
          sourceText: englishText,
          type: SEGMENT_TYPES.PARAGRAPH_READ,
          wordRange,
          wordTimings: segment.englishWords.map((word) => ({
            startSec: word.start,
            endSec: word.end,
            text: word.text,
          })),
          sentenceId: findSentenceIdForRange(sentences, wordRange[0], wordRange[1]),
        }),
      );

      report.segments.push({
        sourceSegmentIndex,
        strategy: hasPrefixCue
          ? 'READING_CUE + PARAGRAPH_READ'
          : 'PARAGRAPH_READ',
      });
      continue;
    }

    if (isLikelyRereadSegment(segment)) {
      const wordRange = findWordRange(
        canonicalWords,
        segment.englishWords.map((word) => word.text),
      );

      if (wordRange) {
        const sentenceId = findSentenceIdForRange(
          sentences,
          wordRange[0],
          wordRange[1],
        );
        const isSentenceAligned = !!sentenceId;

        if (hasPrefixCue) {
          const firstEnglishStart = segment.englishWords[0].start;
          generatedSegments.push(
            createPassiveSegment({
              id: nextSegmentId(),
              sourceSegmentIndex,
              startSec: segment.start,
              endSec: firstEnglishStart,
              subtitle: cueText,
              sourceText: cueText,
              type: SEGMENT_TYPES.READING_CUE,
            }),
          );
          report.summary.splitMixedSegments += 1;
        }

        generatedSegments.push(
          createReadingSegment({
            id: nextSegmentId(),
            sourceSegmentIndex,
            startSec:
              hasPrefixCue && segment.englishWords[0]
                ? segment.englishWords[0].start
                : segment.start,
            endSec: segment.end,
            subtitle: englishText,
            sourceText: englishText,
            type: isSentenceAligned
              ? SEGMENT_TYPES.SENTENCE_READ
              : SEGMENT_TYPES.PARAGRAPH_READ,
            wordRange,
            wordTimings: segment.englishWords.map((word) => ({
              startSec: word.start,
              endSec: word.end,
              text: word.text,
            })),
            sentenceId,
          }),
        );

        report.summary.rereadSegmentsRecovered += 1;
        report.segments.push({
          sourceSegmentIndex,
          strategy: hasPrefixCue
            ? 'READING_CUE + reread'
            : 'reread',
        });
        continue;
      }

      report.warnings.push(
        `Segment ${index} looks like a reread candidate but could not be mapped to canonical words.`,
      );
    }

    generatedSegments.push(
      createPassiveSegment({
        id: nextSegmentId(),
        sourceSegmentIndex,
        startSec: segment.start,
        endSec: segment.end,
        subtitle: sourceText,
        sourceText,
        type: SEGMENT_TYPES.SUMMARY,
      }),
    );
    report.summary.summaryFallbackSegments += 1;
    report.segments.push({
      sourceSegmentIndex,
      strategy: 'SUMMARY fallback',
    });
  }

  report.summary.generatedSegments = generatedSegments.length;

  const schema = {
    version: DEFAULT_VERSION,
    id: schemaId,
    meta,
    text: canonicalWords.join(' '),
    sentences,
    words: canonicalWords,
    notes: [],
    audioTimeline: {
      audioSrc:
        args['audio-src'] ??
        referenceSchema?.audioTimeline?.audioSrc ??
        `${sourceName}.mp3`,
      durationSec: Number(timeline.segments.at(-1)?.end ?? 0),
      segmentCount: generatedSegments.length,
      hasWordTimestamps: true,
      source: timeline.source ?? referenceSchema?.audioTimeline?.source ?? 'timeline_import',
      sourceTimelineFile: path.basename(inputPath),
      sourceAudioFile: meta.sourceAudioFile,
      correction: {
        status: 'draft_generated_from_source',
        method:
          'auto_generated_reading_layer_with_mixed_segment_split_and_summary_fallback_for_unclassified_explanations',
      },
      segments: generatedSegments,
    },
  };

  return {schema, report};
};

const validateDraft = (schema, report) => {
  if (schema.audioTimeline.segmentCount !== schema.audioTimeline.segments.length) {
    report.warnings.push('segmentCount does not match generated segments length.');
  }

  for (const segment of schema.audioTimeline.segments) {
    if (segment.wordRange && segment.wordTimings) {
      const expected =
        Number(segment.wordRange[1]) - Number(segment.wordRange[0]) + 1;
      if (segment.wordTimings.length !== expected) {
        report.warnings.push(
          `${segment.id}: wordTimings length ${segment.wordTimings.length} does not match wordRange size ${expected}.`,
        );
      }
    }
  }

  const missingChapterTitle = !schema.meta.chapterTitle;
  if (missingChapterTitle) {
    report.warnings.push(
      'meta.chapterTitle is empty. Provide --chapter-title or a reference schema before final delivery.',
    );
  }
};

const main = () => {
  const args = parseArgs(process.argv.slice(2));
  const inputPath = args.input;
  const outputPath = args.output;

  if (!inputPath || !outputPath) {
    printUsageAndExit('Missing required --input or --output.');
  }

  const timeline = readJsonSafe(path.resolve(inputPath));
  const referenceSchema = args['reference-schema']
    ? readJsonSafe(path.resolve(args['reference-schema']))
    : null;

  const {schema, report} = convertTimelineToDraft({
    timeline,
    args,
    inputPath: path.resolve(inputPath),
    outputPath: path.resolve(outputPath),
    referenceSchema,
  });

  validateDraft(schema, report);

  ensureDir(path.resolve(outputPath));
  fs.writeFileSync(path.resolve(outputPath), `${JSON.stringify(schema, null, 2)}\n`, 'utf8');

  if (args['report-output']) {
    ensureDir(path.resolve(args['report-output']));
    fs.writeFileSync(
      path.resolve(args['report-output']),
      `${JSON.stringify(report, null, 2)}\n`,
      'utf8',
    );
  }

  console.log(
    JSON.stringify(
      {
        output: path.resolve(outputPath),
        reportOutput: args['report-output']
          ? path.resolve(args['report-output'])
          : null,
        generatedSegments: report.summary.generatedSegments,
        canonicalWordCount: report.summary.canonicalWordCount,
        sentenceCount: report.summary.sentenceCount,
        warnings: report.warnings.length,
      },
      null,
      2,
    ),
  );
};

main();
