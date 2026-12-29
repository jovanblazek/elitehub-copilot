import type { Comment, ESTree, Rule } from '@oxlint/plugins'
import { isDocComment, isOnOwnLine, textLines } from '../comments.ts'

/** A longer comment usually says more than the code does. */
const MAX_WORDS = 8
const MAX_DOC_COMMENT_WORDS = 14

/** Words that state a reason, an order, a condition or a constraint, which the code cannot show. */
const REASON_PATTERN =
  /\b(?:because|since|so|why|otherwise|instead|unless|until|only|except|even|avoid|prevent|workaround|hack|bug|must|should|needs?|requires?|ensures?|assumes?|important|note|never|always|still|yet|fallback|legacy|deprecated|temporary|later|again|already|first|last|before|after|once|when|if|without|not|no)\b/i

/** Characters that usually add a detail that the code does not show. */
const DETAIL_PATTERN = /[\d()'"`:?]/

/** Restating comments start with a verb. A comment without one, such as `// Tooltips`, is a label. */
const VERBS = new Set(
  'add append apply assign attach build calculate call cancel check determine clean clear clone close collect combine compare compute configure connect construct convert copy count create decode define delete destroy detect disable dispatch emit enable encode execute extract fetch fill filter find flatten format generate get group handle import increment initialize init insert invoke iterate join load log loop make map mark merge normalize notify open parse persist prepare process publish push query read refresh register remove replace request reset resolve restore retrieve return run save schedule select send serialize set setup sort split start stop store submit subscribe sync throw toggle track transform trigger trim unsubscribe update upsert validate verify wait wrap write'.split(
    ' '
  )
)

const STOP_WORDS = new Set(
  'a an the to of for and or in on at by with from into onto as is are be been it its this that these those all any each our we us you your i my new now then here there up out their given'.split(
    ' '
  )
)

const SYNONYMS = new Map([
  ['get', ['fetch', 'load', 'read', 'find', 'select', 'query', 'resolve', 'extract']],
  ['fetch', ['get', 'load', 'query', 'request', 'select']],
  ['load', ['get', 'fetch', 'read', 'import']],
  ['retrieve', ['get', 'fetch', 'load', 'find', 'select']],
  ['find', ['get', 'search', 'lookup', 'filter', 'select']],
  ['create', ['<new>', 'make', 'build', 'add', 'insert', 'init']],
  ['build', ['create', 'make', '<new>']],
  ['add', ['push', 'append', 'insert', 'set', 'create']],
  ['remove', ['delete', 'filter', 'splice', 'drop', 'clear']],
  ['delete', ['remove', 'destroy', 'drop', 'clear']],
  ['update', ['set', 'save', 'upsert', '<assignment>']],
  ['set', ['<assignment>', 'update']],
  ['save', ['set', 'store', 'persist', 'write', 'update', 'insert']],
  ['store', ['set', 'save', 'cache']],
  ['check', ['<if>', 'is', 'has', 'can', 'should', 'validate', 'verify']],
  ['validate', ['check', 'verify', 'parse', 'assert']],
  ['verify', ['check', 'validate', 'assert']],
  ['initialize', ['init', 'setup', 'create', '<new>']],
  ['return', ['<return>']],
  ['call', ['invoke', 'run']],
  ['run', ['call', 'execute', 'invoke']],
  ['handle', ['on', 'handler', 'process']],
  ['convert', ['to', 'map', 'parse', 'transform', 'format']],
  ['transform', ['map', 'convert', 'to']],
  ['loop', ['<loop>']],
  ['iterate', ['<loop>']],
  ['wait', ['<await>']],
  ['send', ['post', 'emit', 'dispatch', 'publish', 'write']],
])

/** Syntax that a comment verb can describe, such as `// Create the client` above `new Client()`. */
const SYNTAX_PATTERNS = new Map([
  ['<new>', /\bnew\s+[\w$]/],
  ['<if>', /^\s*if\s*\(/],
  ['<return>', /^\s*return\b/],
  ['<await>', /\bawait\s/],
  ['<loop>', /^\s*(?:for|while)\s*\(|\.forEach\(/],
  // An assignment to an existing value, not a declaration
  ['<assignment>', /^\s*(?!const\b|let\b|var\b)[\w$.[\]]+\s*[-+]?=[^=>]/],
])

function splitIntoWords(text: string) {
  const separated = text
    .replaceAll(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replaceAll(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
  return (separated.match(/[A-Za-z]+/g) ?? []).map((word) => word.toLowerCase())
}

function stem(word: string) {
  return word.length > 3 ? word.replace(/(?:ing|ed|es|s|e)$/, '') : word.replace(/^ids$/, 'id')
}

function isSameWord(first: string, second: string) {
  const firstStem = stem(first)
  const secondStem = stem(second)
  return (
    firstStem === secondStem ||
    (Math.min(firstStem.length, secondStem.length) >= 4 &&
      (firstStem.startsWith(secondStem) || secondStem.startsWith(firstStem)))
  )
}

function findVerb(word: string) {
  return [word, word.replace(/s$/, ''), word.replace(/es$/, '')].find((form) => VERBS.has(form))
}

function restatesCode(comment: string, code: string, maxWords: number) {
  // "Checks if the user is active" states a condition, but only the one that the code tests.
  const text = comment
    .replace(/^this (?:function|method|helper|class)\s+/i, '')
    .replace(/^(checks?|determines?|returns?) (?:if|whether)\b/i, '$1')
  if (REASON_PATTERN.test(text) || DETAIL_PATTERN.test(text)) {
    return false
  }
  const [firstWord = '', ...otherWords] = splitIntoWords(text)
  const verb = findVerb(firstWord)
  if (!verb || otherWords.length >= maxWords) {
    return false
  }

  const contentWords = [verb, ...otherWords].filter((word) => !STOP_WORDS.has(word))
  const codeWords = [
    ...splitIntoWords(code),
    ...[...SYNTAX_PATTERNS].filter(([, pattern]) => pattern.test(code)).map(([name]) => name),
  ]
  const missingWords = contentWords.filter(
    (word) =>
      !codeWords.some(
        (codeWord) => isSameWord(word, codeWord) || SYNONYMS.get(word)?.includes(codeWord)
      )
  )
  // A longer comment may add one filler word, such as "Get messages for the thread" above `findMessages()`.
  return missingWords.length === 0 || (missingWords.length === 1 && contentWords.length >= 3)
}

function functionBody(node: ESTree.Node) {
  if (node.type === 'FunctionDeclaration') {
    return node.body
  }
  if (node.type === 'MethodDefinition') {
    return node.value.body
  }
  if (node.type === 'VariableDeclaration') {
    const init = node.declarations[0]?.init
    return init?.type === 'ArrowFunctionExpression' || init?.type === 'FunctionExpression'
      ? init.body
      : null
  }
  return null
}

export const noRestatingComments: Rule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Ban comments that only repeat the code or function signature below them',
    },
    messages: {
      restatesCode:
        'Delete the comment, because the code below says the same. If the code needs a comment, say why it does this.',
    },
    schema: [],
  },
  create(context) {
    const { sourceCode } = context
    /**
     * A comment above a property, a type member or a `case` can label a group, so only the
     * statements and functions collected here are compared.
     */
    const statementLines = new Set<number>()
    const signatures = new Map<number, string>()

    const rememberStatement = (node: ESTree.Node) => {
      const startLine = node.loc.start.line
      statementLines.add(startLine)
      const body = functionBody(node)
      if (body) {
        signatures.set(startLine, sourceCode.text.slice(node.range[0], body.range[0]))
      }
    }

    const isRestating = (comment: Comment, commentLines: Set<number>) => {
      const nextLineNumber = comment.loc.end.line + 1
      const nextLine = sourceCode.lines[nextLineNumber - 1] ?? ''
      const text = textLines(comment).join(' ')

      if (isDocComment(comment)) {
        const signature = signatures.get(nextLineNumber)
        return signature !== undefined && restatesCode(text, signature, MAX_DOC_COMMENT_WORDS)
      }
      return (
        comment.loc.start.line === comment.loc.end.line &&
        isOnOwnLine(context, comment) &&
        // A comment below another comment is part of a longer note.
        !commentLines.has(comment.loc.start.line - 1) &&
        statementLines.has(nextLineNumber) &&
        // In a test, a comment above an assertion names what the test checks.
        !/^\s*(?:await\s+)?expect\b/.test(nextLine) &&
        restatesCode(text, nextLine, MAX_WORDS)
      )
    }

    return {
      ExpressionStatement: rememberStatement,
      ForInStatement: rememberStatement,
      ForOfStatement: rememberStatement,
      ForStatement: rememberStatement,
      FunctionDeclaration: rememberStatement,
      IfStatement: rememberStatement,
      MethodDefinition: rememberStatement,
      ReturnStatement: rememberStatement,
      ThrowStatement: rememberStatement,
      VariableDeclaration: rememberStatement,
      WhileStatement: rememberStatement,
      'Program:exit'() {
        const comments = sourceCode.getAllComments()
        const commentLines = new Set(
          comments
            .filter((comment) => isOnOwnLine(context, comment))
            .map((comment) => comment.loc.end.line)
        )
        for (const comment of comments) {
          if (isRestating(comment, commentLines)) {
            context.report({ loc: comment.loc, messageId: 'restatesCode' })
          }
        }
      },
    }
  },
}
