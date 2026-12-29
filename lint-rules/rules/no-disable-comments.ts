import type { Rule } from '@oxlint/plugins'

const DISABLE_PATTERN = /^\s*(?:eslint|oxlint)-disable/

// A disable comment also hides reports on itself, but never one at the start of the file.
const FILE_START = { line: 1, column: 0 }

export const noDisableComments: Rule = {
  meta: {
    type: 'problem',
    docs: { description: 'Ban comments that turn off lint rules' },
    messages: {
      noDisableComment:
        'Line {{line}} disables a lint rule. Fix the code instead. If no fix is possible, ask a human to approve an exception in `.oxlintrc.json`.',
    },
    schema: [],
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          if (DISABLE_PATTERN.test(comment.value)) {
            context.report({
              loc: { start: FILE_START, end: FILE_START },
              messageId: 'noDisableComment',
              data: { line: String(comment.loc.start.line) },
            })
          }
        }
      },
    }
  },
}
