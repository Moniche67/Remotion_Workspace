# Schema v1.1 数据结构说明文档 (Data Structure Specification)

本文档定义了 Remotion 视频渲染引擎所依赖的 `schema-v1.1` 核心数据契约（Data Contract）。在生成或编写新的单集 Schema 文件时，必须严格遵循本文档定义的层级与字段规约。

## 1. 全局架构 (Root Structure)

一个完整的 schema json 必须包含以下根节点：

- `version`:  Schema 版本号（当前为 `"1.1"`）。
- `id`: 该集视频的全局唯一标识（如 `"hps01_ch01_07"`）。
- `meta`: 元数据对象，包含系列名称、来源文件信息及生成备注等。
- `text`: 当前视频讲解的无格式纯文本段落（原文）。
- `sentences`: （可选）句子切分数组，仅用于人类阅读参考，引擎通过 `segments.sentenceId` + `wordRange` 动态计算。
- `words`: 词级数据数组，每一个元素包含词的 `text`、`phonetic`（音标）等。索引（0-based）在各个片段的高亮中被广泛引用。
- `notes`: 讲解卡片数组（详见下文规约）。
- `audioTimeline`: 音频时间轴及**分段驱动集合（segments）**，是引擎运转的核心动力源。

---

## 2. Notes 讲解卡片规约

`notes` 数组定义了视频中出现的所有知识点卡片。结构与实际生成时必须保持字段一致：

```jsonc
{
  "id": "n001",                  // 唯一ID，供 segment 引用
  "type": "PHRASE",             // 卡片类型: PHRASE | GRAMMAR | TRANSLATION | SUMMARY
  "title": "It was...that...",  // 卡片大标题
  "description": "强调句型...",   // 卡片正文解析
  "focusIndices": [0, 1, 8],    // （可选）关联的单词在 words 数组中的索引，用于点亮特定单词
  "blocks": [...],              // （仅 GRAMMAR 可选）用于在卡片内渲染语法树/结构块
  "tip": { "prefix": "Tips", "content": "..." } // （可选）附加提示框
}
```

---

## 3. Segments 引擎驱动段落规约

`audioTimeline.segments` 定义了随时间推演的各个渲染阶段（状态机）。在具体实装时，必须根据不同 `type` 携带严格匹配的必填字段。

### 3.1 共有基础字段
任何一个 segment 都必须包含：
- `id`, `type`: 唯一标识与段落类型。
- `startSec`, `endSec`: 决定渲染引擎在当前帧处于哪个段落（不能有重叠）。
- `subtitle`, `sourceText` (及可选的 `sourceSegmentIndex`): 底部字幕和对应原始文案。

### 3.2 highlightMode 高亮模式

`highlightMode` 字段定义了当前 segment 的高亮渲染方式，可选值如下：

| 枚举值 | 含义 | 典型使用场景 |
| --- | --- | --- |
| `progressive` | 逐词推进高亮，随时间依次点亮单词 | `PARAGRAPH_READ`, `SENTENCE_READ` |
| `focus` | 焦点高亮，指定单词组合获得背景色 | `PHRASE_EXPLAIN`, `MEANING_EXPLAIN` |
| `grammar` | 语法高亮，不同成分使用不同背景色 | `GRAMMAR_EXPLAIN` |
| `none` | 无高亮 | `INTRO`, `READING_CUE`, `SUMMARY` |

### 3.3 各段落类型 (Segment Types) 特有规则

| Segment Type | 必须附带的关键字段 | 字段说明及作用 |
| --- | --- | --- |
| **`INTRO`** / **`READING_CUE`** | 无特殊新增字段 | 处理开场白和引导语，不触发原文的高亮交互。 |
| **`PARAGRAPH_READ`** <br> **`SENTENCE_READ`** | `sentenceId`<br>`wordRange`<br>`highlightMode`<br>`progressUnit` | 用于触发"按词/按句"高亮阅读态。`wordRange`如 `[0, 22]` 界定了高亮范围，依赖 `sentenceId` 计算页面滚动偏移量。 |
| **`PHRASE_EXPLAIN`** | `noteId`<br>`sentenceId`<br>`highlightMode`<br>`focusIndices` | 触发短语解释态布局。必须提供 `noteId` 唤出上方指定的 Note 卡片，`focusIndices` 用于准确点亮（Focus）目标单词组合。 |
| **`MEANING_EXPLAIN`** | `noteId`<br>`sentenceId`<br>`highlightMode` | 触发整句翻译/理解态。必须提供 `noteId` 和 `sentenceId`，**不需要 `focusIndices`**——系统会根据 `sentenceId` 自动计算整句高亮范围。 |
| **`GRAMMAR_EXPLAIN`** | `noteId`<br>`sentenceId`<br>`highlightMode`<br>`grammarBlocks` | 语法解析局。**不使用 `focusIndices`**。而是利用 `grammarBlocks` (如 `{ label: "noun", color: "rgba(...)", indices: [18,19] }`) 驱动特定的语法高亮和颜色块划分。 |
| **`SUMMARY`** | `noteId` | 段落总结讲解。属于大段落层面的总结，没有聚焦于某个特定句子，必须提供对应的 `noteId` 获取总结长文。 |

---

## 4. audioTimeline 字段说明

`audioTimeline` 对象包含以下字段：

| 字段 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `audioSrc` | string | ✅ | 音频文件路径（相对于 `public/` 目录） |
| `durationSec` | number | ✅ | 音频总时长（秒），用于计算视频帧数 |
| `segments` | array | ✅ | 分段驱动集合，是引擎运转的核心 |

> **注意**：其他元数据字段（如 `segmentCount`, `hasWordTimestamps`, `source`, `sourceTimelineFile`, `sourceAudioFile`, `correction`）在程序运行时不被使用，仅作为数据溯源记录，可选填写。

---

## 5. 总结原则

1. **不可缺漏**：一旦决定某时间段展示某个概念（如语法、词组），对应的 Segment 必须提供 `noteId`，对应的 Note 必须在 `notes` 中存在。
2. **索引准确**：所有涉及高亮的字段（`focusIndices`, `wordRange`, `grammarBlocks.indices`）均代表在 `words` 数组中的全局索引（0 开始），切勿越界。
3. **职责分离**：由于不同 type (`GRAMMAR_EXPLAIN` vs `PHRASE_EXPLAIN`) 在引擎底层调用的高亮计算逻辑完全不同，因此绝不能把 `focusIndices` 误填给 `GRAMMAR_EXPLAIN` 型。
4. **sentenceId 的作用**：`sentenceId` 是一个字符串标识符，用于关联同一句话的多个 segment。引擎通过查找所有具有相同 `sentenceId` 的 segment 来动态计算句子范围，不依赖 `sentences` 数组。
