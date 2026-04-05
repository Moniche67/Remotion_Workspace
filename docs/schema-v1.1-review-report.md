# Schema v1.1 规范文档与代码一致性审查报告

**审查日期**: 2026-04-04  
**审查范围**:
- `docs/schema-v1.1-specification.md` (规范文档)
- `docs/schema-template.jsonc` (模板文件)
- `src/engine/schemaTypes.ts` (类型定义)
- `src/engine/schemaStateMachine.ts` (状态机)
- `src/engine/schemaHighlightEngine.ts` (高亮引擎)
- `src/engine/useSchemaReadingState.ts` (主 Hook)
- `src/shared/constants.ts` (常量定义)
- `src/engine/types.ts` (通用类型)

---

## 📋 审查结果摘要

| 编号 | 问题类型 | 严重程度 | 状态 |
|------|----------|----------|------|
| 1 | Note 类型定义不一致 | 🟡 中 | ✅ 已修复 |
| 2 | Segment Type 缺少 ENDING | 🔴 高 | ✅ 已修复 |
| 3 | Schema 根节点字段不一致 | 🔴 高 | ✅ 已修复 |
| 4 | MEANING_EXPLAIN 必填字段错误 | 🟡 中 | ✅ 已修复 |
| 5 | highlightMode 枚举值未定义 | 🟡 中 | ✅ 已修复 |
| 6 | grammarBlocks 缺少 color 字段 | 🔴 高 | ✅ 已修复 |
| 7 | audioTimeline 字段未完整说明 | 🟢 低 | ✅ 已修复 |
| 8 | GRAMMAR_EXPLAIN highlightMode 不一致 | 🟡 中 | ✅ 已修复 |
| 9 | EpisodeEnding 未使用 | 🟢 低 | ✅ 已删除 |
| 10 | template.jsonc 缺少 ending 示例 | 🟢 低 | ✅ 不适用（功能已删除） |

---

## 🔍 详细问题分析

### 1️⃣ ~~Note 类型定义不一致~~ ✅ 已修复

| 位置 | 定义的 Note Types |
|------|------------------|
| **schema-v1.1-specification.md** | `PHRASE`, `GRAMMAR`, `TRANSLATION`, `SUMMARY` ✅ |
| **schema-template.jsonc** | `PHRASE`, `GRAMMAR`, `TRANSLATION`, `SUMMARY` ✅ |
| **代码 (useSchemaReadingState.ts)** | `mapNoteTypeToLabel()` 处理 `GRAMMAR` 和 `TRANSLATION`，其他直接返回原值 ✅ |

**修复内容**:
- 以代码为准，将 `MEANING` 改为 `TRANSLATION`
- 删除 `EXPRESSION` 类型

**相关代码** (`useSchemaReadingState.ts`):
```typescript
const mapNoteTypeToLabel = (type: string): string => {
  switch (type) {
    case 'GRAMMAR':
      return 'GRAMMAR';
    case 'TRANSLATION':
      return 'TRANSLATION';
    default:
      return type;
  }
};
```

**状态**: ✅ 已同步修复

---

### 2️⃣ ~~Segment Type 缺少 ENDING~~ ✅ 已修复

| 位置 | 定义的 Segment Types |
|------|---------------------|
| **schema-v1.1-specification.md** | `INTRO`, `READING_CUE`, `PARAGRAPH_READ`, `SENTENCE_READ`, `PHRASE_EXPLAIN`, `GRAMMAR_EXPLAIN`, `MEANING_EXPLAIN`, `SUMMARY` (**共 8 种**) ✅ |
| **schema-template.jsonc** | 同上 8 种 ✅ |
| **代码 schemaTypes.ts** | 同上 8 种 ✅ |
| **代码 constants.ts STAGE_LABELS** | 同上 8 种 ✅ |

**修复内容**:
- 移除代码中的 `ENDING` segment 类型，以文档为准
- 移除 `schemaTypes.ts` 中的 `'ENDING'`
- 移除 `constants.ts` 中的 `ENDING: 'Closing'`
- 移除 `schemaStateMachine.ts` 中的 `isEnding` 字段
- 移除 `schemaHighlightEngine.ts` 中 `PASSIVE_PROGRESS_TYPES` 的 `'ENDING'`
- 移除 `schema-v1.ts` 中的 `'ENDING'` 类型

