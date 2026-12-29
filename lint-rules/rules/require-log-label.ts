import type { Rule } from '@oxlint/plugins'
import { isLogCall, literalStart } from '../logging.ts'

export const requireLogLabel: Rule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Require a component label such as `[Redis]` at the start of log messages',
    },
    messages: {
      noLabel: 'Start the log message with a component label, such as `[Redis]` or `[BullMQ]`.',
    },
    schema: [],
  },
  create(context) {
    return {
      CallExpression(node) {
        if (!isLogCall(node)) {
          return
        }
        // Pino takes either `(message)` or `(context, message)`.
        const [first, second] = node.arguments
        const message = literalStart(first) ?? literalStart(second)
        if (message !== undefined && !/^\[[^\]]+\] /.test(message)) {
          context.report({ node, messageId: 'noLabel' })
        }
      },
    }
  },
}
