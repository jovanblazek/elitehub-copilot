import type { Plugin } from '@oxlint/plugins'
import { noCommentedOutCode } from './rules/no-commented-out-code.ts'
import { noDisableComments } from './rules/no-disable-comments.ts'
import { noDroppedLogArguments } from './rules/no-dropped-log-arguments.ts'
import { noPlaceholderComments } from './rules/no-placeholder-comments.ts'
import { noRestatingComments } from './rules/no-restating-comments.ts'
import { noSectionSeparators } from './rules/no-section-separators.ts'
import { noStepComments } from './rules/no-step-comments.ts'
import { noUnsafeCast } from './rules/no-unsafe-cast.ts'
import { requireLogLabel } from './rules/require-log-label.ts'

// Oxlint loads this folder without a build, so imports here end in `.ts`.
const LocalPlugin: Plugin = {
  meta: { name: 'local' },
  rules: {
    'no-commented-out-code': noCommentedOutCode,
    'no-disable-comments': noDisableComments,
    'no-dropped-log-arguments': noDroppedLogArguments,
    'no-placeholder-comments': noPlaceholderComments,
    'no-restating-comments': noRestatingComments,
    'no-section-separators': noSectionSeparators,
    'no-step-comments': noStepComments,
    'no-unsafe-cast': noUnsafeCast,
    'require-log-label': requireLogLabel,
  },
}

export default LocalPlugin
