import type { Rule } from '@oxlint/plugins'
import { textLines } from '../comments.ts'

const PLACEHOLDER_PATTERNS = [
  /\.{3}\s*(?:existing|rest of|remaining|previous|other)\b/i,
  /^TODO:?\s+implement(?:\s+this)?\.?$/i,
  /\b(?:add|your|put)\s+(?:\w+\s+)*(?:implementation|code|logic)\s+here\b/i,
  /\bimplementation\s+goes\s+here\b/i,
  /^add\s+\w+(?:\s+\w+)*\s+as\s+needed\b/i,
  /\b(?:abbreviated|omitted|truncated|removed)\s+for\s+(?:brevity|clarity|readability|simplicity)\.?\)?$/i,
  /^(?:similar\s+to|same(?:\s+pattern)?\s+as)\s+(?:above|before)\.?$/i,
  /^(?:TODO:?\s*)?continue\s+(?:\w+\s+){0,2}(?:from\s+)?here\b/i,
  /^see\s+(?:(?:implementation|example|code|details)\s+)?(?:above|below)(?:\s+for\s+\w+)?\.?$/i,
  /^add\s+more\s+validation\b/i,
  /^handle\s+(?:additional|more|other)\s+cases?\b/i,
  /\bcan\s+be\s+extended\s+in\s+the\s+future\b/i,
  /\bin\s+a\s+real\s+(?:app|application|implementation|scenario|world)\b/i,
]

export const noPlaceholderComments: Rule = {
  meta: {
    type: 'problem',
    docs: { description: 'Ban placeholder comments such as `// ... existing code ...`' },
    messages: {
      noPlaceholder:
        'Remove the placeholder. Write the code that it stands for, or say why the code here is enough.',
    },
    schema: [],
  },
  create(context) {
    return {
      Program() {
        for (const comment of context.sourceCode.getAllComments()) {
          const isPlaceholder = textLines(comment).some((line) =>
            PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(line))
          )
          if (isPlaceholder) {
            context.report({ loc: comment.loc, messageId: 'noPlaceholder' })
          }
        }
      },
    }
  },
}
