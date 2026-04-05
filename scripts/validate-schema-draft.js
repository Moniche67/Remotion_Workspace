#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const parseArgs = (argv) => {
  const args = {};

  for (let index = 0; index < argv.length; index++) {
    const value = argv[index];
    if (!value.startsWith('--')) {
      continue;
    }

    const key = value.slice(2);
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

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

const readJson = (filePath) => JSON.parse(fs.readFileSync(filePath, 'utf8'));

const main = () => {
  const args = parseArgs(process.argv.slice(2));
  if (!args.input) {
    fail('Missing required --input.');
  }

  const inputPath = path.resolve(args.input);
  const schema = readJson(inputPath);
  const errors = [];
  const warnings = [];
  const noteIds = new Set(schema.notes.map((note) => note.id));
  const sentenceIds = new Set((schema.sentences ?? []).map((sentence) => sentence.id));
  const words = schema.words ?? [];
  const segments = schema.audioTimeline?.segments ?? [];

  if (schema.audioTimeline?.segmentCount !== segments.length) {
    errors.push('audioTimeline.segmentCount does not equal segments.length');
  }

  for (let index = 0; index < segments.length; index++) {
    const segment = segments[index];

    if (!(segment.endSec > segment.startSec)) {
      errors.push(`${segment.id}: endSec must be greater than startSec`);
    }

    if (index > 0 && segments[index - 1].startSec > segment.startSec) {
      errors.push(`${segment.id}: segment startSec is out of order`);
    }

    if (segment.noteId && !noteIds.has(segment.noteId)) {
      errors.push(`${segment.id}: unresolved noteId ${segment.noteId}`);
    }

    if (segment.sentenceId && !sentenceIds.has(segment.sentenceId)) {
      errors.push(`${segment.id}: unresolved sentenceId ${segment.sentenceId}`);
    }

    if (segment.wordRange) {
      const [start, end] = segment.wordRange;
      if (start < 0 || end >= words.length || start > end) {
        errors.push(`${segment.id}: invalid wordRange [${start}, ${end}]`);
      }
    }

    if (segment.wordRange && segment.wordTimings) {
      const expected = segment.wordRange[1] - segment.wordRange[0] + 1;
      if (segment.wordTimings.length !== expected) {
        errors.push(
          `${segment.id}: wordTimings length ${segment.wordTimings.length} does not match wordRange size ${expected}`,
        );
      }

      const subtitle = (segment.subtitle ?? '').trim();
      const reconstructed = segment.wordTimings
        .map((wordTiming) => wordTiming.text ?? '')
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (subtitle !== reconstructed) {
        warnings.push(`${segment.id}: subtitle differs from wordTimings text span`);
      }
    }
  }

  console.log(
    JSON.stringify(
      {
        input: inputPath,
        valid: errors.length === 0,
        errors,
        warnings,
      },
      null,
      2,
    ),
  );

  if (errors.length > 0) {
    process.exit(1);
  }
};

main();
