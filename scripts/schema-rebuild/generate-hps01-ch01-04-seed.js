const path = require('path');

const config = require('./episode-configs/hps01-ch01-04');
const seedData = require('./episode-data/hps01-ch01-04-seed-data');

const repoRoot = path.resolve(__dirname, '..', '..');
const srtPath = path.join(repoRoot, config.paths.srt);
const outputPath = path.join(repoRoot, config.paths.schema);

const generateSeed = () => {
  throw new Error(
    [
      'Seed generator skeleton only.',
      `Config: ${config.episodeId}`,
      `SRT: ${srtPath}`,
      `Output: ${outputPath}`,
      `Seed data: ${seedData.episodeId}`,
      'Next step: implement SRT parsing and seed assembly in small patches.',
    ].join(' '),
  );
};

if (require.main === module) {
  generateSeed();
}

module.exports = {
  repoRoot,
  srtPath,
  outputPath,
  generateSeed,
};
