# 哈利波特英语精读视频 - 架构规范 v4.1

## 项目概述
这是一个使用 Remotion 制作的竖屏英语精读视频模板。
当前正式架构采用 schema 驱动的三层设计：代码只维护一套渲染与引擎逻辑，内容统一通过 `schema-v1.1` 数据驱动，并兼容既有 `schema-v1.json` 文件名。

## 核心架构原则

### 三层架构

| 层级 | 目录 | 职责 | 变化频率 |
|------|------|------|----------|
| **UI 模板层** | `src/components/`, `src/templates/` | 渲染组件、模板编排、视觉表现 | 基本不变 |
| **流程引擎层** | `src/engine/` | schema 状态机、阶段识别、高亮、滚动 | 很少改动 |
| **内容数据层** | `src/data/` | 原文、字幕、注释、语法块、时间轴 | 每次新增内容时修改 |

### 当前正式主线

```text
schema-v1.1 -> SchemaData -> schemaStateMachine.ts -> schemaHighlightEngine.ts -> useSchemaReadingState.ts -> SchemaCloseReadingVideo.tsx
```

约束如下：

1. `schema-v1.1` 是正式内容标准。
2. `SchemaCloseReadingVideo.tsx` 是正式视频模板。
3. `schemaStateMachine.ts` 负责根据当前时间命中 `audioTimeline.segments` 中的当前片段，并输出统一阶段状态。
4. `useSchemaReadingState.ts` 在状态机结果基础上继续计算高亮、注释卡内容与滚动偏移。
5. `ParagraphData / useReadingState / stateMachine.ts` 仅视为历史示例或兼容参考，不再作为正式主线。
6. `READING_CUE` 用于承载“先看下原文”“接下来看第二句”这类中文引导口播，不参与英文逐词高亮。
7. `PARAGRAPH_READ / SENTENCE_READ` 可选携带 `wordTimings`，用于词级高亮对齐；其他阶段不要求词级时间戳。

## 文件结构

```text
src/
├── components/                         # UI 组件
│   ├── TextStage.tsx
│   ├── NoteCard.tsx
│   ├── SubtitleBar.tsx
│   ├── HeaderSection.tsx
│   ├── IntroStage.tsx
│   ├── constants.ts
│   └── index.ts
├── engine/                             # 引擎层
│   ├── types.ts
│   ├── schemaTypes.ts
│   ├── schemaStateMachine.ts           # schema 状态机：识别当前 segment 与阶段状态
│   ├── useSchemaReadingState.ts        # schema 主 Hook：整合状态结果
│   ├── highlightEngine.ts
│   ├── scrollEngine.ts
│   ├── stateMachine.ts                 # 历史示例状态机（legacy reference）
│   ├── useReadingState.ts              # 历史示例 Hook（legacy reference）
│   └── index.ts
├── data/                               # 内容数据层
│   ├── schema-v1.ts                    # schema v1/v1.1 适配与归一化
│   └── hp_book1/
│       └── chapter01/
│           ├── HPS01Chapter1_01.schema-v1.json
│           ├── HPS01Chapter1_01.tts.timeline.json
│           ├── schema-v1.ts
│           └── index.ts
├── templates/                          # 视频模板
│   ├── SchemaCloseReadingVideo.tsx
│   └── index.ts
├── Root.tsx
└── index.ts
```

## schema 状态机设计

### Segment 类型

```typescript
type SchemaSegmentType =
  | 'INTRO'
  | 'READING_CUE'
  | 'PARAGRAPH_READ'
  | 'SENTENCE_READ'
  | 'PHRASE_EXPLAIN'
  | 'GRAMMAR_EXPLAIN'
  | 'MEANING_EXPLAIN'
  | 'SUMMARY'
  | 'ENDING';
```

### 驱动规则

