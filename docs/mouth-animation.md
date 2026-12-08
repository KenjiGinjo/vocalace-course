# 课程口型动画开发文档

给语音课加口型动画，**正面嘴型和侧面剖面图并排显示**，跟录音同步播放：

- **正面**：Azure TTS 的 `redlips_front` SVG（SMIL 动画），和 VocalAce App 用的是同一套。
- **侧面**：[vocal-tract-viz](https://github.com/KenjiGinjo/vocal-tract-viz) 根据 IPA 生成的剖面动画。

素材和代码都已经在 VocalAce 里做好、上线了，课程站要做的是**复用**，不是重做。每课挑哪些词、配什么提示，由脚本调用 `.env` 里的大模型生成，人工审核后提交。Cursor 只用来写代码，不用来逐课读课文。

---

## 0. 现有资产

| 资产 | 位置 | 状态 |
|------|------|------|
| 单音：正面 + 侧面 + 录音 | `vocalace/app/web/public/phonetics/sounds/<slug>/mouth.{mp3,svg,json}`，共 51 个，2.8 MB | 已完成，[demo](https://kenjiginjo.github.io/vocal-tract-viz/) 可以看 |
| 单音语音起止点 | `vocalace/app/web/public/phonetics/timing.json` | 已完成 |
| 单词：正面 + 录音 | OSS `vocalace-v{1,2}/mouth/<key>/mouth.{mp3,svg,json}`，由 `vocalace/app/audit_vocabulary` 的 `gen-mouth` 生成（Azure `en-US-AvaNeural`） | 词库里的词都有，课程只需下载 |
| 单词：侧面 | 前端用 `wordClip` 根据 IPA 实时生成，不需要素材 | 已完成 |
| 播放组件 | `vocalace/app/web/src/components/mouth/mouth-stage.tsx`（`MouthStage`、`ChartMouth`、`WordMouth`），配合 `hooks/use-clip-player.ts`、`components/mouth/clip-controls.tsx` | React 版，已在练习页使用 |
| 纯逻辑 | `app/web/src/lib/mouth/phones.ts`、`weights.ts`、`speech-span.ts`，`lib/phonetics-data.ts`（`ipaToSlug`、`alignSvgToVisemes`、`normalizePracticeIpa`） | 已完成，并且有测试 |
| 课 → 音 对照 | `app/web/src/lib/mouth/lessons.ts` 里的 `IPA_LESSONS`，侧栏标签和课程站一致 | 已完成 |
| 课程单词录音 | 课程仓库 `public/audio/words/*.mp3`，共 284 个，由 `private/audio/fetch-lesson-audio.ts` 从同一个 OSS 拉取 | 已完成 |

几个关键事实：

- 单词的正面 SVG 是**和它自己的 `mouth.mp3` 一起合成的**，所以正面只和 `mouth.mp3` 同步。单词卡片播放的就是 `mouth.mp3`，和 App 的做法一致。课文里原有的 🔊 链接不动。
- 单词口型包的 OSS 路径和单词录音用的是**同一个 key、同一个版本前缀**，只是把 `words/<key>` 换成 `mouth/<key>/mouth.*`（见 `vocalace/app/api/src/http/vocabulary.ts` 里的 `/:id/audio`）。下载脚本可以直接照抄 `fetch-lesson-audio.ts`。
- `vocal-tract-viz` 没有发布到 npm，课程把构建产物 vendor 进仓库（见 4.1）。

---

## 1. 目标与边界

### 要做的

在语音课的「## 口型」下面放一张卡片：

```
┌──────────────┬──────────────┐
│  侧面剖面图    │   正面嘴型    │   和 App 的 MouthStage 同一个布局：两栏，同一个渐变背景
└──────────────┴──────────────┘
  当前音：θ ▸ ɪ  ŋ  k
  [▶] [0.5×] [静音]  ─────●─────  波形进度条
  音： [θ] [s]
  词： [think] [sink] [thick] [sick]
  提示：开头舌尖先到牙齿再出声
```

- **音按钮**：直接用单音素材（正面 + 侧面 + 录音），效果和 App 的 `ChartMouth` 一样。
- **词按钮**：正面 + 侧面 + `mouth.mp3`，和 App 的 `WordMouth` 一样。课文选用的词在 OSS 上都有口型包；万一下载失败，脚本直接报错，不做降级。
- 所有素材都放在课程仓库的 `public/` 里，国内站和海外站都是静态文件，不依赖签名 URL 或外部 API。

### 不做的

| 课 | 原因 |
|----|------|
| 1.6 重读、名前动后、弱读、意群 | 是节奏和音高问题，跟口型无关 |
| 1.7 失爆 | 侧面模型没有「不除阻」的状态，正面也看不出区别，所以不加 |
| 1.5 词首送气 | 只展示 p/t/k，文案里不要说「看气流」 |
| 第 3 章以后 | 句子没有口型素材 |

### 设计原则

1. **复用，不分叉。** 算法（拆音、权重、起止点、SVG 对齐）照 App 移植，函数名保持一致，每个文件标明对应 App 里的哪个文件（见第 4 节）。
2. **能用规则做的不交给 AI。** AI 只负责「挑词、写提示」。
3. **AI 的输出必须校验，并且要人工审核。** 每个 JSON 都有 `reviewed` 字段。
4. **占位先空着。** 「## 口型」下面只放 `<div class="vt" data-vt="main">`，不再保留 Wikimedia 静态剖面图。
5. **按需加载。** 卡片滚进视口才加载 JS；SVG 和 mp3 等用户点了某个音或词才下载。

---

## 2. 总体架构

```
一次性：sync-lib（vendor 库） + sync-sounds（拷贝 51 个单音素材）

课文 .md ─(1) extract：确定性解析──▶ 候选词（附 IPA、拆好的音序）
                                    │
                    (2) plan：调用 .env 里的模型，只发「口型」和「对比词」两段
                                    ▼
                  src/data/mouth/<课 slug>.json（reviewed: false）
                                    │
            (3) fetch-lesson-mouth：只下载被选中词的口型包 → public/phonetics/words/
                                    │
            (4) check：zod 校验 + 音序比对 + 素材是否存在 + 占位和数据是否对应
                                    ▼
                  bun run dev 人工看一遍 → 改为 reviewed: true → 提交

浏览器：占位 <div data-vt> ─▶ IntersectionObserver ─▶ 动态 import 播放器 + 本课 JSON ─▶ 点击后加载素材并播放
```

### 新增文件一览

```
src/vendor/vocal-tract-viz/            库的 dist（见 4.1）
public/phonetics/
  sounds/<slug>/mouth.{mp3,svg,json}   从 App 拷贝，路径和 App 完全一致
  timing.json                          同上
  front-default.svg                    同上（素材加载前显示的默认脸）
  words/<word>/mouth.{mp3,svg,json}    只放课文里被选中的词
src/data/mouth/<课 slug>.json          每课的数据
src/mouth/
  schema.ts                            zod schema
  lessons.ts                           课 → 目标音（从 App 的 IPA_LESSONS 同步过来）
src/scripts/mouth/
  index.ts                             入口：找占位、懒加载
  stage.ts                             移植 MouthStage：两栏布局 + 控件
  player.ts                            移植 use-clip-player：时间轴 + Web Audio
  front.ts                             移植 mountAzureSvg、alignSvgToVisemes
  controls.ts                          移植 clip-controls 和波形
private/audio/
  fetch-lesson-mouth.ts                下载单词口型包（要用 CDN 密钥，所以放在 gitignore 的 private/ 里）
scripts/mouth/
  sync-lib.ts  sync-sounds.ts  extract.ts  plan.ts  check.ts  insert.ts  prompt.md
```

---

## 3. 素材

### 3.1 单音（一次性拷贝）

`scripts/mouth/sync-sounds.ts`：

```sh
SRC=../vocalace/app/web/public/phonetics
rsync -a --delete "$SRC/sounds/" public/phonetics/sounds/
cp "$SRC/timing.json" "$SRC/front-default.svg" public/phonetics/
```

- 只拷贝 `sounds/`、`timing.json` 和 `front-default.svg`，**不要**拷贝 App 的 `words/`，那是 App 自己的单词录音。
- `stress…` 开头的 4 个目录是 App 的闪音示范词，课程 1.7 闪音课可以直接用。
- App 里的素材更新后，重新跑一次这个脚本。脚本最后打印增加、删除、修改了哪些文件，人工确认后再提交。

### 3.2 单词口型包（从 OSS 拉取）

`private/audio/fetch-lesson-mouth.ts`，签名、密钥读取（`private/audio/get-audio.md` 里的 `ASSETS_URL` 和 `CDN_AUTH_KEY`）都复用 `fetch-lesson-audio.ts`。

**下载方式**（和 vocalace API 一致）：

1. 调用公开接口 `GET https://api.vocalace.com/vocabulary/audio?word=<word>`，不需要登录。返回的 `data.url` 路径形如 `/vocalace-v2/words/<key>`。
2. 把路径里的 `/words/<key>` 换成 `/mouth/<key>/mouth.{mp3,svg,json}`，**版本前缀保持不变**：常用词性是 `v2`，其他是 `v1`。
3. 用现有的 `signCdn(path, cdnKey)` 加上 `?auth_key=…`，下载三个文件。

```ts
// API 返回： /vocalace-v2/words/cea/ceab6ae5…
// 口型包：   /vocalace-v2/mouth/cea/ceab6ae5…/mouth.mp3 | mouth.svg | mouth.json
const mouthPath = (wordPath: string, ext: 'mp3' | 'svg' | 'json') =>
  wordPath.replace(/\/words\/(.+)$/, `/mouth/$1/mouth.${ext}`)
```

不要用 `formulaPath` 自己拼路径：它固定是 `v1`，常用词会拼错。一定要以 API 返回的路径为准。

- **输入**：`src/data/mouth/**/*.json` 里所有 `words[].word`，也就是只下载 AI 选中、进入课程的词。
- **输出**：`public/phonetics/words/<word>/mouth.{mp3,svg,json}`，跟着仓库提交。
- 已经下载过的跳过，加 `--force` 才重新下载。三个文件必须都下载成功，`mouth.json` 能解析并且有 `visemes`，才算 `ok`。
- `--prune`：删除不再被任何课引用的词目录。
- 终端输出 `ok`、`skip`、`fail`。出现 `fail` 说明 API、签名或网络有问题，需要排查，不能跳过。

### 3.3 体积

体积估算：每个词约 75 KB（SVG 约 45 KB，mp3 约 30 KB），31 课每课最多 6 个词，最多约 14 MB，实际会更少，因为有重复。SVG 在 Cloudflare 和 nginx 上会压缩，传输体积大约是原来的三分之一。

### 3.4 素材里的版权注释

SVG 里自带的 `MS corporation` 注释原样保留，拷贝和下载时都不做改动。

---

## 4. 代码复用

### 4.1 引入 vocal-tract-viz：vendor 进仓库

库不发布 npm，App 和库的代码也都不改。课程用 `scripts/mouth/sync-lib.ts` 把库的构建产物拷进来：

```sh
(cd ../vocal-tract-viz && npm run build)
rsync -a --delete ../vocal-tract-viz/dist/ src/vendor/vocal-tract-viz/
git -C ../vocal-tract-viz rev-parse --short HEAD > src/vendor/vocal-tract-viz/COMMIT
```

`tsconfig.json` 里加上：

```json
"paths": {
  "vocal-tract-viz": ["./src/vendor/vocal-tract-viz/index.d.ts"],
  "vocal-tract-viz/en-us": ["./src/vendor/vocal-tract-viz/en-us/index.d.ts"]
}
```

运行时还需要在 Vite 的 `resolve.alias` 里指向 `vocal-tract-viz.js` 和 `en-us.js`，写在 `astro.config.mjs` 的 `vite` 字段里。升级库的时候重跑一次脚本，提交信息里写上 `COMMIT` 文件里的值。

不要用 `file:` 或 `link:` 指向相邻目录：Cloudflare 和 GitHub Actions 上没有这个目录，构建会失败。

### 4.2 课程里的移植（React 改为原生 TS）

课程用的是 Astro Starlight，课文是 `.md`。**不引入 React**：为一个卡片加上 React runtime 不划算，而且 App 的组件依赖 Tailwind、shadcn 和 `@features/*`，搬不过来。

| App | 课程 | 移植要点 |
|-----|------|----------|
| `use-clip-player.ts` | `player.ts` | rAF 时间轴、Web Audio、`audioTime = (t - clip.snd) / 1000`、倍速、静音、拖动进度 |
| `mouth-stage.tsx` `MouthStage` | `stage.ts` | 两栏网格、渐变背景 `linear-gradient(#fcfbf8,#f1eee8)`、正面 SVG 顶部的 mask 渐隐 |
| `mouth-stage.tsx` `ChartMouth` | `stage.ts` 的 `showSound(sym)` | `soundClip(sym, { src: slug, speech: timing[slug] })`，素材路径 `/phonetics/sounds/<slug>/` |
| `mouth-stage.tsx` `WordMouth` | `stage.ts` 的 `showWord(entry)` | 先用 mp3 解码结果测语音起止点，失败再用 visemes 推算，最后用默认值；然后调用 `wordClip` |
| `azure-mouth-player.tsx` `mountAzureSvg` | `front.ts` | 解析后**删掉 `<script>`**，改肤色（`front_face`、`front_chin`、`front_north`），调用 `pauseAnimations()` |
| `phonetics-data.ts` `alignSvgToVisemes` | `front.ts` | 原样移植 |
| `clip-controls.tsx`、`clip-waveform.tsx` | `controls.ts` | 播放、0.5×、静音、波形进度 |
| `lib/mouth/phones.ts`、`weights.ts`、`speech-span.ts` | `src/mouth/phones.ts`、`weights.ts`、`speech-span.ts` | 原样移植。依赖的 `tokenizeIpa`、`mergeRVowels`、`normalizePracticeIpa`（含 `PRACTICE_IPA_ALIAS`）一起搬过来；脚本和前端共用这几个文件 |
| `lib/mouth/phones.test.ts`、`lessons.test.ts` | 同名测试 | 一起移植，用 `bun test` 运行 |

**同步的核心**和 App 完全一样：每帧先执行 `vt.set(clip.params(t), clock)`，再执行 `frontSvg.setCurrentTime(audioTime)`。正面和侧面都由同一个 `t` 驱动，录音也从同一个 `audioTime` 开始播放。

移植时要保持函数名和 App 一致，并在每个文件开头写一行 `// 对应 vocalace app/web/src/…`，方便以后对照着同步修改。

---

## 5. 数据格式

### 5.1 课 → 目标音：`src/mouth/lessons.ts`

从 App 的 `IPA_LESSONS` 同步过来，只保留第 1 节「不做的」之外的课。课题本身就说明了目标音，不需要 AI 判断：

```ts
export const LESSON_SOUNDS: Record<string, readonly string[]> = {
  '1-phonetics/1-1/i-vs-ih': ['iː', 'ɪ'],
  '1-phonetics/1-1/ae-vs-e': ['æ', 'e'],
  // … 1.1～1.5、1.7 flap，共约 31 课
  '1-phonetics/1-4/air': ['er'],        // App 的 extra: ['er']
  '1-phonetics/1-5/ptk': ['p', 't', 'k'],
  '1-phonetics/1-7/flap': ['t̬'],
}
```

`check.ts` 会校验：每个符号都在库的 `SOUND` 里，并且 `slugOf(sym)` 对应的目录存在于 `public/phonetics/sounds/`。

### 5.2 每课 JSON：`src/data/mouth/1-phonetics/1-5/th-s.json`

```json
{
  "version": 1,
  "lesson": "1-phonetics/1-5/th-s",
  "reviewed": false,
  "source": { "hash": "9f2c…", "model": "claude-sonnet-4-6", "prompt": "v1" },
  "blocks": [
    {
      "id": "main",
      "sounds": [
        { "sym": "θ", "note": "舌尖轻贴上齿背，气从齿缝擦出" },
        { "sym": "s", "note": "舌尖对着上齿龈，不碰牙齿" }
      ],
      "words": [
        {
          "word": "think",
          "ipa": "/θɪŋk/",
          "phones": [["θ", 1], ["ɪ", 1.1], ["ŋ", 0.9], ["k", 0.6]],
          "focus": 0,
          "note": "开头舌尖先到牙齿再出声"
        }
      ],
      "pairs": [["think", "sink"]]
    }
  ]
}
```

字段说明：

- 素材路径由 `word` 推出来：`/phonetics/words/<word>/mouth.{mp3,svg,json}`，JSON 里不重复写。
- `phones`：由 `phonesFromIpa(ipa)` 生成，权重默认来自 `defaultWeight`，看动画觉得某个音太短，可以手动改数字。
- `focus`：本课目标音在 `phones` 里的下标。播放时高亮这个音；开启「减少动态效果」时，用它作静止帧。
- `note`：最多 30 个汉字，说法必须来自课文「口型」那一节。
- `source.hash`：课文相关段落的 hash，课文没改就不重新调用模型。

### 5.3 课文里的占位

`insert.ts` 在「## 口型」后面插入空占位（已经有 `data-vt` 的不重复插）。课文里如果还有旧的 `<figure class="artics">`，会包进占位并在加载后隐藏，但仓库不再放这些静态图：

```html
<div class="vt" data-vt="main">
</div>
```

- `data-vt` 填 block 的 `id`，课从 `location.pathname` 推断。
- 课文保持 `.md`，不改成 `.mdx`。
- 占位由 `insert.ts` 插在「## 口型」后面，已经插过的不重复插入。

---

## 6. AI 部分：用 `.env` 里的模型挑词、写提示

### 6.1 环境变量

脚本按 `.env` 里现有的名字读取，不改名：`AUDIT_AI_BASE_URL`、`AUDIT_AI_KEY`、`AUDIO_AI_MODEL`。前两个和 vocalace 里 `audit_vocabulary/src/ai.ts` 用的是同一套。

- `bun run` 会自动加载 `.env`。
- 变量不能加 `ASTRO_` 或 `PUBLIC_` 前缀。`astro.config.mjs` 只把 `ASTRO_` 开头的变量注入构建，所以现在的命名不会让 key 进入网站产物。
- 脚本不打印 key，也不把 key 写进缓存或日志。

调用方式可以直接参考 `audit_vocabulary/src/ai.ts`：OpenAI 兼容的 `/chat/completions`，用 `fetch`，不引入 SDK。

### 6.2 请求参数

- `temperature: 0.2`，`max_tokens: 900`，请求超时 60 秒。
- 不依赖 `response_format`：中转服务转发 Claude 时不一定支持。提示里要求「只输出一个 JSON 对象」，解析时取第一个 `{` 到最后一个 `}` 之间的内容，再用 zod 校验。
- 遇到 429 或 5xx 时重试 3 次，间隔 1s、2s、4s；4xx 不重试。并发上限 2。
- 跑完后汇总打印 `usage` 里的输入和输出 token。

### 6.3 只发必要内容（省 token 的关键）

`extract.ts` 在本地裁好内容，模型只看到下面这些：

```json
{
  "lesson": "1-phonetics/1-5/th-s",
  "targets": ["θ", "s"],
  "mouthSection": "（「## 口型」到下一个 ## 之间的原文）",
  "candidates": [
    { "word": "think", "ipa": "/θɪŋk/", "phones": ["θ", "ɪ", "ŋ", "k"] },
    { "word": "sink",  "ipa": "/sɪŋk/", "phones": ["s", "ɪ", "ŋ", "k"] }
  ]
}
```

- 候选词只取带 🔊 链接的词，IPA 从对比词表的同一行提取。
- 不发送练习、自检、句子这些段落。
- 估算每课输入约 1.5k token、输出约 0.4k token，31 课合计不到 7 万 token。

### 6.4 系统提示：`scripts/mouth/prompt.md`（带版本号）

```
你是美式英语发音课的编辑。根据课文片段，为「正面 + 侧面口型动画」挑选内容。只输出一个 JSON 对象。

1. sounds：targets 每个音写一句 note（≤30 字），说法必须来自 mouthSection。
2. words：从 candidates 选 2～6 个最能体现 targets 区别的词，优先最小对立词。
3. focus = 该词中 targets 音在 phones 里的下标（0 起）。
4. note（≤30 字）说明这个词该看哪个动作：正面看嘴唇和牙齿，侧面看舌位。
5. pairs：words 中构成对比的词对。

格式：{"sounds":[{"sym":"","note":""}],"words":[{"word":"","focus":0,"note":""}],"pairs":[["",""]]}
```

模型的输出里**不包含** `ipa`、`phones` 和权重，这些都由脚本从候选词回填。

### 6.5 校验 AI 输出

以下任一条不满足，就丢弃结果，带上错误信息重试一次；还是失败就记进 `failed` 列表：

- `sounds[].sym` 和 `targets` 完全一致。
- `words` 都在候选词里，数量在 2～6 之间。
- `focus` 指向的音在 `targets` 里。
- 所有 `note` 不超过 30 字。
- `pairs` 里的词都在 `words` 里。

### 6.6 缓存与幂等

- `hash = sha1(prompt 版本 + 模型名 + payload)`。hash 相同就跳过。
- 已经 `reviewed: true` 的文件，要加 `--force` 才会覆盖；覆盖后 `reviewed` 重置为 `false`。
- 模型原始响应存到 `.cache/mouth/<hash>.json`，`.cache/` 加进 `.gitignore`。

---

## 7. 前端要点

### 7.1 入口（所有页面都会带上，只有几百字节）

在已有的 `src/components/Head.astro` 里加 `<script>import '../scripts/mouth/index.ts'</script>`：

```ts
const nodes = document.querySelectorAll<HTMLElement>('[data-vt]')
if (nodes.length) {
  const io = new IntersectionObserver(async (entries, obs) => {
    const hits = entries.filter(e => e.isIntersecting).map(e => e.target as HTMLElement)
    if (!hits.length) return
    hits.forEach(el => obs.unobserve(el))
    const { mount } = await import('./stage')
    hits.forEach(el => mount(el))
  }, { rootMargin: '200px' })
  nodes.forEach(n => io.observe(n))
}
```

每课的 JSON 用 `import.meta.glob('/src/data/mouth/**/*.json')` 懒加载，页面只下载本课的数据。

### 7.2 播放行为（和 App 保持一致）

- **用 Web Audio，不用 `<audio>`**：全页共用一个 `AudioContext`，第一次点击时同步调用 `resume()`，不能放在 await 之后，否则 iOS 上没有声音。
- **先解码，再开始动画**，不然声音和口型会错位。解码结果按 URL 缓存。
- **0.5× 倍速**：沿用 App 的做法，音频 `playbackRate` 和时间轴同步降速。正面 SMIL 由 `setCurrentTime` 驱动，会自动跟上。
- 同一页同时只能有一张卡片在播放；播到结尾停住，不循环。
- 默认停在第一个词 focus 音的中间帧，不自动播放。

### 7.3 无障碍与体验

- 所有按钮都是 `<button>`，带 `aria-pressed`，键盘可以操作。进度条有 `aria-label`。
- 两个 SVG 都加 `role="img"`，`aria-label` 写成「正面 / 侧面：正在发 /θ/」。
- `prefers-reduced-motion: reduce` 时不播放动画，只显示 focus 音的静止帧，录音照常播放。
- 两栏用 `aspect-ratio` 预留高度，避免布局跳动。手机上（宽度 ≤ 480px）仍然是两栏，和 App 一致。
- 暗色主题下卡片保持浅色背景，两个模型的配色是固定的，放在深色背景上看不清。
- 素材加载失败时：正面显示「口型资源缺失」，侧面照常显示。

### 7.4 样式

写在 `src/styles/vocalace.css`，选择器沿用 `.sl-markdown-content .vt-*` 的写法。挂载成功后给容器加 `.vt--ready`。

---

## 8. 每课的操作流程

```sh
bun run mouth:sync-lib && bun run mouth:sync-sounds   # 一次性；库或 App 素材更新后再跑
bun run mouth:plan -- 1-phonetics/1-5/th-s     # 唯一花 token 的一步；--dry-run 只估算
bun ./private/audio/fetch-lesson-mouth.ts      # 下载被选中词的口型包到 public/
bun run mouth:insert -- 1-phonetics/1-5/th-s   # 插入占位
bun run mouth:check
bun run dev                                    # 打开 http://localhost:10096/1-phonetics/1-5/th-s/
```

人工审核清单，全部通过后把 JSON 里的 `reviewed` 改为 `true`：

- [ ] 每个音：正面、侧面、录音三者同步，和 App 里同一个音的效果一致。
- [ ] 每个词：正面嘴型和侧面舌位没有互相矛盾，例如正面已经张嘴，侧面还处于闭合状态。
- [ ] note 和课文「口型」表格的说法一致，没有自创说法。
- [ ] 手机上两栏不挤，按钮能点中。
- [ ] 关掉 JS 后，口型卡片不出现，课文其余内容正常。

**在 Cursor 里怎么用，才能省 token**：直接说「给 1.5 单元跑 mouth 流水线」，让 Cursor 执行上面的命令；只有校验失败或出 bug 时，再让它看具体报错。不要让 Cursor 去读课文或手写 JSON。

`package.json` 新增：

```json
{
  "scripts": {
    "mouth:sync-lib": "bun ./scripts/mouth/sync-lib.ts",
    "mouth:sync-sounds": "bun ./scripts/mouth/sync-sounds.ts",
    "mouth:plan": "bun ./scripts/mouth/plan.ts",
    "mouth:insert": "bun ./scripts/mouth/insert.ts",
    "mouth:check": "bun ./scripts/mouth/check.ts",
    "build": "bun run mouth:check && astro build"
  }
}
```

---

## 9. 校验：`check.ts`（构建前自动运行）

- 所有 JSON 都能通过 zod schema，`lesson` 和文件路径一致。
- 所有 `sym` 都在 `SOUND` 里，并且 `/phonetics/sounds/<slugOf(sym)>/` 下的三个文件都存在。
- 每个词在 `/phonetics/words/<word>/` 下的三个文件都存在。
- `phones` 去掉权重后，和 `phonesFromIpa(ipa)` 的结果一致。
- 课文里的 `data-vt` 和 JSON 里的 block 一一对应。
- `public/phonetics/words/` 里没有未被引用的目录。
- 默认只对 `reviewed: false` 给出警告；加 `--strict` 时直接失败。

---

## 10. 测试与发布

- 移植 App 已有的测试 `phones.test.ts`、`lessons.test.ts`，再补上 `speech-span` 的测试。另外补一个测试，确认库的 `slugOf` 在 51 个音上和 `public/phonetics/sounds/` 的目录名一致。
- 手动测试：Chrome 和 Safari 桌面版、iOS Safari、Android Chrome、微信内置浏览器。重点看第一次点击有没有声音、0.5× 时三者是否同步。
- 构建产物里搜索 key 的前缀，确认没有泄露：`rg 'sk-' dist/` 应该没有结果。
- 发布方式不变：push 后由 Cloudflare 发布海外站；国内站用 `bun run deploy china`，上传服务器前先确认。

---

## 11. 分阶段计划

| 阶段 | 内容 | 验收 |
|------|------|------|
| P1 | sync-lib、sync-sounds；移植 phones、weights、speech-span 及测试；写原生版 stage、player、front、controls；先用手写 JSON 加手动下载的词，跑通 `th-s` | 第 8 节的审核清单全部通过，效果和 App 一致 |
| P2 | extract、plan、fetch-lesson-mouth、check、insert 五个脚本 | 1.5 单元一次跑完，token 汇总可见，所有词都下载成功 |
| P3 | 批量处理 1.1～1.4 和 1.7 的闪音 | 全部 `reviewed: true`，`mouth:check --strict` 通过 |
