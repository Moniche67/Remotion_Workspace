# 英文原著精读视频设计规范

**文档版本：v5.1**

## 1. 目标

本项目用于批量生产英文原著精读系列视频。

正式成片方案分为两层：

1. Remotion 工程只负责渲染“正文精读部分”
2. 固定片头与固定片尾作为外部视频资产，在成片阶段拼接

正式装配方案为：

`intro.mp4 + body.mp4 + outro.mp4`

其中：

- `intro.mp4`：固定片头，外部现成视频资产
- `body.mp4`：正文精读视频，由 Remotion 渲染
- `outro.mp4`：固定片尾，外部现成视频资产

## 2. 总体原则

### 2.1 正文与头尾解耦

- Remotion 主模板不再负责固定片头、固定片尾的视频渲染
- 正文模板只负责英文原文、高亮、注释卡、字幕、讲解阶段与配音时间轴
- 固定头尾的替换、复用、升级在成片拼接流程中完成

### 2.2 数据驱动

- 正式内容标准统一为 `schema-v1.1`
- 保留 `*.schema-v1.json` 文件名，但其内容协议按 `schema-v1.1` 维护
- 新增系列视频时，优先新增或修改 `src/data/**/*.schema-v1.json`
- 模板与引擎代码只维护一套，不为每一集单独改流程逻辑

### 2.3 三层架构

- UI 模板层：负责渲染与视觉表达
- 流程引擎层：负责阶段识别、高亮、滚动与状态### 13.7 设计目标

该策略的目标是让正文阅读体验更接近"翻页阅读"而不是"提词器滚动"：

- 保证正文在能完整显示时尽量稳定；
- 只有在确实需要查看更多正文时才滚动；
- 滚动后保持上下屏之间的阅读连续性；
- 让视觉切换与朗读节奏保持一致。

### 13.8 讲解阶段滚动目标索引规则

#### 问题背景

在 `PHRASE_EXPLAIN` / `GRAMMAR_EXPLAIN` / `MEANING_EXPLAIN` 等讲解阶段，滚动引擎需要确定"滚动到哪里"以确保焦点词出现在可视区域内。

#### 原有逻辑的问题

原有逻辑使用 `getSentenceStartIndex(sentenceId)` 返回当前句子的起始词索引作为滚动目标。当 `focusIndices` 对应的词距离句子起始位置较远时（例如句子起始索引 44，焦点词索引 54-62），滚动偏移量可能不足以将焦点词带入可视区域。

#### 正式规则

讲解阶段的滚动目标索引 (`preferredScrollIndex`) 计算规则如下：

1. **优先使用 `focusIndices[0]`**：如果当前 segment 携带 `focusIndices`，则使用第一个焦点词索引作为滚动目标
2. **回退到句子起始位置**：如果没有 `focusIndices`，则回退到 `getSentenceStartIndex(sentenceId)`
3. **最终回退**：如果以上都不存在，则不指定滚动目标，由引擎根据 `readIndex` 自行计算

#### 实现位置

此规则在 `useSchemaReadingState.ts` 中实现：

```typescript
const preferredScrollIndex =
  displaySegment &&
  displaySegment.type !== 'PARAGRAPH_READ' &&
  displaySegment.type !== 'SENTENCE_READ'
    ? (displaySegment.focusIndices?.[0] ?? getSentenceStartIndex(displaySegment.sentenceId, data))
    : undefined;
```

#### 设计目标

- 确保讲解阶段的焦点词始终出现在可视区域内
- 当同一句子中有多个讲解段落（如 seg_020 讲解 "tabby cat"，seg_021 讲解 "Privet Drive"）时，滚动位置应随焦点词位置变化
- 避免出现"Note Card 显示某个短语讲解，但正文区看不到该短语"的问题据层：负责内容协议、时间轴、注释、字幕与版本适配

## 3. 正式主链路

当前项目正式运行链路为：

`schema-v1.1 -> SchemaData -> schemaStateMachine.ts -> schemaHighlightEngine.ts -> scrollEngine.ts -> useSchemaReadingState.ts -> SchemaCloseReadingVideo.tsx`

### 3.1 数据层

目录：

- `src/data/`

职责：