1. 引擎层根据 `frame / fps` 计算 `currentTimeSec`。
2. 在 `audioTimeline.segments` 中查找满足 `startSec <= currentTimeSec < endSec` 的当前片段。
3. 当前片段的 `type` 直接定义当前阶段。
4. 阶段进度由 `(currentTimeSec - startSec) / (endSec - startSec)` 计算。
5. `INTRO / ENDING` 仅作为正文内部阶段语义，不再要求独立全屏场景。

### 高亮模式

```typescript
type HighlightMode =
  | 'progressive'
  | 'focus'
  | 'grammar'
  | 'none';
```

### 状态职责边界

- `schemaStateMachine.ts`: 当前片段识别、阶段类型、阶段进度、头部信息、阅读区透明度
- `schemaHighlightEngine.ts`: 当前高亮计算，优先消费词级时间戳
- `useSchemaReadingState.ts`: 当前高亮、当前 note、滚动偏移、模板消费态
- `SchemaCloseReadingVideo.tsx`: 根据状态渲染统一正文主画布

## 常量系统

### 常量来源

```typescript
import { LAYOUT, COLORS, FONTS, TEXT_STYLES, ANIMATION, STAGE_LABELS } from '../shared/constants';
```

### 颜色系统

| 变量名 | 色值 | 用途 |
|--------|------|------|
| `textUnread` | `#8D877D` | 未读文字 |
| `textRead` | `#4A453E` | 已读/焦点文字 |
| `highlightBg` | `rgba(225, 235, 178, 0.65)` | 焦点词背景 |

## 类型系统

### 导入类型

```typescript
import type {
  SchemaData,
  HighlightState,
  NoteContent,
} from '../engine';
```

### 使用正式模板

```typescript
import { SchemaCloseReadingVideo } from '../templates';
import { hps01Chapter1Episode01 } from '../data/hp_book1/chapter01';

const MyVideo: React.FC = () => {
  return <SchemaCloseReadingVideo data={hps01Chapter1Episode01} />;
};
```

## 数据文件规范

### 正式数据文件路径

```text
src/data/hp_book1/chapter01/HPS01Chapter1_01.schema-v1.json
```

### 必须字段

- `id`: 唯一标识
- `meta`: 元信息
- `words`: 分词数组
- `notes`: 注释卡内容
- `audioTimeline.audioSrc`: 音频文件
- `audioTimeline.durationSec`: 音频总时长
- `audioTimeline.segments`: 统一讲解片段时间轴
- `audioTimeline.hasWordTimestamps`: 是否携带词级时间戳

### segment 最小要求

- `type`
- `startSec`
- `endSec`
- `subtitle`

根据片段类型可选追加：

- `sentenceId`
- `wordRange`
- `noteId`
- `focusIndices`
- `grammarBlocks`
- `sourceSegmentIndex`
- `sourceText`
- `highlightMode`
- `progressUnit`
- `timingMode`
- `wordTimings`（仅 `PARAGRAPH_READ / SENTENCE_READ` 推荐）

## 开发规范

### 添加新内容时

1. 在 `src/data/` 下新增新的 `schema-v1.json` 文件，内容协议按 `schema-v1.1` 维护。
2. 在对应章节目录的 `schema-v1.ts` 与 `index.ts` 中导出。
3. 不应为新内容再创建一套独立模板或独立状态机。

### 修改组件时

1. 不要破坏现有 Props 接口。
2. 新增功能优先通过可选 Props 扩展。
3. 保持组件职责单一。

### 添加新阶段时

1. 先更新 `engine/schemaTypes.ts` 中的 `SchemaSegmentType`。
2. 再更新 `engine/schemaStateMachine.ts` 的阶段识别与标签映射。
3. 再更新 `engine/schemaHighlightEngine.ts` 与 `engine/useSchemaReadingState.ts` 的高亮与 note 消费逻辑。
4. 如有需要，再补充组件层渲染分支。

## 常用命令

- `npm run dev` - 启动 Remotion Studio
- `npx remotion render src/index.ts SchemaCloseReadingVideo out/HPS01Chapter1_01.mp4 --codec=h264` - 渲染视频
- `npx tsc --noEmit` - TypeScript 类型检查
