<!doctype html>
<html lang="{{lang}}" data-resolution="landscape">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="assets/vendor/gsap.min.js"></script>
    <!-- The app's own compiled stylesheet (taken from the landing), so the UI fragments render as in minddy. -->
    <link rel="stylesheet" href="assets/app.css" />
    <style>
      @font-face { font-family: "Inter"; src: url("assets/fonts/Inter-var.woff2") format("woff2"); font-weight: 100 900; }
      /* Brand guide (docs/brand.md): Inter only, flat pastel surfaces, ink and paper, lavender kept rare. */
      :root {
        --font-inter: "Inter";
        --paper: #f4f5f8;
        --white: #ffffff;
        --ink: #111111;
        --muted: #6b6a74;
        --lavender: #7059c4;
        --sage: #eaf0e5;   --sage-ink: #263c2c;
        --mint: #e0efe8;   --mint-ink: #1e4436;
        --lav: #f0ecf6;    --lav-ink: #433352;
        --peach: #f7ecdf;  --peach-ink: #573e28;
        --sky: #e6edf5;    --sky-ink: #293d56;
        --rose: #f5e7eb;   --rose-ink: #583642;
        --butter: #f3f0da; --butter-ink: #514b28;
        --shadow: 0 30px 70px -30px rgba(17,17,17,0.28), 0 0 0 1px rgba(17,17,17,0.06);
      }
      html, body { margin: 0; width: 1920px; height: 1080px; overflow: hidden; background: var(--paper); }
      #root { position: relative; width: 1920px; height: 1080px; overflow: hidden; font-family: "Inter", sans-serif; color: var(--ink); -webkit-font-smoothing: antialiased; }
      .clip { position: absolute; inset: 0; }
      .v-scene { position: absolute; inset: 0; overflow: hidden; }
      .v-display { font-weight: 500; letter-spacing: -0.055em; line-height: 1.02; }
      svg.v-icon { width: 1em; height: 1em; display: block; }
      .v-word { display: inline-block; opacity: 0; }
      /* Only the timeline moves things: the app's own CSS transitions and animations are off. */
      #root *, #root *::before, #root *::after { transition: none !important; animation: none !important; }
      /* Two states of one slot, stacked, so the timeline can swap them in place. */
      .v-stack { display: inline-grid; align-items: center; justify-items: center; }
      .v-stack > * { grid-area: 1 / 1; }
      /* No keyboard shortcuts in marketing: the composer's key hints stay hidden. */
      #composer .opacity-60 { display: none; }
      /* Typing is a clip that opens with the caret, so a seek lands on the same frame every time. */
      #c-typed { position: relative; display: inline-block; white-space: nowrap; clip-path: inset(0 100% 0 0); }
      #composer p > span.animate-pulse { display: none; }
      #c-caret { position: absolute; left: 0; top: 50%; width: 1px; height: 1.1em; margin-top: -0.55em; background: currentColor; }
      #c-typed-wrap { position: relative; display: inline-block; }
      #inv-typed { white-space: nowrap; clip-path: inset(0 100% 0 0); }
      #members-count .v-n3 { position: absolute; opacity: 0; }
      .v-cursor { position: absolute; left: 0; top: 0; width: 44px; height: 44px; opacity: 0; z-index: 50; transform-origin: 6px 4px; }
      .v-brand { display: block; border-radius: 26%; overflow: hidden; flex: none; }
      .v-brand svg { width: 100%; height: 100%; display: block; }

      /* ---------- 1. Opening ---------- */
      #s-open { background: var(--paper); }
      #headline { position: absolute; left: 0; right: 0; top: 432px; text-align: center; font-size: 88px; }
      #headline .v-row { display: block; }
      #headline .v-row + .v-row { color: var(--muted); }
      .v-frag { position: absolute; width: 470px; border-radius: 28px; padding: 26px 30px 30px; font-size: 25px; line-height: 1.35; opacity: 0; }
      .v-frag .v-src { font-size: 19px; font-weight: 500; opacity: 0.7; margin-bottom: 12px; }
      .v-frag .v-title { font-weight: 600; font-size: 30px; letter-spacing: -0.02em; line-height: 1.15; margin-bottom: 8px; }
      .v-frag .v-write { display: block; }
      .v-w { display: inline-block; }
      .sage { background: var(--sage); color: var(--sage-ink); }
      .lav { background: var(--lav); color: var(--lav-ink); }
      .peach { background: var(--peach); color: var(--peach-ink); }
      .sky { background: var(--sky); color: var(--sky-ink); }
      .rose { background: var(--rose); color: var(--rose-ink); }
      .butter { background: var(--butter); color: var(--butter-ink); }
      .mint { background: var(--mint); color: var(--mint-ink); }
      .v-votes { display: flex; gap: 18px; align-items: center; }
      .v-vote { flex: none; width: 74px; height: 84px; border-radius: 18px; background: rgba(255,255,255,0.7); display: grid; place-items: center; text-align: center; font-weight: 600; font-size: 30px; line-height: 1; }
      .v-vote small { display: block; font-size: 16px; font-weight: 500; margin-top: 4px; }
      .v-mark-text { position: relative; white-space: nowrap; }
      .v-mark-text i { position: absolute; left: -4px; right: -4px; bottom: 2px; height: 0.42em; border-radius: 4px; background: #ffb36b; transform: scaleX(0); transform-origin: left center; z-index: -1; }
      /* The many other places the same knowledge ends up. */
      .v-bit { position: absolute; width: 336px; border-radius: 22px; padding: 20px 24px 22px; opacity: 0; box-shadow: 0 18px 40px -26px rgba(17,17,17,0.3); }
      .v-bit .v-src { font-size: 17px; font-weight: 500; opacity: 0.7; margin-bottom: 6px; }
      .v-bit .v-t { font-size: 24px; font-weight: 600; letter-spacing: -0.02em; line-height: 1.2; }

      /* ---------- 2. One place ---------- */
      #s-one { background: var(--lav); }
      .v-lockup { display: flex; align-items: center; justify-content: center; }
      .v-lockup .v-markbox svg { width: 100%; height: 100%; display: block; }
      .v-lockup .v-name { font-weight: 600; letter-spacing: -0.03em; }
      #one-lockup { position: absolute; left: 0; right: 0; top: 470px; gap: 34px; opacity: 0; }
      #one-lockup .v-markbox { width: 124px; height: 124px; }
      #one-lockup .v-name { font-size: 80px; }
      .v-win { position: absolute; border-radius: 24px; overflow: hidden; background: var(--white); box-shadow: var(--shadow); opacity: 0; transform-origin: 50% 50%; }
      .v-win > .v-shade { position: absolute; inset: 0; background: #433352; opacity: 0; pointer-events: none; z-index: 5; }
      #w-board { left: 150px; top: 200px; width: 1300px; height: 580px; }
      #w-board .v-inner { position: absolute; left: 44px; top: 40px; zoom: 1.0; }
      #w-page { left: 620px; top: 170px; width: 880px; height: 660px; }
      #w-page .v-inner { position: absolute; inset: 0; zoom: 1.3; }
      #w-page .v-inner > div { height: 100%; box-shadow: none; border-radius: 0; }
      #w-db { left: 790px; top: 420px; width: 1010px; height: 470px; }
      #w-db .v-inner { position: absolute; left: 16px; top: 16px; zoom: 1.28; }
      /* The public board, framed on its list: the page's side margins are left out. */
      #w-feedback { left: 340px; top: 140px; width: 1240px; height: 820px; }
      #w-feedback .v-inner { position: absolute; left: 34px; top: 0; zoom: 1.2; width: 1736px; }
      #w-feedback .v-inner > div { width: 1736px; margin-left: -380px; }
      .v-brand-fb { width: 20px; height: 20px; border-radius: 6px; }

      #composer-wrap { position: absolute; left: 422px; top: 300px; width: 1075px; opacity: 0; }
      #composer-wrap > .v-z { zoom: 1.6; width: 672px; }
      #sf-card { position: absolute; left: 576px; top: 300px; width: 768px; opacity: 0; transform-origin: 0 0; }
      #sf-card > .v-z { zoom: 2; width: 384px; position: relative; }
      #sf-card .smart-fill-sweep * { animation: none !important; transition: none !important; }
      /* --e is the line's progress, --h the card's height: the line runs from 28px above the card to 44px below
         it while the card shrinks, and the masks (four times the height, edge at the middle) follow it. */
      #sf-card .smart-fill-sweep { --e: 0; --h: 0; --sf-line: calc(-28px + var(--e) * (var(--h) * 1px + 72px)); height: calc(var(--h) * 1px) !important; }
      #sf-card .smart-fill-sweep-filled, #sf-card .smart-fill-sweep-placeholder { mask-position: 0 calc(var(--sf-line) - var(--h) * 2px); }
      #sf-card .smart-fill-sweep-track { translate: 0 calc(var(--sf-line) - var(--h) * 1px); }
      #sf-card .smart-fill-sweep-blur, #sf-card .smart-fill-sweep-band { opacity: 0; }
      .v-pill-swap { position: absolute; top: 0; right: 0; }
      #rel-link { position: absolute; left: 958px; top: 520px; width: 0; height: 116px; border-left: 4px dotted var(--lavender); opacity: 0; }
      #rel-chip { position: absolute; left: 932px; top: 556px; width: 56px; height: 44px; border-radius: 22px; background: var(--lav); display: grid; place-items: center; color: var(--lavender); opacity: 0; }
      #rel-chip svg { width: 22px; height: 22px; }
      #rel-card { left: 662px; top: 640px; }
      .v-card { position: absolute; width: 595px; opacity: 0; }
      .v-card > .v-z { zoom: 1.55; width: 384px; position: relative; }
      #card-b { left: 1040px; top: 440px; }
      #card-c { left: 1040px; top: 690px; }
      /* An agent at work: who it is, then the one line it is on. */
      .v-agent { position: absolute; left: 170px; width: 720px; border-radius: 28px; background: var(--white); box-shadow: var(--shadow); padding: 24px 34px 30px; opacity: 0; }
      .v-agent .v-who { zoom: 1.7; display: flex; }
      .v-agent .v-who li { list-style: none; }
      .v-agent .v-lines { position: relative; margin-top: 14px; height: 32px; font-family: ui-monospace, "SF Mono", Menlo, monospace; font-size: 23px; line-height: 32px; color: #6b6a74; white-space: nowrap; }
      .v-agent .v-lines > div { position: absolute; left: 0; top: 0; opacity: 0; }
      .v-agent .v-lines .v-done { color: #0f8a5f; }
      .v-agent .v-lines .v-ask { color: var(--ink); }
      #ag-claude { top: 190px; }
      #ag-codex { top: 440px; }
      #ag-cursor { top: 690px; }
      #ag-links { position: absolute; inset: 0; pointer-events: none; }
      #ag-links line { stroke: var(--lavender); stroke-width: 3; stroke-dasharray: 3 12; stroke-linecap: round; opacity: 0; }

      /* ---------- 3. Fast everywhere: the same board on three screens ---------- */
      #s-devices { background: var(--sky); }
      .v-device { position: absolute; overflow: hidden; background: var(--white); box-shadow: var(--shadow); opacity: 0; border-radius: 22px; }
      #dev-desktop { left: 80px; top: 110px; width: 1120px; height: 720px; }
      .v-titlebar { position: relative; height: 50px; display: flex; align-items: center; gap: 9px; padding: 0 20px; border-bottom: 1px solid rgba(17,17,17,0.07); background: #fafafb; }
      .v-titlebar > i { width: 13px; height: 13px; border-radius: 50%; display: block; }
      .v-titlebar .v-ttl { position: absolute; left: 0; right: 0; top: 0; bottom: 0; display: flex; align-items: center; justify-content: center; gap: 10px; font-size: 18px; font-weight: 500; color: var(--muted); }
      .v-titlebar .v-brand { width: 22px; height: 22px; }
      #dev-browser { left: 640px; top: 250px; width: 1040px; height: 700px; }
      .v-bar { height: 58px; display: flex; align-items: center; gap: 9px; padding: 0 20px; background: #eef0f4; }
      .v-bar > i { width: 12px; height: 12px; border-radius: 50%; background: rgba(17,17,17,0.16); display: block; }
      .v-urlbar { margin-left: 18px; flex: 1; height: 36px; border-radius: 18px; background: var(--white); font-size: 19px; color: var(--muted); display: flex; align-items: center; padding: 0 18px; }
      .v-device .v-inner { position: absolute; zoom: 1.2; }
      #dev-desktop .v-inner { left: 26.67px; top: 66.67px; }
      #dev-browser .v-inner { left: 26.67px; top: 66.67px; }
      /* An iPhone drawn to scale (iPhone 17 Pro: 402 × 874 points), its screen the app's real mobile layout. */
      #dev-phone { position: absolute; left: 1420px; top: 48px; width: 462px; height: 972px; border-radius: 74px; background: #1c1c1e; padding: 14px; box-sizing: border-box; opacity: 0;
        box-shadow: inset 0 0 0 2px #48484a, 0 0 0 2px #a1a1a6, 0 40px 80px -30px rgba(17,17,17,0.45); }
      #dev-phone .v-side { position: absolute; width: 5px; border-radius: 3px; background: #8e8e93; }
      #dev-phone .v-side.l { left: -6px; }
      #dev-phone .v-side.r { right: -6px; }
      .v-screen { position: relative; width: 434px; height: 944px; border-radius: 60px; overflow: hidden; background: #fff; }
      .v-screen .v-app { position: absolute; inset: 0; zoom: 1.08; width: 402px; height: 874px; }
      .v-sb { position: absolute; left: 0; right: 0; top: 0; height: 54px; display: flex; align-items: center; justify-content: space-between; padding: 6px 30px 0 46px; box-sizing: border-box; font-size: 17px; font-weight: 600; letter-spacing: -0.01em; }
      .v-sb .v-sicons { display: flex; gap: 6px; align-items: center; }
      .v-island { position: absolute; left: 149px; top: 12px; width: 136px; height: 40px; border-radius: 20px; background: #000; }
      .v-home { position: absolute; left: 145px; bottom: 9px; width: 144px; height: 5px; border-radius: 3px; background: #111; }
      .v-mhead { position: absolute; left: 0; right: 0; top: 58px; height: 50px; display: flex; align-items: center; justify-content: space-between; padding: 0 16px 0 12px; }
      .v-all { display: inline-flex; align-items: center; gap: 6px; height: 40px; padding: 0 16px 0 18px; border-radius: 999px; background: #f2f3f6; font-size: 15px; font-weight: 500; }
      .v-all svg { width: 16px; height: 16px; }
      .v-micons { display: flex; gap: 24px; color: #3a3a40; }
      .v-micon { width: 22px; height: 22px; display: block; }
      .v-cols { position: absolute; left: 0; top: 118px; display: flex; width: 1206px; }
      .v-col { width: 402px; padding: 0 12px; box-sizing: border-box; }
      .v-nav { position: absolute; left: 0; right: 0; bottom: 30px; display: flex; justify-content: center; }

      /* ---------- 4. minddy Cloud ---------- */
      #s-cloud { background: var(--mint); color: var(--mint-ink); }
      #cloud-label { position: absolute; left: 0; right: 0; top: 96px; text-align: center; font-size: 76px; }
      #members { position: absolute; left: 400px; top: 228px; width: 1120px; border-radius: 34px; background: var(--white); box-shadow: var(--shadow); padding: 34px 40px 22px; color: var(--ink); opacity: 0; transform-origin: 50% 0; }
      .v-ws { display: flex; align-items: center; gap: 16px; font-size: 32px; font-weight: 600; letter-spacing: -0.03em; }
      .v-ws .v-brand { width: 40px; height: 40px; }
      .v-ready { margin-left: auto; display: flex; align-items: center; gap: 8px; font-size: 21px; font-weight: 500; letter-spacing: 0; color: #0f7a52; background: #e3f4ec; border-radius: 999px; padding: 8px 18px 8px 14px; opacity: 0; }
      .v-ready svg { width: 22px; height: 22px; }
      .v-sub { margin: 30px 0 14px; font-size: 22px; font-weight: 500; }
      .v-invite { display: flex; align-items: center; gap: 14px; }
      .v-field { flex: 1; height: 64px; border-radius: 32px; background: #f2f3f6; display: flex; align-items: center; padding: 0 26px; font-size: 23px; position: relative; }
      .v-field .v-ph { color: #8a8a93; position: absolute; left: 26px; }
      .v-select { height: 64px; border-radius: 32px; background: #f2f3f6; display: flex; align-items: center; gap: 12px; padding: 0 22px 0 26px; font-size: 23px; }
      .v-select svg, .v-btn svg { width: 22px; height: 22px; }
      .v-btn { height: 64px; border-radius: 32px; background: var(--lavender); color: var(--white); display: flex; align-items: center; gap: 10px; padding: 0 30px 0 24px; font-size: 23px; font-weight: 500; }
      .v-list { margin-top: 8px; }
      .v-member { display: flex; align-items: center; gap: 20px; height: 92px; border-top: 1px solid rgba(17,17,17,0.07); }
      .v-member:first-child { border-top: 0; }
      .v-member img { width: 54px !important; height: 54px !important; }
      .v-member .v-n { font-size: 23px; font-weight: 500; }
      .v-member .v-e { font-size: 18px; color: var(--muted); margin-top: 2px; }
      .v-role { margin-left: auto; font-size: 19px; font-weight: 500; border-radius: 999px; padding: 7px 16px; }
      .v-role.owner { color: #6d28d9; background: #f3eefe; }
      .v-role.member { color: #1d4ed8; background: #eaf1fe; }
      .v-new { opacity: 0; }
      .v-tile { position: absolute; width: 360px; height: 230px; border-radius: 28px; background: var(--white); display: flex; flex-direction: column; justify-content: space-between; padding: 34px 36px; opacity: 0; box-sizing: border-box; }
      .v-tile .v-ic { font-size: 58px; position: relative; width: 58px; height: 58px; }
      .v-tile .v-label { font-size: 36px; font-weight: 500; letter-spacing: -0.03em; }
      #t-servers { left: 330px; top: 660px; }
      #t-backups { left: 780px; top: 660px; }
      #t-updates { left: 1230px; top: 660px; }

      /* ---------- 5. Open source ---------- */
      #s-open-source { background: var(--peach); color: var(--peach-ink); }
      #os-label { position: absolute; left: 0; right: 0; top: 230px; text-align: center; font-size: 76px; opacity: 0; }
      #os-license { position: absolute; left: 0; right: 0; top: 330px; text-align: center; font-size: 32px; font-weight: 500; opacity: 0; }
      #t-data { left: 500px; top: 520px; }
      #t-own { left: 1060px; top: 520px; }
      #t-data .v-ic svg { position: absolute; left: 0; top: 0; width: 58px; height: 58px; }
      /* The export icon's arrow leaves its tray and becomes the arrow between the two tiles. */
      #fly-arrow { position: absolute; left: 536px; top: 554px; width: 58px; height: 58px; transform-origin: 50% 50%; z-index: 4; color: var(--peach-ink); }
      #fly-arrow svg { width: 100%; height: 100%; display: block; }

      /* ---------- 6. End card ---------- */
      #s-end { background: var(--lav); }
      #end-lockup { position: absolute; left: 0; right: 0; top: 214px; gap: 30px; opacity: 0; }
      #end-lockup .v-markbox { width: 112px; height: 112px; }
      #end-lockup .v-name { font-size: 76px; }
      #end-line { position: absolute; left: 0; right: 0; top: 432px; text-align: center; font-size: 66px; color: var(--lav-ink); }
      .v-mini { position: absolute; left: 810px; top: 190px; width: 300px; height: 180px; border-radius: 24px; padding: 20px 24px; opacity: 0; box-sizing: border-box; box-shadow: 0 24px 50px -28px rgba(17,17,17,0.25); }
      .v-mini .v-src { font-size: 14px; font-weight: 500; opacity: 0.7; margin-bottom: 8px; }
      .v-mini .v-title { font-size: 22px; font-weight: 600; letter-spacing: -0.02em; line-height: 1.15; }
      #cta { position: absolute; left: 0; right: 0; top: 620px; display: flex; justify-content: center; align-items: center; gap: 28px; opacity: 0; }
      #cta .v-button { background: var(--lavender); color: #fff; font-size: 34px; font-weight: 500; padding: 22px 46px; border-radius: 999px; }
      #cta .v-url { font-size: 34px; font-weight: 500; color: var(--muted); }
    </style>
  </head>
  <body class="MOT0tq_variable">
    <div id="root" data-composition-id="main" data-start="0" data-duration="{{duration}}" data-width="1920" data-height="1080">

      <!-- 1. Opening: what the team knows, written in many places -->
      <div id="s-open" class="v-scene clip" {{scene:open}} data-track-index="0">
        <h1 id="headline" class="v-display">
          <span class="v-row">{{words:headline.0}}</span>
          <span class="v-row">{{words:headline.1}}</span>
        </h1>
        <div class="v-frag sage" id="f-doc" style="left: 150px; top: 130px;">
          <div class="v-src" data-layout-ignore>{{t:doc.src}}</div>
          <div class="v-title v-write">{{t:doc.title}}</div>
          <div class="v-write">{{t:doc.body}}</div>
        </div>
        <div class="v-frag lav" id="f-feedback" style="left: 725px; top: 100px;">
          <div class="v-src" data-layout-ignore>{{t:request.src}}</div>
          <div class="v-votes">
            <div class="v-vote">11<small data-layout-ignore>{{t:request.votes}}</small></div>
            <div><div class="v-title v-write">{{t:request.title}}</div><div class="v-write">{{t:request.body}}</div></div>
          </div>
        </div>
        <div class="v-frag peach" id="f-chat" style="left: 1300px; top: 150px;">
          <div class="v-src" data-layout-ignore>{{t:chat.src}}</div>
          <div class="v-title v-write">{{t:chat.title}}</div>
        </div>
        <div id="bits"></div>
      </div>

      <!-- 2. One place: issues, pages, databases, the public board; Smart Fill; coding agents -->
      <div id="s-one" class="v-scene clip" {{scene:one}} data-track-index="1">
        <div id="one-lockup" class="v-lockup"><div class="v-markbox">{{icon:mark}}</div><div class="v-name">minddy</div></div>

        <div id="w-board" class="v-win"><div class="v-inner">{{ui:board}}</div><div class="v-shade"></div></div>
        <div id="w-page" class="v-win"><div class="v-inner">{{ui:page}}</div><div class="v-shade"></div></div>
        <div id="w-db" class="v-win"><div class="v-inner">{{ui:database}}</div><div class="v-shade"></div></div>
        <div id="w-feedback" class="v-win"><div class="v-inner">{{ui:feedback}}</div><div class="v-shade"></div></div>
        <svg id="vote-cursor" class="v-cursor" viewBox="0 0 32 32"><path d="M7 4 L7 26 L12.6 20.6 L16.6 29.4 L20.4 27.8 L16.4 19.2 L24 19.2 Z" fill="#111" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" /></svg>

        <div id="composer-wrap"><div class="v-z">{{ui:composer}}</div></div>

        <svg id="ag-links" width="1920" height="1080" viewBox="0 0 1920 1080">
          <line id="link-claude" x1="900" y1="270" x2="1030" y2="270" />
          <line id="link-codex" x1="900" y1="520" x2="1030" y2="520" />
          <line id="link-cursor" x1="900" y1="770" x2="1030" y2="770" />
        </svg>
        <div class="v-agent" id="ag-claude">
          <div class="v-who">{{ui:logo-claude-code}}</div>
          <div class="v-lines">
            <div class="v-ask">{{t:agents.claude.0}}</div>
            <div><span class="v-dot">●</span> {{t:agents.claude.1}}</div>
            <div class="v-done">{{t:agents.claude.2}}</div>
          </div>
        </div>
        <div class="v-agent" id="ag-codex">
          <div class="v-who">{{ui:logo-codex}}</div>
          <div class="v-lines">
            <div class="v-ask">{{t:agents.codex.0}}</div>
            <div><span class="v-dot">●</span> {{t:agents.codex.1}}</div>
            <div class="v-done">{{t:agents.codex.2}}</div>
          </div>
        </div>
        <div class="v-agent" id="ag-cursor">
          <div class="v-who">{{ui:logo-cursor}}</div>
          <div class="v-lines">
            <div class="v-ask">{{t:agents.cursor.0}}</div>
            <div><span class="v-dot">●</span> {{t:agents.cursor.1}}</div>
            <div class="v-done">{{t:agents.cursor.2}}</div>
          </div>
        </div>

        <div id="rel-link"></div>
        <div id="rel-chip">{{icon:link}}</div>
        <div class="v-card" id="rel-card"><div class="v-z"></div></div>
        <div id="sf-card"><div class="v-z">
          {{ui:sweep}}
          <div class="v-pill-swap" id="pill-fill">{{ui:pill-smartfill}}</div>
        </div></div>
        <div class="v-card" id="card-b"><div class="v-z"></div></div>
        <div class="v-card" id="card-c"><div class="v-z"></div></div>

        <svg id="cursor" class="v-cursor" viewBox="0 0 32 32"><path d="M7 4 L7 26 L12.6 20.6 L16.6 29.4 L20.4 27.8 L16.4 19.2 L24 19.2 Z" fill="#111" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" /></svg>
      </div>

      <!-- 3. Fast everywhere: one board on the desktop app, in the browser, on a phone -->
      <div id="s-devices" class="v-scene clip" {{scene:devices}} data-track-index="2">
        <div id="dev-desktop" class="v-device">
          <div class="v-titlebar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><div class="v-ttl"><span class="v-brand">{{icon:sorbet}}</span>Sorbet</div></div>
          <div class="v-inner" id="desk-board"></div>
        </div>
        <div id="dev-browser" class="v-device">
          <div class="v-bar"><i></i><i></i><i></i><div class="v-urlbar">minddy.app</div></div>
          <div class="v-inner" id="browser-board"></div>
        </div>
        <div id="dev-phone">
          <i class="v-side l" style="top: 196px; height: 38px;"></i>
          <i class="v-side l" style="top: 262px; height: 70px;"></i>
          <i class="v-side l" style="top: 348px; height: 70px;"></i>
          <i class="v-side r" style="top: 290px; height: 110px;"></i>
          <div class="v-screen">
            <div class="v-app">
              <div class="v-sb"><span>9:41</span><span class="v-sicons">
                <svg width="19" height="12" viewBox="0 0 19 12"><rect x="0" y="8" width="3.2" height="4" rx="1" fill="#111"/><rect x="5" y="5.5" width="3.2" height="6.5" rx="1" fill="#111"/><rect x="10" y="3" width="3.2" height="9" rx="1" fill="#111"/><rect x="15" y="0" width="3.2" height="12" rx="1" fill="#111"/></svg>
                <svg width="17" height="12" viewBox="0 0 17 12"><path d="M8.5 2.6c2.3 0 4.4.9 6 2.4l1.2-1.2A10.1 10.1 0 0 0 8.5.9 10.1 10.1 0 0 0 1.3 3.8L2.5 5a8.4 8.4 0 0 1 6-2.4Zm0 3.4c1.4 0 2.6.5 3.6 1.4l1.2-1.2a6.8 6.8 0 0 0-9.6 0l1.2 1.2c1-.9 2.2-1.4 3.6-1.4Zm0 3.3c.5 0 1 .2 1.3.5L8.5 11.1 7.2 9.8c.3-.3.8-.5 1.3-.5Z" fill="#111"/></svg>
                <svg width="27" height="13" viewBox="0 0 27 13"><rect x="0.5" y="0.5" width="23" height="12" rx="3.8" stroke="#111" stroke-opacity="0.4" fill="none"/><rect x="2" y="2" width="20" height="9" rx="2.5" fill="#111"/><path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill="#111" fill-opacity="0.45"/></svg>
              </span></div>
              {{ui:mobile-head}}
              <div class="v-cols" id="phone-cols"></div>
              <div class="v-nav">{{ui:mobile-nav}}</div>
            </div>
            <div class="v-island"></div>
            <div class="v-home"></div>
          </div>
        </div>
      </div>

      <!-- 4. minddy Cloud -->
      <div id="s-cloud" class="v-scene clip" {{scene:cloud}} data-track-index="3">
        <div id="cloud-label" class="v-display">{{t:cloud.label}}</div>
        <div id="members">
          <div class="v-ws"><span class="v-brand">{{icon:sorbet}}</span>Sorbet<div class="v-ready" id="ready">{{icon:check}}{{t:cloud.ready}}</div></div>
          <div class="v-sub">{{t:cloud.invitePeople}}</div>
          <div class="v-invite">
            <div class="v-field"><span class="v-ph" id="inv-ph">{{t:cloud.placeholder}}</span><span id="inv-typed">tom@sorbet.app, alice@sorbet.app</span></div>
            <div class="v-select">{{t:cloud.member}} {{icon:chevron}}</div>
            <div class="v-btn" id="inv-btn">{{icon:user-add}}{{t:cloud.invite}}</div>
          </div>
          <div class="v-sub" id="members-count" style="position: relative;"><span class="v-n1">{{t:cloud.members1}}</span><span class="v-n3" style="left: 0;">{{t:cloud.members3}}</span></div>
          <div class="v-list">
            <div class="v-member"><span id="av-camille"></span><div><div class="v-n">Camille Roy</div><div class="v-e">camille@sorbet.app</div></div><span class="v-role owner">{{t:cloud.owner}}</span></div>
            <div class="v-member v-new" id="m-tom"><span id="av-tom"></span><div><div class="v-n">Tom Martin</div><div class="v-e">tom@sorbet.app</div></div><span class="v-role member">{{t:cloud.member}}</span></div>
            <div class="v-member v-new" id="m-alice"><span id="av-alice"></span><div><div class="v-n">Alice Moreau</div><div class="v-e">alice@sorbet.app</div></div><span class="v-role member">{{t:cloud.member}}</span></div>
          </div>
        </div>
        <div class="v-tile" id="t-servers"><div class="v-ic">{{icon:servers}}</div><div class="v-label">{{t:cloud.servers}}</div></div>
        <div class="v-tile" id="t-backups"><div class="v-ic">{{icon:backups}}</div><div class="v-label">{{t:cloud.backups}}</div></div>
        <div class="v-tile" id="t-updates"><div class="v-ic">{{icon:updates}}</div><div class="v-label">{{t:cloud.updates}}</div></div>
        <svg id="cloud-cursor" class="v-cursor" viewBox="0 0 32 32"><path d="M7 4 L7 26 L12.6 20.6 L16.6 29.4 L20.4 27.8 L16.4 19.2 L24 19.2 Z" fill="#111" stroke="#fff" stroke-width="1.8" stroke-linejoin="round" /></svg>
      </div>

      <!-- 5. Open source -->
      <div id="s-open-source" class="v-scene clip" {{scene:openSource}} data-track-index="4">
        <div id="os-label" class="v-display">{{t:openSource.label}}</div>
        <div id="os-license">GNU AGPL v3.0</div>
        <div class="v-tile" id="t-data"><div class="v-ic" id="data-ic">
          <svg viewBox="0 0 24 24" fill="none"><path d="M2.99969 17.0002C2.99969 17.9302 2.99969 18.3952 3.10192 18.7767C3.37932 19.8119 4.18796 20.6206 5.22324 20.898C5.60474 21.0002 6.06972 21.0002 6.99969 21.0002L16.9997 21.0002C17.9297 21.0002 18.3947 21.0002 18.7762 20.898C19.8114 20.6206 20.6201 19.8119 20.8975 18.7767C20.9997 18.3952 20.9997 17.9302 20.9997 17.0002" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
        </div><div class="v-label">{{t:openSource.data}}</div></div>
        <div class="v-tile" id="t-own"><div class="v-ic">{{icon:servers}}</div><div class="v-label">{{t:openSource.own}}</div></div>
        <div id="fly-arrow"><svg viewBox="0 0 24 24" fill="none"><path d="M16.4998 11.5002C16.4998 11.5002 13.1856 16.0002 11.9997 16.0002C10.8139 16.0002 7.49976 11.5002 7.49976 11.5002M11.9997 15.0002V3.00016" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></div>
      </div>

      <!-- 6. End card -->
      <div id="s-end" class="v-scene clip" {{scene:end}} data-track-index="5">
        <div class="v-mini {{t:minis.0.0}}" id="m1"><div class="v-src">{{t:minis.0.1}}</div><div class="v-title">{{t:minis.0.2}}</div></div>
        <div class="v-mini {{t:minis.1.0}}" id="m2"><div class="v-src">{{t:minis.1.1}}</div><div class="v-title">{{t:minis.1.2}}</div></div>
        <div class="v-mini {{t:minis.2.0}}" id="m3"><div class="v-src">{{t:minis.2.1}}</div><div class="v-title">{{t:minis.2.2}}</div></div>
        <div class="v-mini {{t:minis.3.0}}" id="m4"><div class="v-src">{{t:minis.3.1}}</div><div class="v-title">{{t:minis.3.2}}</div></div>
        <div class="v-mini {{t:minis.4.0}}" id="m5"><div class="v-src">{{t:minis.4.1}}</div><div class="v-title">{{t:minis.4.2}}</div></div>
        <div class="v-mini {{t:minis.5.0}}" id="m6"><div class="v-src">{{t:minis.5.1}}</div><div class="v-title">{{t:minis.5.2}}</div></div>
        <div id="end-lockup" class="v-lockup"><div class="v-markbox">{{icon:mark}}</div><div class="v-name">minddy</div></div>
        <div id="end-line" class="v-display">{{words:endLine}}</div>
        <div id="cta"><div class="v-button">{{t:cta}}</div><div class="v-url">minddy.app</div></div>
      </div>

      <audio id="vo" src="assets/audio/{{lang}}/vo.mp3" data-start="0" data-duration="{{voiceDuration}}" data-volume="1" data-track-index="10"></audio>
      <audio id="music" src="assets/audio/music.mp3" data-start="0" data-duration="{{duration}}" data-volume="0.2" data-fade-in="1.5" data-fade-out="3" data-track-index="11"></audio>
    </div>

    <!-- Hidden sources the script clones into the scenes. -->
    <template id="tpl-board">{{ui:board}}</template>
    <template id="tpl-sorbet">{{icon:sorbet}}</template>
    <template id="tpl-plan">{{icon:task-done}}</template>
    <template id="tpl-link">{{icon:link}}</template>
    <template id="tpl-avatar-camille">{{ui:avatar-camille}}</template>
    <template id="tpl-avatar-tom">{{ui:avatar-tom}}</template>
    <template id="tpl-avatar-alice">{{ui:avatar-alice}}</template>

    <script>
      window.__timelines = window.__timelines || {};
      const tl = gsap.timeline({ paused: true });
      const OUT = "power2.out", IN_OUT = "power2.inOut";
      const $ = (sel, root) => (root || document).querySelector(sel);
      const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

      // Voice-over cues in seconds (locales/<lang>.json): word timings of the recording, see docs/marketing-video.md.
      const VO = {{json:cues}};
      // Scene starts and the moments that follow no word.
      const SCENES = {{json:scenes}};
      const MARK = {{json:marks}};
      const TEXT = {{json:text}};

      // ---- Shared pieces ----
      const clone = (id) => $(id).content.cloneNode(true);
      const brand = (cls) => { const s = document.createElement("span"); s.className = "v-brand " + (cls || ""); s.appendChild(clone("#tpl-sorbet")); return s; };
      ["camille", "tom", "alice"].forEach((k) => $("#av-" + k).appendChild(clone("#tpl-avatar-" + k)));
      const boardCards = $$("#w-board [data-card-surface]").map((s) => s.parentElement);
      const cardOf = (key) => boardCards.find((c) => c.textContent.includes(key));
      const statusIcon = (label) => $(`#w-board [aria-label="${label}"]`).cloneNode(true);
      /** The pull request chip of a board card, renumbered. */
      const prChip = (fromKey, number) => {
        const n = $$("span.tabular-nums", cardOf(fromKey)).find((s) => s.textContent.startsWith("#"));
        const chip = n.parentElement.parentElement.cloneNode(true);
        $("span.tabular-nums", chip).textContent = "#" + number;
        return chip;
      };
      const removePr = (card) => { const n = $$("span.tabular-nums", card).find((s) => s.textContent.startsWith("#")); if (n) n.parentElement.parentElement.remove(); };
      const headLeft = (card) => $("span.font-mono", card);
      const headRight = (card) => $("div.h-6 > span:last-child", card);
      /** Puts `next` in the same slot as `el`, hidden, for the timeline to swap in. */
      function slot(el, next) {
        const wrap = document.createElement("span");
        wrap.className = "v-stack";
        el.replaceWith(wrap);
        wrap.append(el, next);
        gsap.set(next, { opacity: 0 });
        return [el, next];
      }
      function swap([from, to], at) {
        tl.to(from, { opacity: 0, scale: 0.6, duration: 0.18, ease: "power1.in" }, at);
        tl.fromTo(to, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.32, ease: "back.out(2.4)" }, at + 0.1);
      }
      /** Something that pops into its place. */
      function pop(el, at) { tl.fromTo(el, { opacity: 0, scale: 0.5 }, { opacity: 1, scale: 1, duration: 0.32, ease: "back.out(2.4)" }, at); }
      function rise(sel, at, opts) {
        tl.fromTo(sel, { opacity: 0, y: 36 }, Object.assign({ opacity: 1, y: 0, duration: 0.7, ease: OUT }, opts || {}), at);
      }
      /** Words that appear as the voice says them: the fade starts a little ahead, so each word reads on its first syllable. */
      function words(sel, times) {
        $$(sel).forEach((w, i) => tl.fromTo(w, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.3, ease: OUT }, times[i] - 0.15));
      }
      /** A soft change of scene: the new one comes in out of focus while the old one blurs away, each from its own side. */
      function transition(kind, from, to, at) {
        const moves = {
          zoom: [{ scale: 0.94 }, { scale: 1.06 }],
          rise: [{ y: 150 }, { y: -90 }],
          side: [{ x: -220 }, { x: 170 }],
          soft: [{ scale: 1.03 }, { scale: 0.985 }],
        }[kind];
        tl.fromTo(to, Object.assign({ opacity: 0, filter: "blur(28px)" }, moves[0]), { opacity: 1, filter: "blur(0px)", x: 0, y: 0, scale: 1, duration: 1.0, ease: IN_OUT }, at);
        tl.fromTo(from, { opacity: 1, filter: "blur(0px)" }, Object.assign({ opacity: 0, filter: "blur(18px)", duration: 1.0, ease: IN_OUT }, moves[1]), at);
      }

      /** Wraps every word of an element's .v-write lines in its own span, keeping inner markup. */
      function splitWords(root) {
        const out = [];
        const walk = (node) => Array.from(node.childNodes).forEach((n) => {
          if (n.nodeType === 3) {
            const frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach((p) => {
              if (!p) return;
              if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
              const w = document.createElement("span");
              w.className = "v-w";
              w.textContent = p;
              frag.appendChild(w);
              out.push(w);
            });
            n.replaceWith(frag);
          } else if (n.nodeType === 1 && n.tagName !== "I") walk(n);
        });
        $$(".v-write", root).forEach(walk);
        return out;
      }

      // ---- Measured once, before any tween: where each cursor clicks, how long the typed texts are ----
      // The public board carries the team's own logo, and its header is pulled in to the list's column first,
      // since both change the board's layout.
      const fbAvatar = $("#w-feedback h1 > span:first-child");
      if (fbAvatar) fbAvatar.replaceWith(brand("v-brand-fb"));
      let fbHead = $("#w-feedback h1");
      while (fbHead && fbHead.parentElement && fbHead.getBoundingClientRect().width < 1800) fbHead = fbHead.parentElement;
      if (fbHead) {
        // The window shows the page from 380 CSS px; the right group ends as far from the edge as the logo starts.
        fbHead.style.paddingLeft = "380px";
        fbHead.style.paddingRight = "391px";
        const nav = $("nav", fbHead);
        if (nav) { nav.style.order = "0"; nav.style.width = "auto"; nav.style.flex = "none"; }
        const nameBlock = fbHead.firstElementChild;
        if (nameBlock) nameBlock.style.flex = "none";
      }
      const voteButton = $$("#w-feedback button").find((b) => b.textContent.trim() === "24");
      // Where each cursor clicks, how long the typed texts are, how tall the Smart Fill card is before and after:
      // measured by video/tools/measure.mjs once the fonts are in (window.__measure below), kept in the locale.
      const { vote: VOTE, create: CREATE, invite: INVITE, typed: TYPED, invited: INVITED, sweep: SWEEP } = {{json:layout}};

      // ---------- 1. Opening ----------
      words("#headline .v-row:first-child .v-word", VO.row1);
      words("#headline .v-row:last-child .v-word", VO.row2);
      tl.to("#headline", { opacity: 0, y: -24, duration: 0.5, ease: "power2.in" }, MARK.headlineOut);
      const frags = ["#f-doc", "#f-feedback", "#f-chat"];
      const fragAt = [VO.why, VO.asked, VO.promised];
      frags.forEach((sel, i) => {
        const at = fragAt[i] - 0.1;
        tl.fromTo(sel, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6, ease: OUT }, at);
        tl.fromTo(splitWords($(sel)), { opacity: 0, y: 10, filter: "blur(6px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.45, stagger: 0.07, ease: OUT }, at + 0.2);
      });
      // The first three are said one at a time: the one being said stays bright.
      tl.to("#f-doc", { opacity: 0.45, duration: 0.4 }, VO.asked - 0.1);
      tl.to(["#f-doc", "#f-feedback"], { opacity: 0.45, duration: 0.4 }, VO.promised - 0.1);
      tl.to("#acme-mark", { scaleX: 1, duration: 0.45, ease: OUT }, VO.whom + 0.25);
      tl.to(frags, { opacity: 1, duration: 0.5 }, VO.usually);
      // "Usually, in a handful of tools": the rest of it shows up everywhere below,
      // left and right in turn, from the edges in, until the space is full.
      const BITS = TEXT.bits;
      // A checkerboard of eight, shown left and right in turn; each one appears where it stays.
      const COLS = [56, 422, 792, 1162, 1528], ROWS = [425, 640, 855];
      const ORDER = [[0, 0], [0, 4], [1, 1], [1, 3], [2, 0], [2, 4], [0, 2], [2, 2]];
      const TILT = [-4, 3.5, 2.5, -3, -2, 4, 3, -2.5];
      const NUDGE = [[-10, 14], [12, -8], [8, -12], [-14, 6], [-6, 10], [10, 12], [0, -16], [-8, 8]];
      const bits = ORDER.map(([r, c], i) => {
        const [tone, src, text] = BITS[i];
        const el = document.createElement("div");
        el.className = "v-bit " + tone;
        el.style.left = COLS[c] + NUDGE[i][0] + "px";
        el.style.top = ROWS[r] + NUDGE[i][1] + "px";
        el.innerHTML = `<div class="v-src">${src}</div><div class="v-t">${text}</div>`;
        $("#bits").appendChild(el);
        gsap.set(el, { rotation: TILT[i], transformOrigin: "50% 50%" });
        tl.fromTo(el, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: 0.4, ease: OUT }, VO.handful - 0.05 + i * 0.24);
        return el;
      });
      // Everything gathers in the middle, where minddy appears.
      [...frags.map((s) => $(s)), ...bits].forEach((el, i) => {
        const dx = 960 - (el.offsetLeft + el.offsetWidth / 2);
        const dy = 540 - (el.offsetTop + el.offsetHeight / 2);
        tl.to(el, { x: dx, y: dy, scale: 0.2, rotation: 0, opacity: 0, duration: 0.85, ease: "power3.in" }, MARK.gather + (i % 6) * 0.03);
      });

      // ---------- 2. One place ----------
      tl.fromTo("#s-one", { clipPath: "circle(0% at 50% 50%)" }, { clipPath: "circle(75% at 50% 50%)", duration: 1.0, ease: IN_OUT }, MARK.reveal);
      tl.fromTo("#one-lockup", { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.6, ease: OUT }, VO.minddy - 0.05);
      tl.to("#one-lockup", { opacity: 0, y: -50, duration: 0.45, ease: "power2.in" }, VO.issues - 0.45);
      // Each part arrives as it is named and lays itself over the ones before, like a deck.
      const deck = ["#w-board", "#w-page", "#w-db", "#w-feedback"];
      const deckAt = [VO.issues, VO.pages, VO.databases, VO.publicBoard];
      deck.forEach((sel, k) => {
        const at = deckAt[k] - 0.15;
        tl.fromTo(sel, { opacity: 0, y: 90, scale: 0.98 }, { opacity: 1, y: 0, scale: 1, duration: 0.6, ease: "power3.out" }, at);
        for (let i = 0; i < k; i++) {
          const d = k - i;
          tl.to(deck[i], { x: -44 * d, y: -30 * d, scale: 1 - 0.035 * d, duration: 0.6, ease: "power3.out" }, at);
          tl.to(deck[i] + " .v-shade", { opacity: Math.min(0.04 * d, 0.12), duration: 0.6 }, at);
        }
      });
      // "...where your users vote": a visitor votes for the top request.
      const voted = voteButton.cloneNode(true);
      voted.className = voted.className.replace("bg-control text-foreground", "border-primary/50 bg-primary/10 text-primary");
      voted.lastChild.textContent = "25";
      const votePair = slot(voteButton, voted);
      tl.fromTo("#vote-cursor", { opacity: 0, x: 1700, y: 900 }, { opacity: 1, x: 1700, y: 900, duration: 0.15 }, VO.vote - 0.95);
      tl.to("#vote-cursor", { x: VOTE.x, y: VOTE.y, duration: 0.6, ease: IN_OUT }, VO.vote - 0.85);
      tl.to("#vote-cursor", { scale: 0.82, duration: 0.08, yoyo: true, repeat: 1 }, VO.vote - 0.2);
      swap(votePair, VO.vote - 0.15);
      tl.to("#vote-cursor", { opacity: 0, duration: 0.3 }, VO.vote + 0.5);
      tl.to(deck.slice().reverse(), { opacity: 0, y: "+=80", duration: 0.45, stagger: 0.04, ease: "power2.in" }, VO.create - 0.55);

      // "To create an issue, just describe it": the composer, the description, a click on Create.
      tl.fromTo("#composer-wrap", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.45, ease: OUT }, VO.create - 0.15);
      tl.to("#c-typed", { clipPath: "inset(0 0% 0 0)", duration: 1.0, ease: `steps(${TYPED.chars})` }, VO.describe);
      tl.fromTo("#c-caret", { x: 0 }, { x: TYPED.width, duration: 1.0, ease: `steps(${TYPED.chars})` }, VO.describe);
      tl.fromTo("#cursor", { opacity: 0, x: 1640, y: 1010 }, { opacity: 1, x: 1640, y: 1010, duration: 0.15 }, VO.smartFill - 0.6);
      tl.to("#cursor", { x: CREATE.x, y: CREATE.y, duration: 0.5, ease: IN_OUT }, VO.smartFill - 0.5);
      tl.to("#cursor", { scale: 0.82, duration: 0.08, yoyo: true, repeat: 1, ease: "power1.inOut" }, VO.smartFill + 0.02);
      tl.to("#composer [data-slot='button-group'], #c-create", { scale: 0.95, duration: 0.08, yoyo: true, repeat: 1, ease: "power1.inOut" }, VO.smartFill + 0.02);
      tl.to("#composer-wrap", { opacity: 0, scale: 0.97, duration: 0.3, ease: "power2.in" }, VO.smartFill + 0.22);
      tl.to("#cursor", { opacity: 0, duration: 0.25 }, VO.smartFill + 0.3);
      tl.fromTo("#sf-card", { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.3, ease: OUT }, VO.smartFill + 0.4);
      // "Smart Fill writes the title, sets its priority and categories": the app's sweep (app/globals.css,
      // smart-fill-*), replayed frame by frame. The band reveals the title; the properties then land one by one.
      const SF = "#sf-card .smart-fill-sweep";
      const sweep = $(SF);
      const [H, HF] = SWEEP; // the card's height in CSS pixels before and after the fill
      // As in the app, the card shrinks while the line passes (height 1125 ms beside the 1320 ms sweep).
      tl.fromTo(sweep, { "--e": 0 }, { "--e": 1, duration: 1.32, ease: IN_OUT }, VO.writes - 0.1);
      tl.fromTo(sweep, { "--h": H }, { "--h": HF, duration: 1.125, ease: IN_OUT }, VO.writes - 0.1);
      tl.fromTo(SF + "-placeholder", { filter: "blur(0px)", opacity: 1 }, { filter: "blur(4px)", opacity: 0.5, duration: 1.32, ease: IN_OUT }, VO.writes - 0.1);
      tl.to(SF + "-blur", { opacity: 1, duration: 0.12, ease: "none" }, VO.writes - 0.1);
      tl.to(SF + "-band", { opacity: 0.55, duration: 0.12, ease: "none" }, VO.writes - 0.1);
      tl.to([SF + "-blur", SF + "-band"], { opacity: 0, duration: 0.42, ease: "none" }, VO.writes - 0.1 + 1.08);
      tl.to(SF + "-placeholder", { opacity: 0, duration: 0.15 }, VO.writes + 1.07);
      // The filled face first shows the empty properties, then each value lands as it is named.
      const filledRow = $(SF + "-filled div.justify-between.pt-0\\.5");
      const emptyRow = $(SF + "-placeholder div.justify-between.pt-0\\.5");
      const props = [1, 2, 3].map((i) => slot(filledRow.children[i], emptyRow.children[i].cloneNode(true)).reverse());
      props.forEach(([, filled]) => gsap.set(filled, { opacity: 0 }));
      props.forEach(([empty]) => gsap.set(empty, { opacity: 1 }));
      swap(props[0], VO.priority - 0.05);
      swap(props[1], VO.priority + 0.25);
      swap(props[2], VO.categories + 0.05);
      // "...and links related issues": a relation chip on the card, and the issue it points to.
      const relChip = () => {
        const s = document.createElement("span");
        s.className = "inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.6875rem] tabular-nums text-muted-foreground";
        const icon = clone("#tpl-link").firstElementChild; icon.setAttribute("class", "size-3 shrink-0"); s.append(icon, "1");
        return s;
      };
      const sfChip = relChip();
      headLeft($(SF + "-filled")).appendChild(sfChip);
      $("#rel-card .v-z").appendChild(cardOf("AUR-47").cloneNode(true));
      const relCardChip = relChip();
      headLeft($("#rel-card")).appendChild(relCardChip);
      pop(sfChip, VO.links + 0.05);
      tl.fromTo("#rel-link", { opacity: 0, clipPath: "inset(0 0 100% 0)" }, { opacity: 1, clipPath: "inset(0 0 0% 0)", duration: 0.35, ease: OUT }, VO.links + 0.1);
      pop("#rel-chip", VO.links + 0.25);
      tl.fromTo("#rel-card", { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.5, ease: OUT }, VO.related);
      pop(relCardChip, VO.related + 0.35);

      // "And coding agents like Claude Code can read your project, and report back to it."
      tl.to(["#rel-card", "#rel-chip", "#rel-link"], { opacity: 0, y: "+=40", duration: 0.4, ease: "power2.in" }, VO.coding - 0.35);
      tl.to("#pill-fill", { opacity: 0, duration: 0.25 }, VO.coding - 0.2);
      tl.to("#sf-card", { x: 1040 - 576, y: 183 - 300, scale: 0.775, duration: 0.8, ease: IN_OUT }, VO.coding);
      $("#card-b .v-z").appendChild(cardOf("AUR-49").cloneNode(true));
      $("#card-c .v-z").appendChild(cardOf("AUR-50").cloneNode(true));
      [["#ag-claude", 0], ["#ag-codex", 0.12], ["#ag-cursor", 0.24]].forEach(([sel, d]) => {
        tl.fromTo(sel, { opacity: 0, x: -60 }, { opacity: 1, x: 0, duration: 0.6, ease: OUT }, VO.coding + 0.1 + d);
        tl.fromTo(sel + " .v-ask", { opacity: 0 }, { opacity: 1, duration: 0.3 }, VO.coding + 0.35 + d);
      });
      rise("#card-b", VO.coding + 0.25);
      rise("#card-c", VO.coding + 0.37);
      tl.to("#ag-claude", { scale: 1.03, duration: 0.35, ease: OUT, yoyo: true, repeat: 1, repeatDelay: 0.4 }, VO.claude - 0.05);
      // Each agent reads its issue, then writes back to it; the issue changes on the board as it works.
      const steps = (sel, d) => {
        const lines = $$(sel + " .v-lines > div");
        [VO.read - 0.15, VO.report + 0.2].forEach((at, i) => {
          tl.to(lines[i], { opacity: 0, y: -10, duration: 0.2 }, at + d);
          tl.fromTo(lines[i + 1], { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.25 }, at + d + 0.05);
        });
        tl.fromTo(sel + " .v-dot", { opacity: 1 }, { opacity: 0.25, duration: 0.25, yoyo: true, repeat: 3, ease: "sine.inOut" }, VO.read + d);
      };
      steps("#ag-claude", 0); steps("#ag-codex", 0.12); steps("#ag-cursor", 0.24);
      // Claude Code, AUR-21: Todo, In progress, then In review with its draft pull request.
      const sfFace = $(SF + "-filled");
      const sfStatus = $('[aria-label="Todo"]', sfFace);
      const sfProgress = statusIcon("In progress"), sfReview = statusIcon("In review");
      slot(sfStatus, sfProgress); $(".v-stack", sfFace).append(sfReview); gsap.set(sfReview, { opacity: 0 });
      swap([sfStatus, sfProgress], VO.read + 0.2);
      swap([sfProgress, sfReview], VO.report + 0.35);
      const sfPr = prChip("AUR-47", 131);
      headRight(sfFace).prepend(sfPr);
      pop(sfPr, VO.report + 0.45);
      // Codex, AUR-49: Todo, In progress, then its plan (0/4).
      const cardB = $("#card-b");
      removePr(cardB);
      const bStatus = $('[aria-label="In progress"]', cardB);
      const bTodo = statusIcon("Todo");
      slot(bStatus, bTodo); gsap.set(bTodo, { opacity: 1 }); gsap.set(bStatus, { opacity: 0 });
      swap([bTodo, bStatus], VO.read + 0.32);
      const plan = document.createElement("span");
      plan.className = "flex items-center gap-1 text-[0.6875rem] font-medium text-muted-foreground";
      const planIcon = clone("#tpl-plan").firstElementChild; planIcon.setAttribute("class", "size-3.5 shrink-0");
      plan.append(planIcon); plan.insertAdjacentHTML("beforeend", '<span class="tabular-nums">0/4</span>');
      headRight(cardB).prepend(plan);
      pop(plan, VO.report + 0.57);
      // Cursor, AUR-50: In review with its open pull request, then merged and Done.
      const cardC = $("#card-c");
      removePr(cardC);
      const cStatus = $('[aria-label="In progress"]', cardC);
      const cReview = statusIcon("In review"), cDone = statusIcon("Done");
      cStatus.replaceWith(cReview);
      slot(cReview, cDone);
      const cOpen = prChip("AUR-47", 130), cMerged = prChip("AUR-44", 130);
      headRight(cardC).prepend(cOpen);
      slot(cOpen, cMerged);
      swap([cReview, cDone], VO.report + 0.69);
      swap([cOpen, cMerged], VO.report + 0.6);
      tl.to("#ag-links line", { opacity: 1, duration: 0.3, stagger: 0.1 }, VO.read);
      tl.fromTo("#ag-links line", { strokeDashoffset: 0 }, { strokeDashoffset: -90, duration: 1.6, ease: "none" }, VO.read);
      tl.to("#ag-links line", { strokeDasharray: "3 0", duration: 0.3, stagger: 0.12 }, VO.report + 0.3);

      // ---------- 3. Fast everywhere: the same board, three screens ----------
      transition("zoom", "#s-one", "#s-devices", SCENES.devices[0]);
      $("#desk-board").appendChild(clone("#tpl-board"));
      $("#browser-board").appendChild(clone("#tpl-board"));
      // The phone shows the app's mobile board: one column at a time, the same issues.
      const phoneBoard = clone("#tpl-board").firstElementChild;
      [...phoneBoard.children].slice(0, 3).forEach((col) => {
        const c = document.createElement("div");
        c.className = "v-col";
        c.appendChild(col);
        $("#phone-cols").appendChild(c);
      });
      tl.fromTo("#dev-desktop", { opacity: 0, y: 50 }, { opacity: 1, y: 0, duration: 0.7, ease: OUT }, VO.desktop - 0.2);
      tl.fromTo("#dev-browser", { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" }, VO.browser - 0.15);
      tl.fromTo("#dev-phone", { opacity: 0, y: 80 }, { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }, VO.phone - 0.15);
      tl.to("#dev-desktop", { x: -16, duration: 4.5, ease: "sine.inOut" }, VO.browser);
      // A swipe to the next column, as on the phone.
      tl.to("#phone-cols", { x: -402, duration: 0.7, ease: "power3.inOut" }, VO.phone + 1.0);
      tl.to("#phone-cols", { x: -804, duration: 0.7, ease: "power3.inOut" }, VO.phone + 2.3);

      // ---------- 4. minddy Cloud ----------
      transition("rise", "#s-devices", "#s-cloud", SCENES.cloud[0]);
      tl.fromTo("#cloud-label", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6, ease: OUT }, VO.cloud + 0.1);
      rise("#members", VO.ready + 0.05);
      tl.fromTo("#ready", { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.4, ease: "back.out(2)" }, VO.minute);
      tl.to("#inv-ph", { opacity: 0, duration: 0.1 }, VO.invite);
      tl.to("#inv-typed", { clipPath: "inset(0 0% 0 0)", duration: 0.6, ease: `steps(${INVITED.chars})` }, VO.invite + 0.02);
      tl.fromTo("#cloud-cursor", { opacity: 0, x: 1700, y: 760 }, { opacity: 1, x: 1700, y: 760, duration: 0.15 }, VO.invite + 0.25);
      tl.to("#cloud-cursor", { x: INVITE.x, y: INVITE.y, duration: 0.5, ease: IN_OUT }, VO.invite + 0.3);
      tl.to("#cloud-cursor", { scale: 0.82, duration: 0.08, yoyo: true, repeat: 1 }, VO.invite + 0.85);
      tl.to("#inv-btn", { scale: 0.95, duration: 0.08, yoyo: true, repeat: 1 }, VO.invite + 0.85);
      tl.to("#inv-typed", { opacity: 0, duration: 0.15 }, VO.invite + 1.0);
      tl.to("#inv-ph", { opacity: 1, duration: 0.2 }, VO.invite + 1.15);
      tl.to("#cloud-cursor", { opacity: 0, duration: 0.3 }, VO.invite + 1.1);
      tl.fromTo("#m-tom", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.4, ease: OUT }, VO.working - 0.05);
      tl.fromTo("#m-alice", { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.4, ease: OUT }, VO.working + 0.12);
      tl.to("#members-count .v-n1", { opacity: 0, duration: 0.15 }, VO.working + 0.05);
      tl.to("#members-count .v-n3", { opacity: 1, duration: 0.15 }, VO.working + 0.05);
      tl.to("#cloud-label", { opacity: 0, y: -30, duration: 0.5, ease: "power2.in" }, VO.servers - 1.3);
      tl.to("#members", { y: -172, scale: 0.78, duration: 0.8, ease: IN_OUT }, VO.servers - 1.2);
      rise("#t-servers", VO.servers - 0.15);
      rise("#t-backups", VO.backups - 0.15);
      rise("#t-updates", VO.updates - 0.15);

      // ---------- 5. Open source ----------
      transition("side", "#s-cloud", "#s-open-source", SCENES.openSource[0]);
      rise("#os-label", VO.openSource - 0.25);
      rise("#os-license", VO.openSource + 0.25);
      rise("#t-data", VO.exportData - 0.15);
      rise("#fly-arrow", VO.exportData - 0.15);
      // "...export your data": the arrow nudges down into its tray.
      tl.to("#fly-arrow", { y: 8, duration: 0.25, yoyo: true, repeat: 1, ease: "power1.inOut" }, VO.exportData + 0.45);
      // "...and run it on your own servers": it leaves the icon, turns, and points at the second tile.
      tl.to("#fly-arrow", { x: 960 - 565, y: 635 - 583, rotation: -90, scale: 1.6, duration: 0.75, ease: "power3.inOut" }, VO.ownServers - 0.75);
      tl.to("#data-ic", { opacity: 0, scale: 0.8, duration: 0.3, ease: "power2.in" }, VO.ownServers - 0.6);
      rise("#t-own", VO.ownServers - 0.15);

      // ---------- 6. End card: everything lands in one place ----------
      transition("soft", "#s-open-source", "#s-end", SCENES.end[0]);
      words("#end-line .v-word", VO.end);
      const minis = [["#m1", -900, -420, -9], ["#m2", 0, -520, 6], ["#m3", 900, -380, -4], ["#m4", -900, 420, 7], ["#m5", 0, 640, -6], ["#m6", 900, 420, 3]];
      minis.forEach(([sel, x, y, r], i) => {
        tl.fromTo(sel, { opacity: 0, x, y, rotation: r * 3 }, { opacity: 1, x: (i - 2.5) * 30, y: (i % 2) * 12, rotation: r * 1.3, duration: 0.9, ease: "power3.out" }, MARK.minis + i * 0.1);
      });
      // The deck folds into the mark, which takes its place above the line.
      tl.to(minis.map((m) => m[0]), { scale: 0.12, opacity: 0, x: -142, y: -10, rotation: 0, duration: 0.5, stagger: 0.03, ease: "power3.in" }, MARK.fold);
      tl.fromTo("#end-lockup", { opacity: 0, scale: 0.85 }, { opacity: 1, scale: 1, duration: 0.6, ease: "back.out(1.6)" }, MARK.lockup);
      tl.fromTo("#cta", { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.6, ease: OUT }, VO.start - 0.1);

      /** Measures the locale's "layout" on the frames where the timeline uses it. */
      window.__measure = () => {
        // Where to put a cursor (44px, tip at 9.6, 5.5) so its tip lands on the middle of `el` at time `t`.
        const aim = (el, t) => {
          tl.seek(t);
          const r = el.getBoundingClientRect();
          return { x: Math.round(r.left + r.width / 2 - 9.6), y: Math.round(r.top + r.height / 2 - 5.5) };
        };
        // The natural height of each face of the Smart Fill card, in CSS pixels.
        const card = $("#sf-card .smart-fill-sweep");
        card.style.setProperty("height", "auto", "important");
        const sweep = ["placeholder", "filled"].map((face) => {
          const surface = $(`#sf-card .smart-fill-sweep-${face} > div`);
          surface.style.height = "auto";
          const h = surface.offsetHeight;
          surface.style.height = "";
          return h;
        });
        card.style.setProperty("height", "");
        const layout = {
          vote: aim(voteButton, VO.vote - 0.2),
          create: aim($("#c-create"), VO.smartFill),
          invite: aim($("#inv-btn"), VO.invite + 0.85),
          typed: { chars: $("#c-typed").textContent.length, width: $("#c-typed").offsetWidth },
          invited: { chars: $("#inv-typed").textContent.length },
          sweep,
        };
        tl.seek(0);
        return layout;
      };
      window.__timelines["main"] = tl;
      tl.seek(0);
    </script>
  </body>
</html>
