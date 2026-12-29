import type { ESTree, Rule } from '@oxlint/plugins'

type Cast = ESTree.TSAsExpression | ESTree.TSTypeAssertion

const isCast = (node: ESTree.Node): node is Cast =>
  node.type === 'TSAsExpression' || node.type === 'TSTypeAssertion'

export const noUnsafeCast: Rule = {
  meta: {
    type: 'problem',
    docs: { description: 'Ban `value as unknown as Type` and `value as never`' },
    messages: {
      noUnsafeCast:
        'This cast turns off type checking. Fix the type, narrow the value, or parse it with a Zod schema.',
    },
    schema: [],
  },
  create(context) {
    const checkCast = (node: Cast) => {
      const { expression, typeAnnotation } = node
      const isDoubleAssertion =
        isCast(expression) &&
        ['TSUnknownKeyword', 'TSAnyKeyword'].includes(expression.typeAnnotation.type)
      if (isDoubleAssertion || typeAnnotation.type === 'TSNeverKeyword') {
        context.report({ node, messageId: 'noUnsafeCast' })
      }
    }

    return { TSAsExpression: checkCast, TSTypeAssertion: checkCast }
  },
}
