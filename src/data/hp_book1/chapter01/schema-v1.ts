import schemaV1Episode01 from './HPS01Chapter1_01.schema-v1.json';
import schemaV1Episode02 from './HPS01Chapter1_02.schema-v1.json';
import schemaV1Episode03 from './HPS01Chapter1_03.schema-v1.json';
import schemaV1Episode04 from './HPS01Chapter1_04.schema-v1.json';
import schemaV1Episode05 from './HPS01Chapter1_05.schema-v1.json';
import schemaV1Episode07 from './HPS01Chapter1_07.schema-v1.json';
import {normalizeSchemaV1, type RawSchemaDataV1} from '../../schema-v1';

export const hps01Chapter1Episode01 = normalizeSchemaV1(
  schemaV1Episode01 as RawSchemaDataV1,
);

export const hps01Chapter1SchemaV1 = hps01Chapter1Episode01;

export const hps01Chapter1Episode02 = normalizeSchemaV1(
  schemaV1Episode02 as RawSchemaDataV1,
);

export const hps01Chapter1Episode02SchemaV1 = hps01Chapter1Episode02;

export const hps01Chapter1Episode03 = normalizeSchemaV1(
  schemaV1Episode03 as RawSchemaDataV1,
);

export const hps01Chapter1Episode03SchemaV1 = hps01Chapter1Episode03;

export const hps01Chapter1Episode04 = normalizeSchemaV1(
  schemaV1Episode04 as RawSchemaDataV1,
);

export const hps01Chapter1Episode04SchemaV1 = hps01Chapter1Episode04;

export const hps01Chapter1Episode05 = normalizeSchemaV1(
  schemaV1Episode05 as RawSchemaDataV1,
);

export const hps01Chapter1Episode05SchemaV1 = hps01Chapter1Episode05;

export const hps01Chapter1Episode07 = normalizeSchemaV1(
  schemaV1Episode07 as RawSchemaDataV1,
);

export const hps01Chapter1Episode07SchemaV1 = hps01Chapter1Episode07;

export default schemaV1Episode01;
