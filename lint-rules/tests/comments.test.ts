import { noCommentedOutCode } from '../rules/no-commented-out-code.ts'
import { noPlaceholderComments } from '../rules/no-placeholder-comments.ts'
import { noRestatingComments } from '../rules/no-restating-comments.ts'
import { noSectionSeparators } from '../rules/no-section-separators.ts'
import { noStepComments } from '../rules/no-step-comments.ts'
import { testRule } from './testRule.ts'

testRule('no-commented-out-code', noCommentedOutCode, {
  valid: [
    '// class names are merged here\nconst a = 1',
    '// if (the cache is cold) we reload\nconst a = 1',
    '// await the result before closing\nconst a = 1',
    '// Kept for the old API fallback:\n// const old = load()\nconst a = 1',
    '/**\n * const system = await load()\n */\nconst a = 1',
    "const type = {\n  // title: 'Copilot', // Discord shows its own title\n  a: 1,\n}",
    '// return early\nconst a = 1',
    '// retries: three,\nconst a = 1',
    '// Example:\n// load(a)\nconst a = 1',
    'const a = 1 // load(a)',
  ],
  invalid: {
    messageId: 'noCode',
    codes: [
      '// const old = load()\nconst a = 1',
      'const embed = {\n  // color: Colors.Red,\n  a: 1,\n}',
      '// logger.info(message)\nconst a = 1',
      '// if (ready) {\n//   start()\n// }\nconst a = 1',
      '/* return total; */\nconst a = 1',
      '// return load(a)\nconst a = 1',
      '// Old version:\n// load(a)\nconst a = 1',
    ],
  },
})

testRule('no-placeholder-comments', noPlaceholderComments, {
  valid: [
    '// Loads the rest of the page\nconst a = 1',
    '// Same as before the migration, since rows keep IDs\nconst a = 1',
    '// Truncated for readability in logs\nconst a = 1',
    "const text = '// ... existing code ...'",
  ],
  invalid: {
    messageId: 'noPlaceholder',
    codes: [
      '// ... existing code ...\nconst a = 1',
      '// TODO: implement\nconst a = 1',
      '// Same as above\nconst a = 1',
      '// Omitted for brevity\nconst a = 1',
      '// In a real application this reads the database\nconst a = 1',
    ],
  },
})

testRule('no-section-separators', noSectionSeparators, {
  valid: ['// a === b means equal\nconst a = 1', '/**\n * ---\n * Table\n */\nconst a = 1'],
  invalid: {
    messageId: 'noSeparator',
    codes: [
      '// ----------\nconst a = 1',
      '// --- Helpers\nconst a = 1',
      '// Helpers ------\nconst a = 1',
      '// ── Helpers ──\nconst a = 1',
    ],
  },
})

testRule('no-step-comments', noStepComments, {
  valid: [
    '// The order matters:\n// 1. Lock the row\n// 2. Update it\nconst a = 1',
    '// 500 ms is the slowest reply seen\nconst a = 1',
  ],
  invalid: {
    messageId: 'noStep',
    codes: [
      '// Step 1: Validate\nconst a = 1',
      '// 1. Load the system\nconst a = 1',
      '// Step 2: Validate\n// the whole message\nconst a = 1',
    ],
  },
})

testRule('no-restating-comments', noRestatingComments, {
  valid: [
    '// Tooltips\nconst tooltips = load()',
    '// Get the user, because the token can be stale\nconst user = getUser()',
    '// Normalize distance (0 to 1)\nconst distance = normalizeDistance()',
    '// Return the user\nexpect(user).toBe(1)',
    'const a = {\n  // Get the user\n  getUser,\n}',
    '/** Skips rows that would revert a recent change. */\nconst upsertRows = () => 1',
    '/** Finds the station that sold the most fuel */\nconst findStationId = (name: string) => name',
  ],
  invalid: {
    messageId: 'restatesCode',
    codes: [
      '// Get the user\nconst user = getUser()',
      '// This function gets the user\nfunction getUser() {}',
      '// Create a new client\nconst client = new Client()',
      'foo() // note\n// Return the result\nconst result = returnResult()',
      '/** Finds a faction ID by name */\nconst findFactionId = async (client: Client, name: string) => name',
      '/**\n * Creates a map of faction names to their IDs\n */\nexport const createFactionIdMap = (factions: { id: string; name: string }[]) => factions',
      '/** Checks if a system is locked */\nfunction isSystemLocked(system: System) {\n  return system.locked\n}',
    ],
  },
})