- 保存正式内容文件，例如 [HPS01Chapter1_01.schema-v1.json](/e:/ZhenChe/Remotion_Workspace/src/data/hp_book1/chapter01/HPS01Chapter1_01.schema-v1.json)
- 通过 `schema-v1.ts` 将原始 JSON 归一化为稳定的 `SchemaData`

约束：

- `.json` 是事实来源
- `.ts` 只做版本适配与导出，不创建第二套内容模型

### 3.2 引擎层

目录：

- `src/engine/`

职责拆分：

- [schemaStateMachine.ts](/e:/ZhenChe/Remotion_Workspace/src/engine/schemaStateMachine.ts)：识别当前 segment、阶段类型、阶段进度、头部信息、正文主界面状态
- [schemaHighlightEngine.ts](/e:/ZhenChe/Remotion_Workspace/src/engine/schemaHighlightEngine.ts)：计算当前高亮状态
- [scrollEngine.ts](/e:/ZhenChe/Remotion_Workspace/src/engine/scrollEngine.ts)：根据高亮结果计算滚动偏移
- [useSchemaReadingState.ts](/e:/ZhenChe/Remotion_Workspace/src/engine/useSchemaReadingState.ts)：把状态机、高亮、滚动、note 装配成模板可消费状态

约束：

- 引擎层不直接依赖 `components/*`
- 阶段识别、高亮计算、滚动计算必须分层

### 3.3 模板层

目录：

- `src/templates/`
- `src/components/`

正式模板：

- [SchemaCloseReadingVideo.tsx](/e:/ZhenChe/Remotion_Workspace/src/templates/SchemaCloseReadingVideo.tsx)

职责：

- 消费引擎层输出
- 渲染头部、正文、注释卡、字幕
- 不再单独渲染固定片头/片尾视频

## 4. 头尾方案

### 4.1 正式方案

系列视频的固定片头与固定片尾不在 Remotion 主模板内渲染，而是外部拼接：

1. 渲染正文 `body.mp4`
2. 后处理拼接 `intro.mp4 + body.mp4 + outro.mp4`

### 4.2 不再作为正式要求的方案

以下方案不再作为正式架构要求：

- `Intro Sequence -> Reading Core Sequence -> Ending Sequence`

原因：

- 固定片头片尾已经是现成视频资产
- 在模板内部继续维护头尾 Sequence 会让正文模板承担不必要的资产管理职责
- 对系列化生产不利

### 4.3 INTRO / ENDING 的语义

`INTRO` 和 `ENDING` 仍可保留在 schema 中，但只表示正文内部阶段语义，不再表示独立全屏头尾视频场景。

## 5. Segment 驱动规则

时间轴编排以 `audioTimeline.segments` 为唯一事实来源。

每个 `segment` 至少应包含：

- `type`
- `startSec`
- `endSec`
- `subtitle`

可选字段包括：

- `sourceSegmentIndex`
- `sourceText`
- `sentenceId`
- `wordRange`
- `noteId`
- `focusIndices`
- `grammarBlocks`
- `highlightMode`
- `progressUnit`
- `timingMode`
- `wordTimings`

### 5.1 当前阶段识别

引擎层根据：

- `frame`
- `fps`

计算得到：

- `currentTimeSec`

然后在 `audioTimeline.segments` 中查找当前片段。

### 5.2 正式支持的 Segment 类型

- `INTRO`
- `READING_CUE`
- `PARAGRAPH_READ`
- `SENTENCE_READ`
- `PHRASE_EXPLAIN`
- `GRAMMAR_EXPLAIN`
- `MEANING_EXPLAIN`
- `SUMMARY`
- `ENDING`

### 5.3 READING_CUE

`READING_CUE` 用于承载中文引导口播，例如：

- “先看下原文，接下来我们再逐句讲解：”
- “接下来看第二句：”

规则：

- `READING_CUE` 不参与英文逐词高亮
- 中文引导与英文朗读必须拆成两个独立 segment
- 不允许把“中文提示 + 英文正文”混在同一个阅读 segment 中

### 5.4 阶段进度

阶段进度公式：

`(currentTimeSec - startSec) / (endSec - startSec)`

用途包括：

- 逐词朗读推进
- 正文内部动画
- 后续可扩展的阶段过渡

