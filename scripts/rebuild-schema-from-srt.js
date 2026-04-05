const path = require('path');
const {rebuildSchemaFromSrt} = require('./schema-rebuild/rebuild-schema-from-srt');

const configArg = process.argv[2];

if (!configArg) {
  throw new Error(
    'Usage: node scripts/rebuild-schema-from-srt.js <config-module-path-relative-to-repo-root>',
  );
}

const configPath = path.resolve(process.cwd(), configArg);
const config = require(configPath);
const result = rebuildSchemaFromSrt(config);

console.log(
  `Rebuilt ${path.relative(process.cwd(), result.schemaPath)} with ${result.segmentCount} segments.`,
);
