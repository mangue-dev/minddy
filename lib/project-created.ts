"use client";

/**
 * Announces a project created from the new-project wizard to the surfaces
 * that continue from it. The getting-started tour opens the new-issue dialog
 * on that project (MIN-1188), so a new account writes its first issue in the
 * same motion as its first project.
 *
 * Nothing is stored: a surface that is not mounted when the project is
 * created does not hear about it later.
 */
export interface ProjectCreatedEvent {
  projectId: string;
  /** The project starts from an import, which fills it with issues. */
  seeded: boolean;
}

type Listener = (event: ProjectCreatedEvent) => void;

const listeners = new Set<Listener>();

export function announceProjectCreated(event: ProjectCreatedEvent): void {
  for (const listener of listeners) listener(event);
}

/** Listens to created projects; the returned function stops listening. */
export function onProjectCreated(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
