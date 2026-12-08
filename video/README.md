# Films

Product films rendered from HTML: one folder per film, one locale file per
language, shared tools in `tools/`.

```bash
node video/tools/build.mjs landing --locale en     # video/landing/index.html
node video/tools/frames.mjs landing 3.6 26 31.5    # check moments without a render
node video/tools/render.mjs landing --locale en    # output/video/landing/landing-en.mp4
node video/tools/publish.mjs landing --locale en   # public/videos/landing/ (MP4, poster, captions)
```

The workflow, the steps for a new language, and the rules learned from
reviews are in [docs/marketing-video.md](../docs/marketing-video.md).