### 5.5 schema-v1.1 时间戳扩展

`schema-v1.1` 在保留原 schema 主体的前提下，正式增加 TTS 对齐字段：

- `audioTimeline.hasWordTimestamps`
- `audioTimeline.source`
- `audioTimeline.sourceTimelineFile`
- `audioTimeline.sourceAudioFile`
- `audioTimeline.correction`
- `segments[].sourceSegmentIndex`
- `segments[].sourceText`
- `segments[].highlightMode`
- `segments[].progressUnit`
- `segments[].timingMode`
- `segments[].wordTimings`

约束如下：

- 词级时间戳只要求出现在 `PARAGRAPH_READ / SENTENCE_READ`
- `wordTimings` 必须与该段 `wordRange` 一一对应
- 其他阶段不要求词级时间戳
- 引擎优先使用 `wordTimings` 做逐词高亮，缺失时回退到均匀时间分配

### 5.6 时间轴连续性要求

正式 schema 时间轴必须满足以下约束：

- 相邻 segment 之间不应保留正向 gap
- 若外部 TTS timeline 中存在 gap，进入 schema 时应在数据层压平
- 压平规则为：将前一个 segment 的 `endSec` 推到下一个 segment 的 `startSec`

说明：

- gap 不应主要依赖运行时兜底修正
- schema 数据本身应尽量保持连续

### 5.7 gap 帧运行时兜底

即使 schema 已压平，运行时仍保留一层兜底：

- 若当前帧未命中任何 segment
- `schemaStateMachine` 应沿用最近一个已开始的 segment

目的：

- 防止字幕、阶段标签、note、高亮在边界处闪烁

## 6. 正文渲染规范

### 6.1 主界面常驻

正文主界面从第 1 帧开始显示，不再等 `INTRO` 结束后才淡入。

这意味着：

- 中文引导段期间也显示正式正文界面
- 不再出现开头透明画布或空白画布

### 6.2 正文区

正文区域以可滚动的整段英文原文为主体：

- 左对齐
- 大字号排版（正文字号基准调整至 50，行高为 1.85）
- 每个单词上方附加专属的音标信息支持（基于 `schema-v1.1` 的 `{text, phonetic}` 数据结构）。为保证音标与单词排版紧凑且自然，单词与音标采用垂直 inline-flex 组合，并在单词层级实行内部微小的行高压缩。
- 允许自然换行
- 超出阅读窗口后由滚动引擎控制视口推进，视窗的高度严格等于单行高度的整数倍，以保证翻页滚动时行与行之间完美对齐，杜绝上一行残影和下一行文字的半截漏出。

### 6.3 高亮模式

高亮状态由 `schemaHighlightEngine.ts` 输出，正式支持四种模式：

- `progressive`
- `focus`
- `grammar`
- `none`

规则如下：

- `PARAGRAPH_READ / SENTENCE_READ`：使用 `progressive`
- `PHRASE_EXPLAIN`：使用 `focus`
- `GRAMMAR_EXPLAIN`：使用 `grammar`
- 其他阶段：不主动触发新的焦点高亮

### 6.4 逐词高亮连续性规则

为避免 segment 边界出现“整段忽黑忽灰”的闪动，正式增加以下规则：

- `PARAGRAPH_READ` 的已读状态按全局累计阅读进度保持
- 不允许在下一个阅读 segment 开始时把前一阅读段已读文字刷回未读灰色
- `READING_CUE / MEANING_EXPLAIN / SUMMARY / INTRO / ENDING` 等非阅读阶段默认继承最近一次阅读进度
- 只有 `SENTENCE_READ` 可以保留句内焦点范围约束

### 6.5 注释卡

注释卡只消费 schema 数据中的 `notes`：

- `label`
- `title`
- `description`
- `tip`
- `blocks`

模板层不推断语法名称，不生成第二套语义来源。

### 6.6 字幕

字幕内容来自当前 `segment.subtitle`。

显示原则：

- 有字幕时显示
- 无字幕时隐藏
- 不再要求全局常驻大底栏

### 6.7 视觉常量基线

以下值以当前正式代码为准：

