import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Advice for the React Compiler, which this site doesn't use. Several components read the browser right after
    // the ready-made page appears (saved favourites, today's date), which these rules point out. Shown, not blocking.
    rules: { 'react-hooks/set-state-in-effect': 'warn', 'react-hooks/refs': 'warn', 'react-hooks/purity': 'warn' },
  },
  {
    // The Fit Builder is plain browser code, written compactly: `a && b()` and `x ? y() : z()` are fine there.
    files: ['public/fit-builder/*.js'],
    rules: { '@typescript-eslint/no-unused-expressions': 'off', 'no-undef': 'off' },
  },
  // Code from other projects, kept as published.
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts', 'public/fit-builder/*.mjs']),
])
