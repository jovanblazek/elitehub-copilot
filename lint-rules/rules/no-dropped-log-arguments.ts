import type { Rule } from '@oxlint/plugins'
import { isLogCall, literalText } from '../logging.ts'

const PLACEHOLDER_PATTERN = /%[sdifjoOc]/g

export const noDroppedLogArguments: Rule = {
  meta: {
    type: 'problem',
    docs: { description: 'Ban log arguments that Pino silently leaves out of the output' },
    messages: {
      dropped:
        'Pino ignores arguments after the message. Pass the error or context first: `logger.error(error, message)`.',
    },
    schema: [],
  },
  create(context) {
    return {
      CallExpression(node) {
        if (!isLogCall(node)) {
          return
        }
        const [first, second] = node.arguments
        const isMessageFirst = literalText(first) !== undefined
        const message = literalText(first) ?? literalText(second)
        if (message === undefined) {
          return
        }
        const extraArguments = node.arguments.length - (isMessageFirst ? 1 : 2)
        const placeholders = message.match(PLACEHOLDER_PATTERN)?.length ?? 0
        if (extraArguments > placeholders) {
          context.report({ node, messageId: 'dropped' })
        }
      },
    }
  },
}
