const path = require('path');
const {rebuildSchemaFromSrt} = require('./schema-rebuild/rebuild-schema-from-srt');
const config = require('./schema-rebuild/episode-configs/hps01-ch01-03');

const result = rebuildSchemaFromSrt(config);

console.log(
  `Rebuilt ${path.relative(path.resolve(__dirname, '..'), result.schemaPath)} with ${result.segmentCount} segments.`,
);
