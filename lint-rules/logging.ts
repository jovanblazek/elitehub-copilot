import type { ESTree } from '@oxlint/plugins'

const LOG_METHODS = new Set(['trace', 'debug', 'info', 'warn', 'error', 'fatal'])

export function isLogCall({ callee }: ESTree.CallExpression) {
  return (
    callee.type === 'MemberExpression' &&
    callee.object.type === 'Identifier' &&
    callee.object.name === 'logger' &&
    callee.property.type === 'Identifier' &&
    LOG_METHODS.has(callee.property.name)
  )
}

/** The text up to the first `${}` of a template, which is enough to see how a message starts. */
export function literalStart(node: ESTree.Node | undefined) {
  if (node?.type === 'Literal' && typeof node.value === 'string') {
    return node.value
  }
  return node?.type === 'TemplateLiteral' ? node.quasis[0]?.value.raw : undefined
}

/** Every literal part of a message, or `undefined` if the node is not a string literal. */
export function literalText(node: ESTree.Node | undefined) {
  return node?.type === 'TemplateLiteral'
    ? node.quasis.map(({ value }) => value.raw).join('')
    : literalStart(node)
}
