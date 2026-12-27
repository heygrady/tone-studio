import solid from 'eslint-plugin-solid/configs/v2'
import { defineConfig } from 'vite-plus'

export default defineConfig({
  fmt: {
    // Written by hand (Markdown, YAML) or by a tool (Yarn, Changesets).
    ignorePatterns: ['.yarn/**', '**/*.md', '**/*.{yml,yaml}'],
    printWidth: 80,
    semi: false,
    singleQuote: true,
    trailingComma: 'es5',
    sortPackageJson: false,
    sortImports: { newlinesBetween: false, partitionByNewline: true },
  },
  lint: {
    ignorePatterns: ['.yarn/**'],
    plugins: ['typescript', 'unicorn', 'oxc', 'import'],
    options: { typeAware: true, typeCheck: true },
    settings: { ...solid.settings },
    rules: {
      'array-callback-return': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-fallthrough': 'error',
      'no-prototype-builtins': 'error',
      'no-redeclare': 'error',
      'no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],
      'no-useless-constructor': 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      'typescript/consistent-type-imports': [
        'error',
        { disallowTypeAnnotations: false },
      ],
      // Messages may print any value.
      'typescript/no-base-to-string': 'off',
      'typescript/restrict-template-expressions': 'off',
      'typescript/no-empty-object-type': 'error',
      'typescript/no-explicit-any': 'error',
      'typescript/no-non-null-assertion': 'error',
      'typescript/no-this-alias': 'error',
      'unicorn/prefer-node-protocol': 'error',
    },
    overrides: [
      {
        // The packages that use Solid.
        files: [
          'apps/**/*.{ts,tsx}',
          'packages/{solid-tone,tone-mixer,tone-rack,tone-sequencer,tone-session}/**/*.{ts,tsx}',
          'test/*.ts',
        ],
        jsPlugins: ['eslint-plugin-solid'],
        rules: {
          ...solid.rules,
          'solid/reactivity': [
            'error',
            // They call their first argument later, in an effect or a timer.
            {
              customReactiveFunctions: [
                'registerInstrument',
                'registerSource',
                'scheduleRepeat',
              ],
            },
          ],
        },
      },
      {
        files: ['**/*.test.{ts,tsx}'],
        plugins: ['vitest'],
        rules: {
          'typescript/unbound-method': 'off',
          'vitest/no-conditional-expect': 'off',
          'vitest/require-mock-type-parameters': 'off',
        },
      },
    ],
  },
  staged: {
    '*.{js,ts,tsx,json}': 'vp check --fix --no-error-on-unmatched-pattern',
  },
  test: { projects: ['packages/*/vite.config.ts'] },
})
