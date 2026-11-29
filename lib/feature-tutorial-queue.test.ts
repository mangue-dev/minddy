import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  TUTORIAL_COOLDOWN_MS,
  activeTutorial,
  closeTutorial,
  offerTutorial,
  resetTutorialQueueForTests,
  type TutorialCandidate,
} from "./feature-tutorial-queue";

const plan = (): TutorialCandidate => ({ id: "issue-plan" });
const git = (): TutorialCandidate => ({ id: "git-link" });

describe("the tutorial queue", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetTutorialQueueForTests();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("opens one tutorial when two anchors are on screen", () => {
    const first = plan();
    const second = git();
    offerTutorial(first);
    offerTutorial(second);
    expect(activeTutorial()).toBe(first);
  });

  it("waits for the pause before opening the next one", () => {
    const first = plan();
    const second = git();
    offerTutorial(first);
    offerTutorial(second);
    closeTutorial(first);
    expect(activeTutorial()).toBeNull();
    vi.advanceTimersByTime(TUTORIAL_COOLDOWN_MS - 1);
    expect(activeTutorial()).toBeNull();
    vi.advanceTimersByTime(1);
    expect(activeTutorial()).toBe(second);
  });

  it("does not reopen a closed tutorial on its other anchor", () => {
    const home = plan();
    const settings = plan();
    offerTutorial(home);
    offerTutorial(settings);
    closeTutorial(home);
    vi.advanceTimersByTime(TUTORIAL_COOLDOWN_MS);
    expect(activeTutorial()).toBeNull();
  });

  it("moves on at once when the open anchor leaves the screen unanswered", () => {
    const first = plan();
    const second = git();
    const withdraw = offerTutorial(first);
    offerTutorial(second);
    withdraw();
    expect(activeTutorial()).toBe(second);
  });

  it("opens a follow-up as soon as the tutorial it continues is closed", () => {
    const fill: TutorialCandidate = { id: "smart-fill" };
    const other = git();
    offerTutorial(fill);
    offerTutorial(other);
    closeTutorial(fill);
    // The follow-up mounts once the account has seen the first one.
    const assign: TutorialCandidate = { id: "smart-assign", after: "smart-fill" };
    offerTutorial(assign);
    expect(activeTutorial()).toBe(assign);
    // An unrelated tutorial still waits for the pause, counted from the last close.
    closeTutorial(assign);
    expect(activeTutorial()).toBeNull();
    vi.advanceTimersByTime(TUTORIAL_COOLDOWN_MS);
    expect(activeTutorial()).toBe(other);
  });

  it("makes a follow-up wait like any other once its lead was closed earlier", () => {
    const first = plan();
    offerTutorial(first);
    closeTutorial(first);
    const assign: TutorialCandidate = { id: "smart-assign", after: "smart-fill" };
    offerTutorial(assign);
    expect(activeTutorial()).toBeNull();
    vi.advanceTimersByTime(TUTORIAL_COOLDOWN_MS);
    expect(activeTutorial()).toBe(assign);
  });

  it("ignores a close from an anchor that is not the open one", () => {
    const first = plan();
    const second = git();
    offerTutorial(first);
    offerTutorial(second);
    closeTutorial(second);
    expect(activeTutorial()).toBe(first);
  });
});
