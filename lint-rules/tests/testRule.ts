import type { Rule } from '@oxlint/plugins'
import { describe, it } from 'node:test'
import { RuleTester } from 'oxlint/plugins-dev'

RuleTester.describe = (name, run) => {
  void describe(name, run)
}
RuleTester.it = (name, run) => {
  void it(name, run)
}

export function testRule(
  name: string,
  rule: Rule,
  { valid, invalid }: { valid: string[]; invalid: { messageId: string; codes: string[] } }
) {
  new RuleTester({ languageOptions: { parserOptions: { lang: 'ts' } } }).run(name, rule, {
    valid,
    invalid: invalid.codes.map((code) => ({ code, errors: [{ messageId: invalid.messageId }] })),
  })
}