**状态**: ✅ 已同步修复

---

### 3️⃣ ~~Schema 根节点字段不一致~~ ✅ 已修复

| 位置 | 根节点字段 |
|------|-----------|
| **schema-v1.1-specification.md** | `version`, `id`, `meta`, `text`, `sentences`(可选), `words`, `notes`, `audioTimeline` ✅ |
| **schema-template.jsonc** | 同上 ✅ |
| **代码 SchemaData 类型** | `version?`, `id`, `meta`, `text`, `sentences?`, `words`, `notes`, `audioTimeline` ✅ |
| **代码 RawSchemaDataV1 类型** | 同上 ✅ |

**修复内容**:
- 在 `SchemaData` 接口中添加 `version?: string` 字段
- 在 `SchemaData` 接口中添加 `sentences?: SchemaSentence[]` 字段
- 新增 `SchemaSentence` 接口定义
- 更新 `normalizeSchemaV1()` 函数，透传 `version` 和 `sentences`

**状态**: ✅ 已同步修复

---

### 4️⃣ ~~MEANING_EXPLAIN 必填字段错误~~ ✅ 已修复

| 位置 | MEANING_EXPLAIN 必填字段 |
|------|-------------------------|
| **schema-v1.1-specification.md** | `noteId`, `sentenceId`, `highlightMode` ✅ |
| **schema-template.jsonc 示例** | `noteId`, `sentenceId`, `highlightMode` ✅ |
| **代码 schemaHighlightEngine.ts** | 根据 `sentenceId` 自动计算整句高亮范围 ✅ |

**修复内容**:
- 将 `PHRASE_EXPLAIN` 和 `MEANING_EXPLAIN` 拆分为独立行
- 明确 `MEANING_EXPLAIN` **不需要 `focusIndices`**
- 说明系统会根据 `sentenceId` 自动计算整句高亮范围
- 同时修正了 `grammarBlocks` 示例添加 `color` 字段

**相关代码** (`schemaHighlightEngine.ts`):
```typescript
case "MEANING_EXPLAIN": {
  const sentenceRange = getSentenceWordRange(segment.sentenceId, segments);
  if (sentenceRange) {
    const [startIndex, endIndex] = sentenceRange;
    return {
      mode: "progressive",
      readIndex: endIndex + 1,
      focusIndices: Array.from(
        { length: endIndex - startIndex + 1 },
        (_, idx) => startIndex + idx,
      ),
    };
  }
  return { mode: "none" };
}
```

**状态**: ✅ 已同步修复

---

### 5️⃣ ~~highlightMode 枚举值未定义~~ ✅ 已修复

| 位置 | highlightMode 可选值 |
|------|---------------------|
| **schema-v1.1-specification.md** | `progressive`, `focus`, `grammar`, `none` ✅ |
| **copilot-instructions.md** | `progressive`, `focus`, `grammar`, `none` ✅ |
| **代码 schemaTypes.ts** | `progressive`, `focus`, `grammar`, `none` ✅ |

**修复内容**:
- 在规范文档中新增 `3.2 highlightMode 高亮模式` 章节
- 添加枚举值表格，说明各值的含义和典型使用场景

**枚举值定义**:

| 枚举值 | 含义 | 典型使用场景 |
| --- | --- | --- |
| `progressive` | 逐词推进高亮 | `PARAGRAPH_READ`, `SENTENCE_READ` |
| `focus` | 焦点高亮 | `PHRASE_EXPLAIN`, `MEANING_EXPLAIN` |
| `grammar` | 语法高亮 | `GRAMMAR_EXPLAIN` |
| `none` | 无高亮 | `INTRO`, `READING_CUE`, `SUMMARY` |

**状态**: ✅ 已同步修复

---

### 6️⃣ ~~grammarBlocks 结构不一致~~ ✅ 已修复

| 位置 | grammarBlocks 结构 |
|------|-------------------|
| **schema-v1.1-specification.md** | `{ label: "noun", color: "rgba(...)", indices: [18,19] }` ✅ |
| **schema-template.jsonc** | `{ label: "noun", color: "rgba(...)", indices: [...] }` ✅ |
| **代码 types.ts GrammarBlock** | `{ indices: number[], color: string, label: string }` ✅ |