| 变量 | 正式值 | 说明 |
|------|------|------|
| `COLORS.textRead` | `#2D2926` | 已读/焦点文字 |
| `COLORS.noteTipBg` | `rgba(255, 215, 140, 0.25)` | Note 提示底色 |
| `COLORS.noteTitle` | `#506f59` | 注释标题绿色 |
| `COLORS.noteBg` | `#FFF9F0` | 注释卡主背景 |

说明：

- 不再以旧文档中的 `#4A453E`、`rgba(255, 215, 140, 0.4)`、`#2A4B3A` 作为正式基线
- `NoteCard` 必须使用共享常量 `COLORS.noteBg`

### 6.8 正文区视觉细则

正文区仍保持“书页正文舞台”的视觉方向，约束如下：

- 主阅读框保持固定高度，不因内容长短发生跳动
- 正文使用大字号 Serif 字体（50px），保持左对齐与自然换行，同时音标使用无衬线体及稍小的字号（最小值控制在 20px 左右）辅助显示。
- 采用内联弹性布局（inline-flex column）将单词和音标绑定，单词之间保留合适的间距（右图距 14px），不使用手工拼接断词样式，确保英文排版质感。
- 正文框内部允许滚动，但滚动应由引擎控制，不由组件自身推导。视窗的高度预算必须由行高（lineHeightPx）严格切分决定。

高亮细则如下：

- `PARAGRAPH_READ / SENTENCE_READ` 只做颜色推进，不要求额外下划线
- 当前朗读词允许使用轻量背景高亮，但不应破坏整段阅读连贯性，高亮底色背景的高度贴合缩略后的单词行高（1.2），避免底色块相互粘连。
- `SENTENCE_READ` (单句朗读模式) 中，针对不在当前被朗读句子范围内的外部词汇，不再强行阻断置换为未读的浅灰色，而是应当同 `PHRASE_EXPLAIN` 一样，完全继承全局的明暗阅读进度（例如上一句已经读过的，依然保持深色的已读状态），维持上下文阅读体验的自然接续。
- `PHRASE_EXPLAIN` (短语/焦点模式) 使用纯粹的底色背景高亮指定目标词，其他非高亮区域不应强制褪色为灰色，而是继承当前系统全局的阅读进度明暗状态。
- `GRAMMAR_EXPLAIN` (语法模式) 同样单纯使用统一浅色背景高亮 `grammarBlocks` 包含的各项成分词群，其他词也完全继承系统当前的全局朗读明暗状态，不可将焦点外上下文无脑置灰，以保持大片正文观感的连贯性。

### 6.10 正文排版与防截断机制 (Anti-Clipping)

为了在添加顶部音标后，保证多行文本在固定高度的滚动视窗 (`overflow: hidden`) 中绝对精准地按行对齐，彻底杜绝“最后一行被切半截”、“下沉字母（g/y/p）被削底”以及“滚动翻页时露出上一行残影”等排版错位问题，正式视窗渲染必须严格遵守以下网格化排版计算协议：

1. **绝对数学网格定高**：
   - 包裹“音标 + 单词”的微组件级容器 (`inline-flex column`) 必须显式声明固定高度，其值须严格等于全局公式推导出的理论物理行高：`TEXT_STYLES.stage.fontSize * TEXT_STYLES.stage.lineHeight`。
   - 严禁依赖文字、行高的自然撑开特性。DOM 原生的自然高度多行累加后会产生高度漂移（Height Drift），一旦偏离理论值，就会引发视窗截断边缘无法完美落入行间距的 Bug。
2. **中心包裹与剥离负编距**：
   - 在锁死高度的列容器内，使用 `justifyContent: 'center'` 实现垂直居中，废弃针对音标和单词的负边距缝补（如 `margin-bottom: -8px`）及外层容器的粗暴推拉（`translateY` 补偿）。让文字自动锚定在理论单行网格的几何中心，使顶部留点和底部下沉笔画均处于安全区内。
3. **众生平等无抖动的高亮层实现**：
   - 严禁在高亮时触发粗细改变（如加粗 `fontWeight`）或向外扩散的 `box-shadow`。
   - 无论单词是否处于高亮状态，均向其静态预分配出相等的 `padding` 与相互抵消的负形 `margin`（例如 `padding: 2px 4px; margin: 0 -4px` 组合），占据永远不动态改变的盒模型体积。高亮阶段只需执行底色背景渲染，确保从朗读到精读讲解等任何状态切变都不产生 1 像素的文字排版位移（Layout Shift）。

