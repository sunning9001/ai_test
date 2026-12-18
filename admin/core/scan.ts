export function isActiveRun(runId: number, currentRunId: number): boolean {
  return runId === currentRunId;
}

export function activeSceneForEvent<T extends { eventId: string }>(scene: T | null, eventId: string): T | null {
  if (!scene || scene.eventId !== eventId.trim()) return null;
  return scene;
}
