/** The Codo mark on a 48-unit grid: two modular halves form a C, and a third
 * block sits in its mouth. public/brand/*.svg and app/icon.svg match these. */
export const MARK_PATHS = [
  "M12 4h32v11H20a5 5 0 0 0-5 5v3H4V12a8 8 0 0 1 8-8Z",
  "M4 25h11v3a5 5 0 0 0 5 5h24v11H12a8 8 0 0 1-8-8Z",
] as const;
export const MARK_BLOCK = { x: 29, y: 18, size: 12, radius: 3 } as const;
