import type { UserConfig as PackConfig } from 'vite-plus/pack'

/**
 * The build of every package: `dist` holds one `.js` and one `.d.ts` file for each file in `src`.
 * ES modules only.
 */
export const libraryBuild: PackConfig = {
  root: 'src',
  entry: ['src/**/*.{ts,tsx}'],
  unbundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2024',
  dts: true,
  sourcemap: true,
  report: false,
  logLevel: 'warn',
  failOnWarn: true,
  // Printed on every build with TypeScript 7.
  suppressWarnings: 'TypeScript Go is experimental',
  outExtensions: () => ({ js: '.js', dts: '.d.ts' }),
}
