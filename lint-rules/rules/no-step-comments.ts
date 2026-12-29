import type { Rule } from '@oxlint/plugins'

const STEP_PATTERN = /^\s*(?:step|phase|stage)\s+\d+\s*[:.)\-–—]/i
const NUMBERED_PATTERN = /^\s*\d+[.)]\s+[A-Za-z]/

export const noStepComments: Rule = {
  meta: {
    type: 'problem',
    docs: { description: 'Ban numbered step comments such as `// Step 1:` or `// 1. Load`' },
    messages: {
      noStep:
        'Remove the step number. Say why the block is needed, or move each step into a function with a clear name.',
    },
    schema: [],
  },
  create(context) {
    const comments = context.sourceCode.getAllComments()
    const isPartOfList = (line: number) =>
      comments.some(({ loc }) => loc.end.line === line - 1 || loc.start.line === line + 1)

    return {
      Program() {
        for (const comment of comments) {
          // A doc comment may list the steps of an algorithm.
          if (comment.value.includes('\n')) {
            continue
          }
          const isStep =
            STEP_PATTERN.test(comment.value) ||
            (NUMBERED_PATTERN.test(comment.value) && !isPartOfList(comment.loc.start.line))
          if (isStep) {
            context.report({ loc: comment.loc, messageId: 'noStep' })
          }
        }
      },
    }
  },
}
