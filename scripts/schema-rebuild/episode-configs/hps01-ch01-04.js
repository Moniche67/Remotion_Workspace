const {
  noteMappingStrategy,
  grammarBlockSource,
  detectChapter01SentenceContext,
} = require('./shared');

module.exports = {
  episodeId: 'hps01-ch01-04',
  paths: {
    schema: 'src/data/hp_book1/chapter01/HPS01Chapter1_04.schema-v1.json',
    srt: 'src/data/hp_book1/chapter01/HPS01Chapter1_04.srt',
  },
  meta: {
    sourceTimelineFile: 'HPS01Chapter1_04.srt',
    generatedFrom:
      'schema-v1.1 rebuilt from HPS01Chapter1_04.srt with schema-anchor remap',
    audioTimelineSource: 'srt_recut_with_schema_anchor_remap',
    correctionMethod:
      'resegmented_from_srt_with_note_sentence_anchor_remap_word_timings_removed_and_apostrophes_normalized',
  },
  manualBlocks: [
    {start: 1, end: 1, type: 'INTRO'},
    {start: 2, end: 2, type: 'READING_CUE'},
    {start: 3, end: 7, type: 'PARAGRAPH_READ', sentenceId: 's001'},
    {start: 8, end: 11, type: 'PARAGRAPH_READ', sentenceId: 's002'},
    {start: 12, end: 12, type: 'PARAGRAPH_READ', sentenceId: 's003'},

    {start: 13, end: 13, type: 'READING_CUE'},
    {start: 14, end: 18, type: 'SENTENCE_READ', sentenceId: 's001'},
    {start: 19, end: 21, type: 'GRAMMAR_EXPLAIN', sentenceId: 's001'},
    {start: 22, end: 22, type: 'READING_CUE'},
    {start: 23, end: 23, type: 'SENTENCE_READ', sentenceId: 's001'},
    {start: 24, end: 28, type: 'PHRASE_EXPLAIN', sentenceId: 's001'},
    {start: 29, end: 32, type: 'GRAMMAR_EXPLAIN', sentenceId: 's001'},
    {start: 33, end: 35, type: 'GRAMMAR_EXPLAIN', sentenceId: 's001'},
    {start: 36, end: 41, type: 'PHRASE_EXPLAIN', sentenceId: 's001'},
    {start: 42, end: 46, type: 'GRAMMAR_EXPLAIN', sentenceId: 's001'},
    {start: 47, end: 47, type: 'MEANING_EXPLAIN', sentenceId: 's001'},

    {start: 48, end: 48, type: 'READING_CUE'},
    {start: 49, end: 52, type: 'SENTENCE_READ', sentenceId: 's002'},
    {start: 53, end: 53, type: 'GRAMMAR_EXPLAIN', sentenceId: 's002'},
    {start: 54, end: 54, type: 'READING_CUE'},
    {start: 55, end: 55, type: 'SENTENCE_READ', sentenceId: 's002'},
    {start: 56, end: 58, type: 'PHRASE_EXPLAIN', sentenceId: 's002'},
    {start: 59, end: 60, type: 'SENTENCE_READ', sentenceId: 's002'},
    {start: 61, end: 67, type: 'PHRASE_EXPLAIN', sentenceId: 's002'},
    {start: 68, end: 68, type: 'MEANING_EXPLAIN', sentenceId: 's002'},

    {start: 69, end: 69, type: 'READING_CUE'},
    {start: 70, end: 70, type: 'SENTENCE_READ', sentenceId: 's003'},
    {start: 71, end: 74, type: 'GRAMMAR_EXPLAIN', sentenceId: 's003'},
    {start: 75, end: 75, type: 'MEANING_EXPLAIN', sentenceId: 's003'},
    {start: 76, end: 76, type: 'SUMMARY'},
  ],
  noteMappingStrategy,
  grammarBlockSource,
  detectSentenceContext: detectChapter01SentenceContext,
};
