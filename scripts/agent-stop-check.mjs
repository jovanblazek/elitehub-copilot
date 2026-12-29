// Claude Code and Codex run this before an agent finishes, and read the JSON reply from stdout.
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CHECKS = ['typecheck', 'lint', 'format:check', 'depcruise', 'knip']
const MAX_OUTPUT_PER_CHECK = 10_000

const readStdinJson = () => {
  try {
    return JSON.parse(readFileSync(0, 'utf8'))
  } catch {
    return {}
  }
}

const git = (cwd, args) => {
  const { status, stdout } = spawnSync('git', args, { cwd, encoding: 'utf8' })
  return status === 0 ? stdout.trim() : null
}

/** Returns the output of a failed check, or `null` when it passes. */
const runCheck = async (cwd, script) =>
  new Promise((resolve) => {
    let output = ''
    const child = spawn('pnpm', ['run', '--silent', script], {
      cwd,
      env: { ...process.env, FORCE_COLOR: '0' },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    const collect = (chunk) => {
      output += chunk
    }
    child.stdout.on('data', collect)
    child.stderr.on('data', collect)
    child.on('error', (error) => resolve(`pnpm run ${script}\n${error.message}`))
    child.on('close', (code) =>
      resolve(code === 0 ? null : `pnpm run ${script}\n${output.slice(-MAX_OUTPUT_PER_CHECK)}`)
    )
  })

/** Timings and line order change between runs of the same failure. */
const toComparable = (report) =>
  report
    .replaceAll(/\d+(?:\.\d+)?m?s\b/g, '')
    .split('\n')
    .toSorted()
    .join('\n')

const { session_id: sessionId = 'unknown', cwd = process.cwd() } = readStdinJson()
const repoRoot = git(cwd, ['rev-parse', '--show-toplevel']) ?? cwd
const lastReportFile = join(tmpdir(), `copilot-agent-stop-check-${sessionId}.txt`)

// A failed git command, such as a missing origin/main, counts as a change.
const hasChanges =
  git(repoRoot, ['status', '--porcelain']) !== '' ||
  git(repoRoot, ['rev-list', '-1', 'origin/main..HEAD']) !== ''
if (!hasChanges) {
  process.exit(0)
}

const isReady = ['node_modules/.bin/oxlint', 'src/graphql/generated'].every((path) =>
  existsSync(join(repoRoot, path))
)
const results = isReady
  ? await Promise.all(CHECKS.map(async (script) => runCheck(repoRoot, script)))
  : ['The checks can not run yet. Run `pnpm install && pnpm run build`, then finish again.']
const report = results.filter(Boolean).join('\n\n')

if (!report) {
  rmSync(lastReportFile, { force: true })
  process.exit(0)
}

// The same failure twice in a row means the agent can not fix it, so it may stop.
const comparable = toComparable(report)
const isRepeated = existsSync(lastReportFile) && readFileSync(lastReportFile, 'utf8') === comparable
writeFileSync(lastReportFile, comparable)

process.stdout.write(
  JSON.stringify(
    isRepeated
      ? { systemMessage: `The code checks still fail:\n\n${report}` }
      : {
          decision: 'block',
          reason: `Code checks failed. Fix the code, and do not turn off or loosen a rule to pass. If a finding is intentional or was there before, say so.\n\n${report}`,
        }
  )
)
