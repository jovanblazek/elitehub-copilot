module.exports = {
  hooks: {
    readPackage(pkg) {
      // The translations generator uses the compiler API that TypeScript 7 removed.
      if (pkg.name === 'typesafe-i18n') {
        delete pkg.peerDependencies.typescript
        pkg.dependencies = { ...pkg.dependencies, typescript: '6.0.3' }
      }
      return pkg
    },
  },
}
