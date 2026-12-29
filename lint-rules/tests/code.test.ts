import { noDisableComments } from '../rules/no-disable-comments.ts'
import { noDroppedLogArguments } from '../rules/no-dropped-log-arguments.ts'
import { noUnsafeCast } from '../rules/no-unsafe-cast.ts'
import { requireLogLabel } from '../rules/require-log-label.ts'
import { testRule } from './testRule.ts'

testRule('no-disable-comments', noDisableComments, {
  valid: ['// Disable the button while saving\nrun()', "const text = '// oxlint-disable-line'"],
  invalid: {
    messageId: 'noDisableComment',
    codes: [
      '/* oxlint-disable */\nrun()',
      '/* eslint-disable no-console */\nrun()',
      'run() // oxlint-disable-line',
      'run()\n// oxlint-disable-next-line no-console -- A reason.\nrun()',
    ],
  },
})

testRule('no-unsafe-cast', noUnsafeCast, {
  valid: ['const a = value as string', 'const a = value as unknown'],
  invalid: {
    messageId: 'noUnsafeCast',
    codes: [
      'const a = value as unknown as string',
      'const a = value as any as string',
      'const a = value as never',
      'const a = <string>(<unknown>value)',
    ],
  },
})

testRule('require-log-label', requireLogLabel, {
  valid: [
    "logger.info('[Redis] Connected')",
    "logger.error(error, '[Redis] Failed')",
    'logger.info(`[BullMQ] Job: ${name}`)',
    'logger.info(message)',
    "console.info('Started')",
  ],
  invalid: {
    messageId: 'noLabel',
    codes: [
      "logger.info('Started')",
      "logger.error(error, 'Failed')",
      'logger.warn({ id }, `Failed ${id}`)',
    ],
  },
})

testRule('no-dropped-log-arguments', noDroppedLogArguments, {
  valid: [
    'logger.error(error)',
    "logger.error(error, 'Failed')",
    "logger.debug('URL: %s', url)",
    "logger.warn(error, 'Failed for %s in %s', name, guild)",
    "console.error('Failed', error)",
  ],
  invalid: {
    messageId: 'dropped',
    codes: [
      "logger.error('Failed', error)",
      'logger.warn(`Failed for ${name}`, error)',
      "logger.debug('URL: %s', url, error)",
      "logger.error(error, 'Failed', name)",
    ],
  },
})
