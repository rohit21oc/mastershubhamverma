// Pure helpers for the admin refresh-token sessions (one entry per signed-in browser/device).
export const MAX_SESSIONS = 10;
export const GRACE_MS = 60 * 1000; // an old token still works briefly: two tabs refreshing at once must not log the admin out

export function pruneSessions(list = [], now = Date.now()) {
  return list.filter((s) => s.expires && new Date(s.expires).getTime() > now);
}

/** Adds a new session, dropping expired ones and the oldest beyond MAX_SESSIONS. */
export function withNewSession(list, hash, expires, now = Date.now()) {
  const kept = pruneSessions(list, now).slice(-(MAX_SESSIONS - 1));
  return [...kept, { hash, expires }];
}

/** Finds the session for a presented token hash: 'current' (normal), 'previous' (inside the grace window) or null. */
export function matchSession(list = [], hash, now = Date.now()) {
  for (const s of list) {
    if (new Date(s.expires).getTime() <= now) continue;
    if (s.hash === hash) return { kind: 'current', session: s };
    if (s.prevHash === hash && s.prevUntil && new Date(s.prevUntil).getTime() > now) return { kind: 'previous', session: s };
  }
  return null;
}
