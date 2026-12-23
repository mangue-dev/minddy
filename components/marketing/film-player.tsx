"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Slider as SliderPrimitive } from "radix-ui";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ClosedCaptionIcon,
  FullScreenIcon,
  MinimizeScreenIcon,
  PauseIcon,
  PlayIcon,
  VolumeHighIcon,
  VolumeOffIcon,
} from "@hugeicons/core-free-icons";
import { IconButton } from "@/components/ui/icon-button";
import { Spinner } from "@/components/ui/spinner";
import { useAnalytics } from "@/lib/use-analytics";
import { cn } from "@/lib/utils";

/**
 * `loading="lazy"` on media defers the poster and any preload until the
 * player nears the viewport (Chrome and Edge 150). Other browsers ignore it
 * and fall back to `preload="none"`, which still downloads no video before a
 * click. React's video props do not list the attribute yet.
 */
const LAZY_MEDIA = { loading: "lazy" } as Record<string, string>;

/** How long the controls stay after the pointer stops moving, during playback. */
const IDLE_MS = 2500;

export type FilmPlayerLabels = {
  start: string;
  play: string;
  pause: string;
  mute: string;
  unmute: string;
  showCaptions: string;
  hideCaptions: string;
  fullscreen: string;
  exitFullscreen: string;
  seek: string;
  /** The seek bar's spoken value, such as "0:31 of 1:18". */
  time: string;
};

/** 78.7 → "1:18", as players show a running time. */
function clock(seconds: number) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/**
 * The landing film, with controls drawn in minddy's style instead of the
 * browser's: one large play button first, then a floating bar (play, time,
 * seek, sound, captions, full screen) that fades while the film plays and the
 * pointer rests. Captions are drawn here too, from the hidden text track.
 * Before hydration, and without JavaScript, the native controls show instead.
 * Playback starts only on a click, here or on the control that opened the player
 * (`autoStart`), with sound, so nothing moves on its own.
 */
