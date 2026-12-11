// Describes modules that the build makes up (see vite.config.ts), so TypeScript knows their shape.

declare module 'virtual:geode-catalog' {
  import type { Catalog } from '@geode/shared';
  // The approved videos only, with review-only fields (who decided, when, reviewers' notes)
  // taken out. The app never reads those fields.
  const catalog: Catalog;
  export default catalog;
}
