const noteMappingStrategy = {
  name: 'remapped-note-focus-indices',
  description:
    'Reuse remapped notes[].focusIndices keyed by noteId for PHRASE_EXPLAIN segments.',
  resolveFocusIndices: ({noteId, noteById}) => [...(noteById.get(noteId)?.focusIndices || [])],
};

const grammarBlockSource = {
  name: 'old-schema-grammar-blocks-by-note-id',
  description:
    'Reuse remapped grammarBlocks from old schema segments keyed by noteId for GRAMMAR_EXPLAIN segments.',
  resolveGrammarBlocks: ({noteId, grammarBlocksByNoteId}) =>
    (grammarBlocksByNoteId.get(noteId) || []).map((block) => ({
      ...block,
      indices: [...block.indices],
    })),
};

const detectChapter01SentenceContext = () => undefined;

module.exports = {
  noteMappingStrategy,
  grammarBlockSource,
  detectChapter01SentenceContext,
};
