/** @type {import('dependency-cruiser').IConfiguration} */
export default {
  forbidden: [
    {
      name: 'no-circular',
      comment: 'Files that import each other, even only for types, can not be understood alone.',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-folder-cycles',
      comment:
        'Sibling folders that import each other are one module. Merge them or extract the shared part.',
      severity: 'error',
      scope: 'folder',
      // The SSE manager adds jobs to the queues, and the queue processors read its event types.
      from: { pathNot: '^src/(mq|realtime)(/|$)' },
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: true,
  },
}