export function FilmPlayer({
  src,
  poster,
  captions,
  language,
  captionsLabel,
  captionsOn,
  seconds,
  labels,
  autoStart = false,
}: {
  src: string;
  poster: string;
  captions: string;
  /** Language of the narration and the captions. */
  language: string;
  captionsLabel: string;
  /** Captions shown from the start, when the page's language is not the film's. */
  captionsOn: boolean;
  /** The length cut to whole seconds, shown before the metadata loads. */
  seconds: number;
  labels: FilmPlayerLabels;
  /** Play at once: the click that opened the player already asked for the film. */
  autoStart?: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const idleTimer = useRef<number | undefined>(undefined);
  const reported = useRef(false);
  const focusToggle = useRef(false);
  const { track } = useAnalytics();

  const [hydrated, setHydrated] = useState(false);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(seconds);
  const [showCaptions, setShowCaptions] = useState(captionsOn);
  const [cue, setCue] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  const [awake, setAwake] = useState(true);
  // Keyboard focus inside the player keeps the bar up; a mouse click does not.
  const [keyboardInside, setKeyboardInside] = useState(false);

  useEffect(() => setHydrated(true), []);

  // Captions come from the track, hidden so the browser does not draw its own.
  useEffect(() => {
    const textTrack = videoRef.current?.textTracks[0];
    if (!textTrack) return;
    textTrack.mode = "hidden";
    const onCue = () => {
      const active = textTrack.activeCues?.[0] as VTTCue | undefined;
      setCue(active?.text ?? "");
    };
    textTrack.addEventListener("cuechange", onCue);
    return () => textTrack.removeEventListener("cuechange", onCue);
  }, [hydrated]);

  // `timeupdate` fires four times a second: the bar follows every frame instead.
  useEffect(() => {
    if (!playing) return;
    let frame = requestAnimationFrame(function tick() {
      setTime(videoRef.current?.currentTime ?? 0);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === rootRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  // The large button disappears with the click: focus moves to the bar's own
  // play button once it is rendered, so the keyboard keeps its place.
  useEffect(() => {
    if (!started || !focusToggle.current) return;
    focusToggle.current = false;
    toggleRef.current?.focus();
  }, [started]);

  useEffect(() => () => window.clearTimeout(idleTimer.current), []);

  const wake = useCallback(() => {
    setAwake(true);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setAwake(false), IDLE_MS);
  }, []);

  function start() {
    focusToggle.current = true;
    setStarted(true);
    wake();
    void videoRef.current?.play().catch(() => {});
  }

  // A browser that refuses to play keeps the large button in place.
  useEffect(() => {
    if (!autoStart) return;
    void videoRef.current?.play().then(wake).catch(() => {});
  }, [autoStart, wake]);

  function togglePlay() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play().catch(() => {});
    else video.pause();
    wake();
  }

  function seekTo(value: number) {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.min(Math.max(value, 0), duration);
    setTime(video.currentTime);
    wake();
  }

  function toggleMute() {
    const video = videoRef.current;
    if (video) video.muted = !video.muted;
  }

  function toggleFullscreen() {
    const root = rootRef.current;
    const video = videoRef.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else if (root && document.fullscreenEnabled) {
      // A refused request (an embedding frame, a policy) falls back to the video's own.
      root.requestFullscreen().catch(() => video?.webkitEnterFullscreen?.());
    } else {
      // iPhone Safari has no element full screen, only the video's own.
      video?.webkitEnterFullscreen?.();
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!started || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target as HTMLElement;
    const onSlider = target.getAttribute("role") === "slider";
    const onButton = target.tagName === "BUTTON";
    const key = event.key.toLowerCase();
    if (key === "k" || (key === " " && !onButton && !onSlider)) togglePlay();
    else if (key === "m") toggleMute();
    else if (key === "c") setShowCaptions((on) => !on);
    else if (key === "f") toggleFullscreen();
    else if ((key === "arrowleft" || key === "arrowright") && !onSlider)
      seekTo((videoRef.current?.currentTime ?? 0) + (key === "arrowleft" ? -5 : 5));
    else return;
    event.preventDefault();
    wake();
  }

  // The bar stays while the film is paused, the pointer moves or the keyboard is in it.
  const chromeShown = !playing || awake || keyboardInside;
  const timeText = labels.time.replace("{current}", clock(time)).replace("{total}", clock(duration));

  return (
    <div
      ref={rootRef}
      onPointerMove={started ? wake : undefined}
      onKeyDown={onKeyDown}
      onFocus={(event) => setKeyboardInside(event.target.matches(":focus-visible"))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardInside(false);
      }}
      className={cn(
        "relative isolate overflow-hidden bg-muted",
        fullscreen
          ? "flex items-center justify-center bg-black"
          : "rounded-2xl shadow-xl ring-1 ring-border sm:rounded-3xl",
        started && !chromeShown && "cursor-none",
      )}
    >
      <video
        ref={videoRef}
        {...LAZY_MEDIA}
        width={1920}
        height={1080}
        poster={poster}
        preload="none"
        playsInline
        controls={!hydrated}
        onClick={started ? togglePlay : undefined}
        onDoubleClick={started ? toggleFullscreen : undefined}
        className={cn("block aspect-video w-full", fullscreen ? "h-full object-contain" : "h-auto")}
        onPlay={() => {
          setStarted(true);
          setPlaying(true);
          // Once per page view: resuming after a pause is not a new viewer.
          if (reported.current) return;
          reported.current = true;
          track("landing_film_played", { language });
        }}
        onPause={() => setPlaying(false)}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => setWaiting(false)}
        onSeeked={(event) => setTime(event.currentTarget.currentTime)}
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
        onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
        onEnded={() => {
          setPlaying(false);
          track("landing_film_completed", { language });
        }}
      >
        <source src={src} type="video/mp4" />
        <track kind="captions" src={captions} srcLang={language} label={captionsLabel} default={captionsOn} />
      </video>

      {showCaptions && cue && (
        <p
          className={cn(
            "pointer-events-none absolute inset-x-4 flex justify-center text-center motion-safe:transition-[bottom] motion-safe:duration-200",
            started && chromeShown ? "bottom-14 sm:bottom-20" : "bottom-3 sm:bottom-6",
          )}
        >
          <span className="max-w-2xl rounded-lg bg-black/75 px-2.5 py-1 text-xs leading-snug text-balance text-white sm:px-3 sm:text-lg">
            {cue}
          </span>
        </p>
      )}

      {started && waiting && playing && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-background/90 shadow-lg ring-1 ring-border">
            <Spinner className="size-5" />
          </span>
        </div>
      )}

      {hydrated && !started && (
        <button
          type="button"
          onClick={start}
          className="group absolute inset-0 flex items-center justify-center transition-colors hover:bg-foreground/5 focus-visible:outline-none"
        >
          <span className="flex items-center gap-3 rounded-full bg-background/90 py-2 pr-5 pl-2 text-sm font-medium shadow-lg ring-1 ring-border backdrop-blur group-focus-visible:outline-2 group-focus-visible:outline-offset-4 group-focus-visible:outline-ring sm:text-base">
            <span className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground sm:size-11">
              <HugeiconsIcon icon={PlayIcon} className="size-4 translate-x-px sm:size-5" aria-hidden />
            </span>
            {labels.start}
            <time dateTime={`PT${Math.floor(seconds / 60)}M${seconds % 60}S`} className="text-muted-foreground tabular-nums">
              {clock(seconds)}
            </time>
          </span>
        </button>
      )}

      {started && (
        <div
          className={cn(
            "absolute inset-x-2 bottom-2 flex items-center gap-0.5 rounded-full bg-background/90 p-1 shadow-lg ring-1 ring-border backdrop-blur sm:inset-x-4 sm:bottom-4 sm:gap-1",
            "motion-safe:transition-[opacity,translate] motion-safe:duration-200",
            !chromeShown && "pointer-events-none translate-y-2 opacity-0",
          )}
        >
          <IconButton
            ref={toggleRef}
            size="sm"
            aria-label={playing ? labels.pause : labels.play}
            onClick={togglePlay}
            className="rounded-full bg-transparent"
          >
            <HugeiconsIcon icon={playing ? PauseIcon : PlayIcon} aria-hidden />
          </IconButton>
          <span className="shrink-0 px-1.5 text-xs text-muted-foreground tabular-nums sm:text-sm">
            <span className="text-foreground">{clock(time)}</span>
            <span className="max-sm:hidden"> / {clock(duration)}</span>
          </span>
          <SliderPrimitive.Root
            value={[time]}
            min={0}
            max={duration}
            step={0.1}
            onValueChange={([value]) => seekTo(value)}
            className="group/seek relative mx-2 flex h-8 min-w-0 flex-1 cursor-pointer touch-none items-center select-none"
          >
            <SliderPrimitive.Track className="relative h-1 grow overflow-hidden rounded-full bg-foreground/15">
              <SliderPrimitive.Range className="absolute h-full rounded-full bg-primary" />
            </SliderPrimitive.Track>
            <SliderPrimitive.Thumb
              aria-label={labels.seek}
              aria-valuetext={timeText}
              className="block size-3.5 rounded-full bg-primary shadow ring-2 ring-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            />
          </SliderPrimitive.Root>
          <IconButton
            size="sm"
            aria-label={muted ? labels.unmute : labels.mute}
            onClick={toggleMute}
            className="rounded-full bg-transparent"
          >
            <HugeiconsIcon icon={muted ? VolumeOffIcon : VolumeHighIcon} aria-hidden />
          </IconButton>
          <IconButton
            size="sm"
            aria-label={showCaptions ? labels.hideCaptions : labels.showCaptions}
            aria-pressed={showCaptions}
            onClick={() => setShowCaptions((on) => !on)}
            className={cn("rounded-full bg-transparent", showCaptions ? "text-primary" : "text-muted-foreground")}
          >
            <HugeiconsIcon icon={ClosedCaptionIcon} aria-hidden />
          </IconButton>
          <IconButton
            size="sm"
            aria-label={fullscreen ? labels.exitFullscreen : labels.fullscreen}
            onClick={toggleFullscreen}
            className="rounded-full bg-transparent"
          >
            <HugeiconsIcon icon={fullscreen ? MinimizeScreenIcon : FullScreenIcon} aria-hidden />
          </IconButton>
        </div>
      )}
    </div>
  );
}
