import type { Comment, Context } from '@oxlint/plugins'

export function isDocComment(comment: Comment) {
  return comment.type === 'Block' && comment.value.startsWith('*')
}

export function textLines(comment: Comment) {
  return comment.value
    .split('\n')
    .map((line) => line.replace(/^\s*\*?\s*/, '').trim())
    .filter(Boolean)
}

/** A comment after code is a note on that code, so rules about standalone comments skip it. */
export function isOnOwnLine(context: Context, comment: Comment) {
  const { start } = comment.loc
  const textBefore = (context.sourceCode.lines[start.line - 1] ?? '').slice(0, start.column).trim()
  return textBefore === '' || textBefore === '{'
}
