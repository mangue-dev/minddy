"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { MotionPauseButton, useLandingMotionPaused } from "./motion-pause";

export type Step = {
  key: string;
  title: string;
  body: string;
  tone: string;
  /** How long the step stays up before the next one, in seconds. */
  seconds: number;
  figure: ReactNode;
};

const EASE = "lg:ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";
/** The step's text, opening and folding. */
const FOLD = `lg:transition-[grid-template-rows,opacity,visibility] lg:duration-500 ${EASE}`;
/** The new panel covers the old one, which stays whole underneath until it is hidden. */
const PANEL_IN = "lg:z-[1] lg:transition-opacity lg:duration-400 motion-reduce:transition-none";
const PANEL_OUT = "lg:invisible lg:opacity-0 lg:transition-[opacity,visibility] lg:delay-400 lg:duration-0 motion-reduce:transition-none";
/** The next picture settles once the previous one has mostly left. */
const FIGURE_IN = `lg:transition-[translate,opacity] lg:delay-200 lg:duration-700 ${EASE}`;
const FIGURE_OUT = "lg:opacity-0 lg:transition-[translate,opacity] lg:duration-200 lg:ease-in motion-reduce:transition-none";

/**
 * A sequence whose steps share one large picture. On a wide screen the list on
 * the left picks the picture and moves on by itself: the line beside the step
 * fills up as its time runs, and the end of that animation opens the next one.
 * It waits while the figure is off screen, under the pointer or paused.
 *
 * Changing step is one movement: the new panel fades in over the old one,
 * whose picture leaves by the top while the next one rises from below (the
 * other way round when going back), and the text opens as the previous one
 * folds. All of it is CSS on the step's place in the sequence. Below
 * `lg` each step keeps its picture under its text, with nothing to press and
 * nothing moving. The figures are rendered by the server and only shown or
 * hidden here.
 */
export function StepFlow({ steps }: { steps: Step[] }) {
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);
  const [visible, setVisible] = useState(false);
  const paused = useLandingMotionPaused();
  const list = useRef<HTMLOListElement>(null);
  const id = useId();

  useEffect(() => {
    if (!list.current) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.4 });
    observer.observe(list.current);
    return () => observer.disconnect();
  }, []);

  const running = visible && !held && !paused;
  return (
    <ol
      ref={list}
      className="relative max-lg:flex max-lg:flex-col max-lg:gap-14 lg:grid lg:grid-cols-[minmax(290px,410px)_minmax(0,1fr)] lg:grid-rows-[repeat(4,auto)_1fr] lg:gap-x-5"
    >
      {steps.map((step, index) => {
        const on = index === active;
        return (
          <li key={step.key} className="lg:contents">
            <div
              className={cn(
                "group relative px-3 max-lg:mb-7 lg:col-start-1 lg:py-5 lg:pr-4 lg:pl-8",
                "lg:ml-[clamp(12px,calc((100vw-1264px)/2),60px)]",
                index === 0 && "lg:mt-10",
              )}
            >
              <span aria-hidden className="absolute inset-y-0 left-0 w-[3px] bg-border transition-colors group-hover:bg-foreground/25 max-lg:hidden">
                {on && (
                  <span
                    onAnimationEnd={() => setActive((index + 1) % steps.length)}
                    style={{ animationDuration: `${step.seconds}s`, animationPlayState: running ? "running" : "paused" }}
                    className="step-progress absolute inset-0 bg-foreground"
                  />
                )}
              </span>
              {!on && (
                <span aria-hidden className="absolute inset-y-1.5 right-0 left-3 rounded-2xl transition-colors group-hover:bg-control max-lg:hidden" />
              )}
              <h3 className={cn("relative text-2xl font-medium tracking-[-0.03em] transition-colors duration-300", !on && "lg:text-muted-foreground lg:group-hover:text-foreground")}>{step.title}</h3>
              <div className={cn("relative grid", FOLD, on ? "lg:grid-rows-[1fr]" : "lg:invisible lg:grid-rows-[0fr] lg:opacity-0")}>
                <p className="min-h-0 overflow-hidden text-base leading-normal font-medium text-pretty text-muted-foreground lg:text-[17px]"><span className="block pt-2">{step.body}</span></p>
              </div>
              <button
                type="button"
                aria-label={step.title}
                aria-pressed={on}
                aria-controls={`${id}-${step.key}`}
                onClick={() => setActive(index)}
                className="absolute inset-0 hidden cursor-pointer rounded-r-xl focus-visible:outline-2 focus-visible:outline-ring lg:block"
              />
            </div>
            <div
              id={`${id}-${step.key}`}
              aria-hidden
              onPointerEnter={() => setHeld(true)}
              onPointerLeave={() => setHeld(false)}
              className={cn(
                "relative overflow-hidden rounded-[28px] select-none lg:col-start-2 lg:row-span-full lg:row-start-1 lg:h-[740px] lg:rounded-[36px]",
                on ? PANEL_IN : PANEL_OUT,
                step.tone,
              )}
            >
              <div className={cn("lg:absolute lg:inset-0", on ? FIGURE_IN : cn(FIGURE_OUT, index < active ? "lg:-translate-y-10" : "lg:translate-y-14"))}>
                {step.figure}
              </div>
            </div>
          </li>
        );
      })}
      <li className="absolute bottom-0 left-0 max-lg:hidden lg:ml-[clamp(12px,calc((100vw-1264px)/2),60px)]"><MotionPauseButton /></li>
    </ol>
  );
}