### 6.11 注释卡视觉细则

注释卡继续保持“手写便签 / 活页笔记”方向，约束如下：

- 注释卡背景应为偏暖纸色，不使用纯白硬卡片
- 卡片应具备轻微悬浮感和柔和阴影，但不过度夸张
- 字号不再把说明文字压成脚注级别，应与正文保持同等级可读性
- 标签、标题、解释、tip 保持稳定的上下结构，不在不同 note 类型间频繁重排

字体与色彩要求：

- 标题与正文应保持稳定的阅读字体体系
- 注释卡标题允许使用偏绿色系强调色，但必须受共享常量约束
- tip 区背景应作为视觉热点，但透明度不应过重

### 6.12 字幕视觉细则

字幕仍采用“按需出现”的原则，不要求常驻，但需满足以下要求：

- 字幕出现时，必须在复杂背景上保持足够可读性
- 字幕区样式应与正文整体复古阅读氛围一致，不采用通用直播字幕风格
- 字幕显隐不应引发正文区布局跳动
- 中文讲解字幕与英文朗读字幕共用同一字幕容器，但允许通过数据层拆段实现语义分离

### 6.13 语法解析区动态配色规则

语法解析区不再把颜色永久绑定到“主语 / 谓语 / 原因从句”等句法名称，而是在单张语法卡内部动态分配颜色组。

正式 token 池如下：

| Token | 背景色 | 标签色 | 说明 |
|------|------|------|------|
| `grammarTone01` | `#E8D5B7` | `#AD7931` | 暖米棕 |
| `grammarTone02` | `#D4E8D4` | `#6E986E` | 灰绿色 |
| `grammarTone03` | `#D5E5F2` | `#6E8B9E` | 灰蓝色 |
| `grammarTone04` | `#F2E5D5` | `#B8824A` | 暖褐色 |
| `grammarTone05` | `#E8D8E8` | `#9C809C` | 灰紫色 |

分配规则：

- 以当前语法卡一次渲染为单位分配颜色
- `blocks` 按数据顺序依次分配 token
- 相邻成分不得使用相同 token
- 常规情况下同一张卡内应尽量保证颜色不重复
- 当成分数超过 token 数量时，可以循环复用，但优先保证“相邻不同色”

数据边界：

- `label` 与 `text` 来自 schema 数据层
- 前端不负责推断句法名称
- 前端只负责为当前卡片中的各成分分配视觉 token

### 6.14 简化类型与运行时状态示例

以下示例仅用于说明正式 schema 主线的数据边界，不代表要求回退到旧架构。

```ts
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

interface SchemaSegment {
  id: string;
  type: SchemaSegmentType;
  startSec: number;
  endSec: number;
  subtitle: string;
  sentenceId?: string;
  wordRange?: [number, number];
  wordTimings?: {startSec: number; endSec: number; text?: string}[];
  noteId?: string;
  focusIndices?: number[];
  grammarBlocks?: {indices: number[]; label: string; color: string}[];
}

interface SchemaReadingState {
  currentSegment: SchemaSegment | null;
  currentHighlight: {
    mode: 'progressive' | 'focus' | 'grammar' | 'none';
    readIndex?: number;
    focusIndices?: number[];
    grammarBlocks?: {indices: number[]; label: string; color: string}[];
  };
  currentNote: {
    label: string;
    title: string;
    description: string;
  } | null;
  scrollOffset: number;
  stageLabel: string;
  subtitle: string;
}
```

说明：

- `SchemaSegment` 是数据层对时间轴单元的描述
- `SchemaReadingState` 是引擎层装配给模板层的运行时状态
- 模板层只消费运行时状态，不自行推导时间轴逻辑

## 7. UI 组件职责

当前正文模板主要由以下组件组成：

- `HeaderSection`
- `TextStage`
- `NoteCard`
- `SubtitleBar`

要求如下：

- 组件只负责视图渲染
- 组件不直接推导流程阶段
- 组件不自行查找当前 segment

## 8. 头部信息规则

