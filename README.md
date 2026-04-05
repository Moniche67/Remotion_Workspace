# Remotion Workspace

English close-reading video project built with Remotion.

## Commands

**Install dependencies**

```console
npm i
```

**Start preview**

```console
npm run dev
```

**Start preview with logs**

```console
npm run dev:log
```

**Check preview status**

```console
npm run dev:status
```

**Stop preview**

```console
npm run dev:stop
```

This writes startup logs and status to:

```console
logs/remotion/studio-status.json
logs/remotion/studio-out.log
logs/remotion/studio-err.log
```

**Lint**

```console
npm run lint
```

**Render video**

```console
npx remotion render src/index.ts SchemaCloseReadingVideo out/HPS01Chapter1_01.mp4 --codec=h264
```

## Assets

`public/` is ignored by Git in this repository. Before running preview or rendering, prepare the required runtime assets locally under [`public/`](./public).

Current project assets expected by the code include:

- `paper-bg.png`
- `intro-cover3.png`
- `witch-sticker.png`
- `HPS01Chapter1_01-speech.mp3`

Optional or legacy assets that may also exist in local workflows:

- `intro-cover.png`
- `cover.jpg`
- `HPS01Chapter1_01.mp3`

If these files are missing, Remotion preview/render will fail with missing static asset errors.

## Output

Default social master export target:

- `1080 x 1920`
- `30 fps`
- `MP4`
- `H.264`

Primary output path used in this project:

```console
out/HPS01Chapter1_01.mp4
```

## Upgrade Remotion

```console
npx remotion upgrade
```

## Docs

Get started with Remotion by reading the [fundamentals page](https://www.remotion.dev/docs/the-fundamentals).
