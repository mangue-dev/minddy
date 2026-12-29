"use client";

import { createElement, useEffect, useState, type ComponentType, type ReactNode } from "react";

type Loader<Module> = () => Promise<Module>;

/** Modules already loaded, by their loader: one entry for every surface and preload that shares it. */
const loadedModules = new Map<Loader<unknown>, unknown>();

async function loadModule<Module>(loader: Loader<Module>): Promise<Module> {
  const loaded = await loader();
  loadedModules.set(loader, loaded);
  return loaded;
}

/**
 * Start a best-effort preload without surfacing transient chunk failures.
 * Resolves to whether the module is loaded: a warm-up mounts its surface then,
 * and leaves a failed download to the gesture that opens it.
 */
export function preloadSurface(loader: Loader<unknown>): Promise<boolean> {
  return loadModule(loader).then(() => true, () => false);
}

/**
 * A dialog or panel whose code is loaded apart, mounted by the gesture that
 * opens it: `next/dynamic` without its Suspense boundary (MIN-1398).
 *
 * A Suspense boundary shows its fallback even for a module that is already in
 * memory, and React then keeps any fallback on screen for at least 300 ms
 * (`FALLBACK_THROTTLE_MS` in react-dom). The first opening of a preloaded
 * dialog waited for that delay with nothing to show. Here a loaded module
 * renders in the same commit as its host, and one still on its way renders as
 * soon as it arrives.
 *
 * Pass the shared loader itself (lib/lazy-app-surfaces.ts), not a new function
 * around it: `preloadSurface` and the surface find each other through it.
 * Keep `next/dynamic` for content that has a loading state to show.
 */
export function lazySurface<Module, Props extends object>(
  loader: Loader<Module>,
  pick: (module: Module) => ComponentType<Props>,
): ComponentType<Props> {
  const loaded = () =>
    loadedModules.has(loader) ? pick(loadedModules.get(loader) as Module) : null;

  return function LazySurface(props: Props): ReactNode {
    const [Surface, setSurface] = useState(loaded);
    const [failure, setFailure] = useState<{ error: unknown } | null>(null);

    useEffect(() => {
      if (Surface) return;
      let active = true;
      loadModule(loader).then(
        (module) => { if (active) setSurface(() => pick(module)); },
        (error: unknown) => { if (active) setFailure({ error }); },
      );
      return () => { active = false; };
    }, [Surface]);

    // A failed download reaches the nearest error boundary, as with `next/dynamic`.
    if (failure) throw failure.error;
    return Surface ? createElement(Surface, props) : null;
  };
}
