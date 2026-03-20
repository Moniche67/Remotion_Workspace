# 哈利波特英语精读视频 - 架构规范 v4.0

## 项目概述
这是一个使用 Remotion 制作的「编辑式阅读舞台」竖屏视频模板，用于英语精读讲解。
采用三层架构设计，实现「代码只写一次，内容按数据驱动」的目标。

## 核心架构原则

### 三层架构

| 层级 | 目录 | 职责 | 变化频率 |
|------|------|------|----------|
| **UI 模板层** | `src/components/` | 渲染组件、样式、动画 | 基本不变 |
| **流程引擎层** | `src/engine/` | 状态机、阶段控制、高亮逻辑 | 很少变 |
| **内容数据层** | `src/data/` | 句子、短语、语法、时间轴 | 每次新增内容时修改 |

### 文件结构

```
src/
├── components/                    # UI 模板层
│   ├── TextStage.tsx             # 正文区组件
│   ├── NoteCard.tsx              # 注释卡组件
│   ├── SubtitleBar.tsx           # 字幕区组件
│   ├── HeaderSection.tsx         # 顶部信息区
│   ├── constants.ts              # LAYOUT, COLORS, FONTS
│   └── index.ts

├── engine/                        # 流程引擎层
│   ├── types.ts                  # 所有 TypeScript 接口定义
│   ├── stateMachine.ts           # 状态机：根据帧数计算当前阶段
│   ├── useReadingState.ts        # 主 Hook：整合状态计算
│   ├── highlightEngine.ts        # 高亮计算逻辑
│   ├── scrollEngine.ts           # 滚动计算逻辑
│   └── index.ts

├── data/                          # 内容数据层
│   └── hp_book1/
│       └── chapter01/
│           ├── paragraph001.json # 段落数据
│           └── index.ts          # 汇总导出

├── templates/                     # 视频模板
│   ├── CloseReadingVideo.tsx     # 精读视频主模板
│   └── index.ts

├── Root.tsx
└── index.ts
```

## 状态机设计（统一讲解协议）

### 阶段类型
```typescript
type StageType = 
  | 'PARAGRAPH_READ'      // 整段朗读
  | 'SENTENCE_READ'       // 单句朗读
  | 'PHRASE_EXPLAIN'      // 短语/词汇/语气讲解
  | 'GRAMMAR_EXPLAIN'     // 语法结构讲解（可选）
  | 'MEANING_EXPLAIN';    // 译文讲解
```

### 高亮模式
```typescript
type HighlightMode =
  | 'progressive'  // 逐字推进模式（朗读阶段）
  | 'focus'        // 焦点高亮模式（短语讲解）
  | 'grammar'      // 语法高亮模式（语法讲解）
  | 'none';        // 无高亮（译文讲解）
```

### 讲解流程
```
PARAGRAPH_READ → [循环: SENTENCE_READ → PHRASE_EXPLAIN × N → GRAMMAR_EXPLAIN? → MEANING_EXPLAIN] → 下一句
```

## 常量系统

### 布局常量（从 `components/constants.ts` 导入）
```typescript
import { LAYOUT, COLORS, FONTS, TEXT_STYLES, ANIMATION, STAGE_LABELS } from '../components/constants';
```

### 颜色系统
| 变量名 | 色值 | 用途 |
|--------|------|------|
| `textUnread` | `#9B9590` | 未读文字 |
| `textRead` | `#4A453E` | 已读/焦点文字 |
| `highlightBg` | `rgba(225, 235, 178, 0.65)` | 焦点词背景 |

## 类型系统

### 导入类型
```typescript
import type { 
  ParagraphData,
  ReadingState,
  HighlightState,
  NoteContent,
  StageType,
  HighlightMode,
} from '../engine/types';
```

### 使用主 Hook
```typescript
import { useReadingState } from '../engine';
import { paragraph001 } from '../data/hp_book1/chapter01';

const MyVideo: React.FC = () => {
  const state = useReadingState(paragraph001);
  // state 包含: stage, highlight, scrollOffset, note, subtitle
};
```

## 数据文件规范

### JSON 数据文件路径
```
src/data/hp_book1/chapter01/paragraph001.json
```

### 必须字段
- `id`: 唯一标识
- `meta`: 元信息（书名、章节等）
- `words`: 分词数组
- `timeline.paragraphRead`: 段落朗读时间轴
- `timeline.sentenceExplains`: 句子讲解阶段配置

## 开发规范

### 添加新内容时
1. 在 `src/data/` 下创建新的 JSON 文件
2. 在对应的 `index.ts` 中导出
3. 无需修改任何代码逻辑

### 修改组件时
1. 不要破坏现有 Props 接口
2. 新增功能通过可选 Props 扩展
3. 保持组件职责单一

### 添加新阶段时
1. 在 `engine/types.ts` 的 `StageType` 中添加
2. 在 `engine/stateMachine.ts` 中添加处理逻辑
3. 在 `engine/highlightEngine.ts` 中添加高亮计算

## 常用命令

- `npm run dev` - 启动 Remotion Studio
- `npx remotion render HarryPotterReading` - 渲染视频
- `npx tsc --noEmit` - TypeScript 类型检查