头部显示两行信息：

1. 章节标题
2. Chapter / Episode 信息

数据来源：

- 第一行优先取 `meta.chapterTitle`
- 第二行由 `meta.chapter` 与 `meta.episode` 组合生成

## 9. 音频与外部 TTS 对齐

当前工程运行资产要求：

- 运行时音频放在 `public/`
- schema 中 `audioTimeline.audioSrc` 指向 `public` 中实际存在的音频文件名
- 外部 `tts.timeline.json` 作为导入源，同步后写回 `src/data/...`

导入约束：

- 若外部 timeline 中出现“中文提示 + 英文朗读”混合段，进入 schema 时必须拆分
- 不允许通过裁剪 `wordTimings` 但保留整段混合 subtitle 的方式长期存在

## 10. 兼容与遗留说明

以下旧主线不再作为正式标准：

- `ParagraphData`
- `stateMachine.ts`
- `useReadingState.ts`
- `CloseReadingVideo.tsx`

它们可以保留为历史示例或兼容参考，但不再作为系列视频的正式开发入口。

## 11. 实施阶段

| 阶段 | 任务 | 说明 |
|------|------|------|
| Phase 1 | 三层目录与共享常量收口 | 切断 UI 与引擎反向依赖 |
| Phase 2 | 类型归位 | 组件 Props 与引擎类型分离 |
| Phase 3 | schema 状态机主链路恢复 | 建立 `schemaStateMachine.ts` |
| Phase 4 | schema 数据适配收口 | 统一到 `schema-v1.1` |
| Phase 5 | 正式模板统一 | 只保留 `SchemaCloseReadingVideo` |
| Phase 6 | 高亮逻辑拆分 | 抽离 `schemaHighlightEngine.ts` |
| Phase 7 | 头尾方案切换 | 改为“正文渲染 + 外部头尾拼接” |
| Phase 8 | 阅读提示段拆分 | 增加 `READING_CUE`，中英混合段拆开 |
| Phase 9 | 时间轴连续性治理 | schema 层压平 gap，运行时保留兜底 |

## 12. 视频导出参数规范

为便于统一导出并分发至竖屏平台，默认采用单一通用母版参数。

### 12.1 通用母版参数

| 项目 | 参数 |
|------|------|
| 画幅比例 | `9:16` |
| 分辨率 | `1080 x 1920` |
| 帧率 | `30 fps` |
| 封装格式 | `MP4` |
| 视频编码 | `H.264` |
| 色彩空间 | `Rec.709` |
| 音频编码 | `AAC-LC` |
| 音频采样率 | `48 kHz` |
| 音频声道 | `Stereo` |
| 音频码率 | `192 ~ 256 kbps` |
| 视频码率 | `10 ~ 16 Mbps` |

### 12.2 当前项目默认值

结合当前英文精读视频“文本可读性优先、运动量较低”的特征，默认导出值固定为：

1. 分辨率：`1080 x 1920`
2. 帧率：`30 fps`
3. 格式：`MP4`
4. 视频编码：`H.264`
5. 视频码率：`16 Mbps`
6. 音频编码：`AAC`
7. 音频采样率：`48 kHz`
8. 音频码率：`256 kbps`

### 12.3 工程对应关系

当前工程应与上述母版保持一致：

- Composition 尺寸：`1080 x 1920`
- Composition 帧率：`30`
- 输出格式：`.mp4`
- 输出文件名优先使用业务文件名，例如 `HPS01Chapter1_01.mp4`

### 12.4 导出原则

- 默认只维护一套“通用母版”导出参数
- 优先保证文字清晰度和平台兼容性
- 若未来需要更高质量版本，应作为追加预设，而不是替换当前母版标准
## 13. 正文滚动策略补充规范

### 13.1 适用范围

本节规则适用于当前 composition 对应的整段英文正文显示区，不是单句级滚动规则，也不是字幕区滚动规则。

### 13.2 基本原则

- 如果当前 composition 的整段英文正文可以在正文区一次完整显示，则正文区保持静止，不发生滚动。
- 只有当整段英文正文超出正文区可视范围时，才允许启用滚动。
- 正文区滚动应采用“块级翻页”策略，不采用逐词、逐句、连续微滚动策略。