**修复内容**:
- 在规范文档的 `GRAMMAR_EXPLAIN` 说明中添加了 `color` 字段示例

**状态**: ✅ 已同步修复

---
export interface GrammarBlock {
  indices: number[];
  color: string;  // 必填字段
  label: string;
}
```

**规范文档示例** (错误):
```jsonc
{ label: "noun", indices: [18,19] }  // 缺少 color
```

**建议**: 修正规范文档中的 `grammarBlocks` 示例，添加 `color` 字段。

---

### 7️⃣ ~~audioTimeline 字段未完整说明~~ ✅ 已修复

| 位置 | audioTimeline 字段 |
|------|-------------------|
| **schema-v1.1-specification.md** | `audioSrc`, `durationSec`, `segments` (仅 3 个必填字段) ✅ |
| **schema-template.jsonc** | `audioSrc`, `durationSec`, `segments` ✅ |
| **代码 SchemaData** | `audioSrc`, `durationSec`, `segments` ✅ |

**修复内容**:
- 删除代码中未使用的可选字段：`segmentCount`, `hasWordTimestamps`, `source`, `sourceTimelineFile`, `sourceAudioFile`, `correction`
- 删除 `SchemaTimelineCorrection` 接口定义
- 更新 `normalizeSchemaV1()` 函数，不再透传这些字段
- 更新规范文档和模板文件

**程序运行必须的字段仅 3 个**：
- `audioSrc` - 音频文件路径
- `durationSec` - 音频总时长
- `segments` - 时间轴片段数组

**状态**: ✅ 已同步修复

## 🆕 新发现问题（2026-04-04 二次审查）

### 8️⃣ ~~GRAMMAR_EXPLAIN highlightMode 不一致~~ ✅ 已修复

| 位置 | highlightMode 值 |
|------|-----------------|
| **schema-v1.1-specification.md** | `grammar` ✅ |
| **schema-template.jsonc** | `grammar` ✅ |
| **代码 schemaHighlightEngine.ts** | `mode: "grammar"` ✅ |

**修复内容**:
- 将模板文件中 `GRAMMAR_EXPLAIN` 示例的 `highlightMode` 从 `"focus"` 改为 `"grammar"`

**代码确认** (`schemaHighlightEngine.ts`):
```typescript
case "GRAMMAR_EXPLAIN":
  return {
    mode: "grammar",
    readIndex: getLastReadIndexBeforeTime(currentTimeSec, segments),
    grammarBlocks: segment.grammarBlocks ?? [],
  };
```

**状态**: ✅ 已同步修复

---

### 9️⃣ ~~EpisodeEnding 未使用~~ ✅ 已删除

| 位置 | 处理 |
|------|------|
| **schema-v1.1-specification.md** | 已删除 `ending` 字段说明 |
| **schema-template.jsonc** | 无需添加 `ending` 示例 |
| **代码 types.ts** | 已删除 `EpisodeEnding` 接口 |
| **代码 schemaTypes.ts** | 已删除 `ending` 字段 |
| **代码 schema-v1.ts** | 已删除 `ending` 相关代码 |
| **组件 EndingStage.tsx** | 已删除文件 |
| **copilot-instructions.md** | 已删除 `EndingStage.tsx` 引用 |

**删除原因**:
- 经分析，`EpisodeEnding` 接口中的 `closingSummary`, `closingTeaser`, `closingCta` 字段**完全未被使用**
- 仅 `endCardTitle` 和 `endCardSubtitle` 在 `EndingStage.tsx` 中使用
- 用户确认：该功能不再需要，整体删除

**状态**: ✅ 功能已完整删除

---

### 🔟 ~~template.jsonc 缺少 ending 示例~~ ✅ 不适用

| 位置 | 状态 |
|------|------|
| **schema-v1.1-specification.md** | 已删除 `ending` 字段说明 ✅ |
| **schema-template.jsonc** | 无需添加 `ending` 示例 ✅ |

**原因**: `EpisodeEnding` 功能已整体删除，此问题不再适用。

**状态**: ✅ 不适用（功能已删除）
