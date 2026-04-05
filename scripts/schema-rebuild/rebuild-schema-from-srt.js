const fs = require('fs');
const path = require('path');

const apostropheChars = /[鈥欌€榒]/g;
const standaloneApostrophePattern = /\b([A-Za-z]+)\s*[鈥?]\s+([A-Za-z]+)\b/g;

const normalizeAsciiApostrophe = (text) =>
  text
    .replace(apostropheChars, "'")
    .replace(standaloneApostrophePattern, "$1'$2");

const normalizeForMatch = (text) =>
  normalizeAsciiApostrophe(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');

const normalizeForSimilarity = (text) =>
  normalizeAsciiApostrophe(text)
    .toLowerCase()
    .replace(/[^a-z0-9\u3400-\u9fff]+/g, '');

const parseSrtTime = (raw) => {
  const [hms, ms] = raw.split(',');
  const [hours, minutes, seconds] = hms.split(':').map(Number);
  return hours * 3600 + minutes * 60 + seconds + Number(ms) / 1000;
};

const parseSrt = (content) =>
  content
    .trim()
    .split(/\r?\n\r?\n/)
    .map((block) => {
      const lines = block.split(/\r?\n/);
      const index = Number(lines[0].trim());
      const [startRaw, endRaw] = lines[1].split(/\s+-->\s+/);
      const text = lines.slice(2).join(' ').trim();
      return {
        index,
        startSec: parseSrtTime(startRaw),
        endSec: parseSrtTime(endRaw),
        text,
      };
    });

const isPureEnglishText = (text) =>
  /[A-Za-z]/.test(text) && !/[\u3400-\u9FFF]/.test(text);

const tokenizeEnglish = (text) =>
  normalizeAsciiApostrophe(text)
    .trim()
    .split(/\s+/)
    .filter(Boolean);

const extractLeadingEnglishText = (text) => {
  const normalized = normalizeAsciiApostrophe(text).trim();
  const match = normalized.match(/^[A-Za-z0-9 ,.;:!?'鈥?]+/);
  return match ? match[0].trim() : '';
};

const buildCanonicalText = (oldSchema) => {
  const fixedText = normalizeAsciiApostrophe(oldSchema.text);
  const fixedSentences = oldSchema.sentences.map((sentence) => ({
    ...sentence,
    text: normalizeAsciiApostrophe(sentence.text),
  }));

  const words = fixedText.split(/\s+/).filter(Boolean);
  let cursor = 0;
  const sentences = fixedSentences.map((sentence) => {
    const sentenceWords = sentence.text.split(/\s+/).filter(Boolean);
    const range = [cursor, cursor + sentenceWords.length - 1];
    cursor = range[1] + 1;
    return {
      ...sentence,
      range,
    };
  });

  return {text: fixedText, sentences, words};
};

const buildOldToNewWordMap = (oldWords, newWords) => {
  const map = new Array(oldWords.length);
  let oldIndex = 0;
  let newIndex = 0;

  while (oldIndex < oldWords.length && newIndex < newWords.length) {
    let combined = '';
    let end = oldIndex;
    let matched = false;

    while (end < oldWords.length && end - oldIndex < 3) {
      combined += oldWords[end];
      if (normalizeForMatch(combined) === normalizeForMatch(newWords[newIndex])) {
        for (let index = oldIndex; index <= end; index++) {
          map[index] = newIndex;
        }
        oldIndex = end + 1;
        newIndex++;
        matched = true;
        break;
      }
      end++;
    }

    if (matched) {
      continue;
    }

    const singleOld = normalizeForMatch(oldWords[oldIndex]);
    const singleNew = normalizeForMatch(newWords[newIndex]);
    if (singleOld === singleNew) {
      map[oldIndex] = newIndex;
      oldIndex++;
      newIndex++;
      continue;
    }

    throw new Error(
      `Failed to map old word "${oldWords[oldIndex]}" at ${oldIndex} to new word "${newWords[newIndex]}" at ${newIndex}`,
    );
  }

  if (oldIndex !== oldWords.length || newIndex !== newWords.length) {
    throw new Error(
      `Word map incomplete: oldIndex=${oldIndex}/${oldWords.length}, newIndex=${newIndex}/${newWords.length}`,
    );
  }

  return map;
};

const remapIndexList = (indices, map) =>
  [...new Set(indices.map((index) => map[index]).filter((index) => index !== undefined))].sort(
    (left, right) => left - right,
  );

const remapRange = (range, map) => [map[range[0]], map[range[1]]];

const toBigrams = (text) => {
  if (text.length <= 1) {
    return new Set([text]);
  }
  const grams = new Set();
  for (let index = 0; index < text.length - 1; index++) {
    grams.add(text.slice(index, index + 2));
  }
  return grams;
};

const finalizeReadingText = (range, canonicalWords) =>
  canonicalWords.slice(range[0], range[1] + 1).join(' ');

const buildSentenceIdFromRange = (range, sentences) => {
  const sentence = sentences.find(
    (item) => range[0] >= item.range[0] && range[1] <= item.range[1],
  );
  return sentence?.id;
};

const shouldCarrySentenceContext = (segment) =>
  ['PHRASE_EXPLAIN', 'GRAMMAR_EXPLAIN', 'MEANING_EXPLAIN'].includes(segment.type);

const readingCueMarkers = [
  '鍏堢湅涓嬪師鏂',
  '閫愬彞璁茶В',
  '鍏堢湅绗竴鍙',
  '鍏堢湅绗簩鍙',
  '鍏堢湅绗笁鍙',
  '绗洓鍙',
  '绗簲鍙',
  '鏈€鍚庝竴鍙',
  '鏀跺熬',
];

const isReadingCueText = (text) => readingCueMarkers.some((marker) => text.includes(marker));

const semanticSimilarity = (left, right) => {
  const normalizedLeft = normalizeForSimilarity(left);
  const normalizedRight = normalizeForSimilarity(right);

  if (!normalizedLeft || !normalizedRight) {
    return 0;
  }
  if (normalizedLeft === normalizedRight) {
    return 1;
  }
  if (
    normalizedLeft.includes(normalizedRight) ||
    normalizedRight.includes(normalizedLeft)
  ) {
    return 0.95;
  }

  const leftBigrams = toBigrams(normalizedLeft);
  const rightBigrams = toBigrams(normalizedRight);
  let common = 0;
  for (const gram of leftBigrams) {
    if (rightBigrams.has(gram)) {
      common++;
    }
  }
  return (2 * common) / (leftBigrams.size + rightBigrams.size);
};

const levenshteinDistance = (left, right) => {
  const rows = left.length + 1;
  const cols = right.length + 1;
  const table = Array.from({length: rows}, () => Array(cols).fill(0));

  for (let row = 0; row < rows; row++) {
    table[row][0] = row;
  }
  for (let col = 0; col < cols; col++) {
    table[0][col] = col;
  }

  for (let row = 1; row < rows; row++) {
    for (let col = 1; col < cols; col++) {
      const cost = left[row - 1] === right[col - 1] ? 0 : 1;
      table[row][col] = Math.min(
        table[row - 1][col] + 1,
        table[row][col - 1] + 1,
        table[row - 1][col - 1] + cost,
      );
    }
  }

  return table[left.length][right.length];
};

const tokenSimilarity = (left, right) => {
  const normalizedLeft = normalizeForMatch(left);
  const normalizedRight = normalizeForMatch(right);

  if (!normalizedLeft || !normalizedRight) {
    return 0;
  }
  if (normalizedLeft === normalizedRight) {
    return 1;
  }
  if (
    normalizedLeft.startsWith(normalizedRight) ||
    normalizedRight.startsWith(normalizedLeft)
  ) {
    return 0.88;
  }

  const distance = levenshteinDistance(normalizedLeft, normalizedRight);
  const maxLength = Math.max(normalizedLeft.length, normalizedRight.length, 1);
  return Math.max(0, 1 - distance / maxLength);
};

const findBestReadingRange = (cueText, canonicalWords, sentences, preferredSentenceId) => {
  const cueTokens = tokenizeEnglish(cueText);
  if (cueTokens.length === 0) {
    return null;
  }
  const normalizedCue = normalizeForMatch(cueText);

  const preferredRanges = preferredSentenceId
    ? sentences
        .filter((sentence) => sentence.id === preferredSentenceId)
        .map((sentence) => sentence.range)
    : [];
  const fallbackRanges = sentences
    .filter((sentence) => sentence.id !== preferredSentenceId)
    .map((sentence) => sentence.range);
  const searchRanges = [...preferredRanges, ...fallbackRanges];

  let best = null;

  for (const [rangeStart, rangeEnd] of searchRanges) {
    const sentenceLength = rangeEnd - rangeStart + 1;
    for (let start = rangeStart; start <= rangeEnd; start++) {
      for (let lengthDelta = -4; lengthDelta <= 4; lengthDelta++) {
        const candidateLength = cueTokens.length + lengthDelta;
        if (candidateLength <= 0 || candidateLength > sentenceLength) {
          continue;
        }

        const end = start + candidateLength - 1;
        if (end > rangeEnd) {
          continue;
        }

        const candidateWords = canonicalWords.slice(start, end + 1);
        const normalizedCandidate = normalizeForMatch(candidateWords.join(' '));
        const distance = levenshteinDistance(normalizedCue, normalizedCandidate);
        const maxLength = Math.max(normalizedCue.length, normalizedCandidate.length, 1);
        let score = Math.max(0, 1 - distance / maxLength);

        if (candidateLength === cueTokens.length) {
          let tokenBoost = 0;
          const comparableLength = Math.min(cueTokens.length, candidateWords.length);
          for (let index = 0; index < comparableLength; index++) {
            tokenBoost += tokenSimilarity(cueTokens[index], candidateWords[index]);
          }
          score += tokenBoost / Math.max(comparableLength, 1) / 10;
        }

        if (!best || score > best.score) {
          best = {score, range: [start, end]};
        }
      }
    }
  }

  return best;
};

const chooseBaseSegmentSequential = (
  cue,
  segments,
  cursor,
  currentSentenceId,
  desiredType,
) => {
  let bestIndex = cursor;
  let bestScore = -Infinity;
  const hasChinese = /[\u3400-\u9FFF]/.test(cue.text);
  const pureEnglish = isPureEnglishText(cue.text);

  for (let index = cursor; index < Math.min(cursor + 10, segments.length); index++) {
    const segment = segments[index];
    let score = semanticSimilarity(cue.text, segment.subtitle);

    if (currentSentenceId && segment.sentenceId === currentSentenceId) {
      score += 0.25;
    }
    if (
      currentSentenceId &&
      segment.sentenceId &&
      segment.sentenceId !== currentSentenceId
    ) {
      score -= 0.45;
    }
    if (desiredType === 'READING_CUE' && segment.type === 'READING_CUE') {
      score += 0.35;
    }
    if (
      desiredType &&
      ['PARAGRAPH_READ', 'SENTENCE_READ'].includes(desiredType) &&
      segment.type === desiredType
    ) {
      score += 0.2;
    }
    if (pureEnglish && (segment.type === 'PARAGRAPH_READ' || segment.type === 'SENTENCE_READ')) {
      score += 0.1;
    }
    if (hasChinese && (segment.type === 'PARAGRAPH_READ' || segment.type === 'SENTENCE_READ')) {
      score -= 0.25;
    }
    if (
      /缈昏瘧|缁撴瀯|閲嶇偣璇峾鐭|鍙ュ瀷|姣斿|鎰忔€潀瑙ｉ噴|璇硶/.test(cue.text) &&
      ['PHRASE_EXPLAIN', 'GRAMMAR_EXPLAIN', 'MEANING_EXPLAIN', 'SUMMARY'].includes(
        segment.type,
      )
    ) {
      score += 0.12;
    }

    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  }

  return {
    index: bestIndex,
    segment: segments[bestIndex],
  };
};

const buildRuntimeContext = (oldSchema) => {
  const canonical = buildCanonicalText(oldSchema);
  const oldToNewWordMap = buildOldToNewWordMap(oldSchema.words, canonical.words);

  const remappedNotes = oldSchema.notes.map((note) => {
    const nextNote = {...note};
    if (note.focusIndices) {
      nextNote.focusIndices = remapIndexList(note.focusIndices, oldToNewWordMap);
    }
    return nextNote;
  });
  const noteById = new Map(remappedNotes.map((note) => [note.id, note]));
  const grammarBlocksByNoteId = new Map();

  const oldSegments = oldSchema.audioTimeline.segments.map((segment) => {
    const nextSegment = {...segment};
    if (segment.wordRange) {
      nextSegment.wordRange = remapRange(segment.wordRange, oldToNewWordMap);
    }
    if (segment.focusIndices) {
      nextSegment.focusIndices = remapIndexList(segment.focusIndices, oldToNewWordMap);
    }
    if (segment.grammarBlocks) {
      nextSegment.grammarBlocks = segment.grammarBlocks.map((block) => ({
        ...block,
        indices: remapIndexList(block.indices, oldToNewWordMap),
      }));
      if (segment.noteId && !grammarBlocksByNoteId.has(segment.noteId)) {
        grammarBlocksByNoteId.set(segment.noteId, nextSegment.grammarBlocks);
      }
    }
    return nextSegment;
  });

  return {
    canonical,
    remappedNotes,
    noteById,
    grammarBlocksByNoteId,
    oldSegments,
  };
};

const defaultNoteMappingStrategy = {
  resolveFocusIndices: ({noteId, noteById}) => [...(noteById.get(noteId)?.focusIndices || [])],
};

const defaultGrammarBlockSource = {
  resolveGrammarBlocks: ({noteId, grammarBlocksByNoteId}) =>
    (grammarBlocksByNoteId.get(noteId) || []).map((block) => ({
      ...block,
      indices: [...block.indices],
    })),
};

const rebuildSchemaFromSrt = (config) => {
  const repoRoot = path.resolve(__dirname, '..', '..');
  const schemaPath = path.join(repoRoot, config.paths.schema);
  const srtPath = path.join(repoRoot, config.paths.srt);

  const oldSchema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
  const srtContent = fs.readFileSync(srtPath, 'utf8');
  const cues = parseSrt(srtContent);
  const context = buildRuntimeContext(oldSchema);
  const noteMappingStrategy = config.noteMappingStrategy || defaultNoteMappingStrategy;
  const grammarBlockSource = config.grammarBlockSource || defaultGrammarBlockSource;

  const getManualOverride = (cueIndex) =>
    (config.manualBlocks || []).find(
      (block) => cueIndex >= block.start && cueIndex <= block.end,
    ) || null;

  const rebuiltSegments = [];
  let baseCursor = 0;
  let currentSentenceId = null;

  for (let index = 0; index < cues.length; index++) {
    const cue = cues[index];
    const contextUpdate = config.detectSentenceContext?.(cue.text);
    if (contextUpdate !== undefined) {
      currentSentenceId = contextUpdate;
    }
    const manualOverride = getManualOverride(cue.index);
    if (manualOverride?.sentenceId) {
      currentSentenceId = manualOverride.sentenceId;
    }

    const readingCandidateText = isPureEnglishText(cue.text)
      ? cue.text
      : extractLeadingEnglishText(cue.text);
    const provisionalReadingMatch =
      readingCandidateText &&
      findBestReadingRange(
        readingCandidateText,
        context.canonical.words,
        context.canonical.sentences,
        currentSentenceId,
      );
    const desiredType =
      manualOverride?.type ||
      (index === 0
        ? 'INTRO'
        : isReadingCueText(cue.text)
          ? 'READING_CUE'
          : provisionalReadingMatch && provisionalReadingMatch.score >= 0.72
            ? index < 20
              ? 'PARAGRAPH_READ'
              : 'SENTENCE_READ'
            : null);
    const readAlignmentThreshold =
      manualOverride &&
      (manualOverride.type === 'PARAGRAPH_READ' || manualOverride.type === 'SENTENCE_READ')
        ? 0.4
        : 0.72;
    const {index: nextCursor, segment: base} = chooseBaseSegmentSequential(
      cue,
      context.oldSegments,
      baseCursor,
      currentSentenceId,
      desiredType,
    );
    baseCursor = nextCursor;
    const readingMatch =
      readingCandidateText &&
      findBestReadingRange(
        readingCandidateText,
        context.canonical.words,
        context.canonical.sentences,
        currentSentenceId || base.sentenceId,
      );
    const segment = {
      id: `seg_${String(index + 1).padStart(3, '0')}`,
      sourceSegmentIndex: cue.index - 1,
      startSec: Number(cue.startSec.toFixed(3)),
      endSec: Number(cue.endSec.toFixed(3)),
      subtitle: cue.text,
      sourceText: cue.text,
      type: base.type,
    };

    if (desiredType === 'INTRO') {
      segment.type = 'INTRO';
    } else if (desiredType === 'READING_CUE') {
      segment.type = 'READING_CUE';
    } else if (desiredType) {
      segment.type = desiredType;
    }

    if (base.noteId) {
      segment.noteId = base.noteId;
    }
    if (base.sentenceId && shouldCarrySentenceContext(base)) {
      segment.sentenceId = base.sentenceId;
    }
    if (base.focusIndices) {
      segment.focusIndices = [...base.focusIndices];
    }
    if (base.grammarBlocks) {
      segment.grammarBlocks = base.grammarBlocks.map((block) => ({
        ...block,
        indices: [...block.indices],
      }));
    }
    if (base.highlightMode) {
      segment.highlightMode = base.highlightMode;
    }
    if (base.progressUnit) {
      segment.progressUnit = base.progressUnit;
    }
    if (base.timingMode && !/READ$/.test(base.type)) {
      segment.timingMode = base.timingMode;
    }

    if (
      (segment.type === 'PARAGRAPH_READ' || segment.type === 'SENTENCE_READ') &&
      readingMatch &&
      readingMatch.score >= readAlignmentThreshold
    ) {
      const range = readingMatch.range;
      segment.wordRange = range;
      segment.sentenceId =
        buildSentenceIdFromRange(range, context.canonical.sentences) || base.sentenceId;
      segment.subtitle = finalizeReadingText(range, context.canonical.words);
      segment.sourceText = segment.subtitle;
      segment.highlightMode = 'progressive';
      segment.progressUnit = 'word';
      delete segment.timingMode;
      delete segment.focusIndices;
      delete segment.grammarBlocks;
      delete segment.noteId;
    } else {
      segment.subtitle = normalizeAsciiApostrophe(cue.text);
      segment.sourceText = segment.subtitle;
      delete segment.wordRange;
      if (segment.type !== 'PHRASE_EXPLAIN') {
        delete segment.focusIndices;
      }
      if (segment.type !== 'GRAMMAR_EXPLAIN') {
        delete segment.grammarBlocks;
      }
      if (segment.type === 'INTRO' || segment.type === 'READING_CUE' || segment.type === 'SUMMARY') {
        delete segment.sentenceId;
        delete segment.noteId;
        delete segment.focusIndices;
        delete segment.grammarBlocks;
        delete segment.progressUnit;
        delete segment.timingMode;
        if (segment.type !== 'READING_CUE') {
          delete segment.highlightMode;
        }
      }
    }

    if (segment.type === 'PHRASE_EXPLAIN' && segment.noteId) {
      segment.focusIndices = noteMappingStrategy.resolveFocusIndices({
        noteId: segment.noteId,
        noteById: context.noteById,
        cue,
        segment,
        context,
      });
      delete segment.grammarBlocks;
    }
    if (segment.type === 'GRAMMAR_EXPLAIN' && segment.noteId) {
      segment.grammarBlocks = grammarBlockSource.resolveGrammarBlocks({
        noteId: segment.noteId,
        grammarBlocksByNoteId: context.grammarBlocksByNoteId,
        cue,
        segment,
        context,
      });
      delete segment.focusIndices;
    }
    if (segment.type === 'MEANING_EXPLAIN' || segment.type === 'SUMMARY') {
      delete segment.focusIndices;
      delete segment.grammarBlocks;
    }
    if (manualOverride) {
      segment.type = manualOverride.type;

      if (manualOverride.sentenceId) {
        segment.sentenceId = manualOverride.sentenceId;
      } else if (
        segment.type === 'INTRO' ||
        segment.type === 'READING_CUE' ||
        segment.type === 'SUMMARY'
      ) {
        delete segment.sentenceId;
      }

      if (manualOverride.noteId) {
        segment.noteId = manualOverride.noteId;
      } else if (segment.type === 'INTRO' || segment.type === 'READING_CUE') {
        delete segment.noteId;
      }

      if (segment.type === 'PHRASE_EXPLAIN' && segment.noteId) {
        segment.focusIndices = noteMappingStrategy.resolveFocusIndices({
          noteId: segment.noteId,
          noteById: context.noteById,
          cue,
          segment,
          context,
        });
        delete segment.grammarBlocks;
      }
      if (segment.type === 'GRAMMAR_EXPLAIN' && segment.noteId) {
        segment.grammarBlocks = grammarBlockSource.resolveGrammarBlocks({
          noteId: segment.noteId,
          grammarBlocksByNoteId: context.grammarBlocksByNoteId,
          cue,
          segment,
          context,
        });
        delete segment.focusIndices;
      }
      if (segment.type === 'MEANING_EXPLAIN' || segment.type === 'SUMMARY') {
        delete segment.focusIndices;
        delete segment.grammarBlocks;
      }
      if (segment.type !== 'PARAGRAPH_READ' && segment.type !== 'SENTENCE_READ') {
        delete segment.wordRange;
        delete segment.progressUnit;
        delete segment.timingMode;
        if (segment.type !== 'PHRASE_EXPLAIN' && segment.type !== 'GRAMMAR_EXPLAIN') {
          delete segment.highlightMode;
        }
      }
    }

    rebuiltSegments.push(segment);
  }

  const nextSchema = {
    ...oldSchema,
    meta: {
      ...oldSchema.meta,
      sourceTimelineFile: config.meta.sourceTimelineFile,
      generatedFrom: config.meta.generatedFrom,
    },
    text: context.canonical.text,
    sentences: context.canonical.sentences,
    words: context.canonical.words,
    notes: context.remappedNotes,
    audioTimeline: {
      ...oldSchema.audioTimeline,
      durationSec: Number(cues[cues.length - 1].endSec.toFixed(3)),
      segmentCount: rebuiltSegments.length,
      hasWordTimestamps: false,
      source: config.meta.audioTimelineSource,
      sourceTimelineFile: config.meta.sourceTimelineFile,
      correction: {
        status: 'corrected_from_source',
        method: config.meta.correctionMethod,
      },
      segments: rebuiltSegments,
    },
  };

  fs.writeFileSync(schemaPath, `${JSON.stringify(nextSchema, null, 2)}\n`, 'utf8');

  return {
    schemaPath,
    srtPath,
    segmentCount: rebuiltSegments.length,
  };
};

module.exports = {
  rebuildSchemaFromSrt,
};