### 13.3 滚动触发条件

当同时满足以下条件时，触发一次正文滚动：

- 当前正在进行正文朗读阶段；
- 当前朗读已推进到正文区当前可视内容的最后一行；
- 正文区下方仍有未显示的正文内容。

如果以上条件不同时满足，则不应滚动。

### 13.4 滚动行为

触发滚动后，应按以下顺序执行：

1. 暂停后续朗读推进；
2. 执行一次正文区整体向上滚动；
3. 使“滚动前正文区的最后一行”在滚动完成后成为正文区第一行；
4. 使原先位于正文区下方的隐藏正文整体进入正文区可视范围；
5. 待滚动完成后，再继续后续朗读。

### 13.5 停顿规则

- 这里的“稍微停顿”不是固定毫秒数常量，而是滚动保护停顿。
- 停顿的本质是：等待下一块完整内容推进到正文区并完成滚动。
- 因此，朗读恢复时机应以“滚动完成”为准，而不是以预设固定延时为准。

### 13.6 明确禁止的行为

- 当整段正文已经可以完整显示时仍然滚动；
- 在正文区仍未读到最后一行时提前滚动；
- 采用持续匀速爬升式滚动替代块级翻页；
- 在滚动尚未完成时继续推进后续朗读；
- 让新一屏顶部内容与上一屏末行失去阅读承接关系。

### 13.7 设计目标

该策略的目标是让正文阅读体验更接近“翻页阅读”而不是“提词器滚动”：

- 保证正文在能完整显示时尽量稳定；
- 只有在确实需要查看更多正文时才滚动；
- 滚动后保持上下屏之间的阅读连续性；
- 让视觉切换与朗读节奏保持一致。

## 14. 正文可视区裁切补充规范

### 14.1 目标

正文区底部如果存在超出可视区域的文本，超出部分必须完全不可见，不能显示半行、半个字或被底部导航遮住的残缺内容。

### 14.2 裁切原则

- 正文显示区必须使用独立的可视 viewport。
- viewport 必须采用硬裁切：`overflow: hidden`。
- 禁止使用渐隐、透明遮罩或半透明过渡来隐藏超出正文区的内容。

### 14.3 底部安全区

- 正文 viewport 的高度计算必须预留底部流程导航所需的安全区。
- 正文最后一行只能出现在完整可见的位置，不能压到导航区域上方。
- 即使正文继续向下滚动，超出 viewport 底边的内容也必须被直接裁掉。

### 14.4 整行显示规则

- 正文 viewport 的有效高度应按正文行高对齐，向下取整到“完整行”的高度。
- 当可视高度不足以容纳下一整行时，该行必须整体不显示，而不是显示半截。
- 该规则优先于“尽量多显示文本”的目标。

### 14.5 实现约束

- 此修复只作用于正文显示层，不改变 schema 数据结构。
- 不改变正文滚动策略的业务语义，只修正正文区的可视裁切行为。
- 如后续发现滚动终点仍可能把最后一行推入裁切边界，应继续限制最大滚动值，确保最后一行始终完整显示。


## Output Path Policy

- All rendered series videos must be written to `E:\ZhenChe\Remotion_Workspace\out`.
- Do not use `exports/` as the final delivery directory for series output.
- The final filename should keep the business episode name, for example `HPS01Chapter1_03.mp4`.
- If a render tool writes to a temporary location first, move the finished deliverable into `out/` before handoff.

## Word Highlight Fallback Policy

### Current Runtime Rule

- Reading segments must ignore `wordTimings` when computing progressive word highlight.
- Progressive highlight must be driven only by `wordRange` plus the segment-level `startSec/endSec`.
- Within a `PARAGRAPH_READ` or `SENTENCE_READ`, words advance at a uniform pace across the segment duration.

### Data Retention Rule

- `wordTimings` may still exist in schema data for traceability and later correction.
- Existing `wordTimings` are not a runtime source of truth for highlight timing in the current version.

### Validation Rule

- If a reading segment has a valid `wordRange`, it must still be able to produce progressive word highlight even when `wordTimings` are missing, stale, or intentionally ignored.
- Do not make runtime highlight behavior depend on per-word timestamps until the design explicitly re-enables that path.
