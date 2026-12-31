/**
 * Stands in for `server-only` in the unit tests. In a build, Next refuses any browser script that reaches
 * a file with that import; Vitest has no such rule and needs something to load.
 */
export {};
