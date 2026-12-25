export default {
  extends: [
    '@commitlint/config-conventional',
    '@commitlint/config-workspace-scopes',
  ],
  plugins: [
    {
      rules: {
        // 🤖 Generated with [Claude Code](https://claude.com/claude-code)
        // Co-Authored-By: Claude <noreply@anthropic.com>
        'no-co-authored-by': (parsed) => {
          const { raw } = parsed
          const hasGeneratedWithClaude = /Generated with \[Claude Code\]/i.test(
            raw
          )
          const hasCoAuthoredBy = /Co-Authored-By:/i.test(raw)
          if (hasGeneratedWithClaude) {
            return [
              false,
              'Commit message must not contain "Generated with [Claude Code]". We do not mark how commit messages were generated.',
            ]
          }
          if (hasCoAuthoredBy) {
            return [
              false,
              'Commit message must not contain "Co-Authored-By" footer. We do not sign commit message footers.',
            ]
          }

          return [true]
        },
      },
    },
  ],
  rules: {
    'no-co-authored-by': [2, 'always'],
  },
}
