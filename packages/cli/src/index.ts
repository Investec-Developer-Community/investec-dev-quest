#!/usr/bin/env node
import { config as loadEnv } from 'dotenv'
import { join } from 'path'
import { program } from 'commander'
import { EXIT_CODES } from '@investec-game/shared'
import { ProgressStoreError } from './db/progress.js'
import { p, pc } from './ui/theme.js'
import { REPO_ROOT } from './paths.js'
import { runPreflightChecks } from './preflight.js'
import { registerLevelCommand } from './commands/level.js'
import { registerTestCommand } from './commands/test.js'
import { registerHintCommand } from './commands/hint.js'
import { registerResetCommand } from './commands/reset.js'
import { registerStatusCommand } from './commands/status.js'
import { registerWatchCommand } from './commands/watch.js'
import { registerReferenceCommand } from './commands/reference.js'
import { registerJournalCommand } from './commands/journal.js'
import { registerExplainCommand } from './commands/explain.js'
import { registerMapCommand } from './commands/map.js'
import { registerCertificateCommand } from './commands/certificate.js'
import { registerClaimCommand } from './commands/claim.js'
import { registerStartCommand } from './commands/start.js'
import { registerBadgeCommand } from './commands/badge.js'
import { CLI_VERSION } from './version.js'

loadEnv({ path: join(REPO_ROOT, '.env') })

runPreflightChecks()

program
  .name('investec-game')
  .description('A local-first developer game for the Investec developer community')
  .version(CLI_VERSION)
  .showHelpAfterError('(run with --help for usage examples)')

registerStartCommand(program)
registerLevelCommand(program)
registerTestCommand(program)
registerHintCommand(program)
registerResetCommand(program)
registerStatusCommand(program)
registerWatchCommand(program)
registerReferenceCommand(program)
registerJournalCommand(program)
registerExplainCommand(program)
registerMapCommand(program)
registerCertificateCommand(program)
registerClaimCommand(program)
registerBadgeCommand(program)

// Bare `pnpm game` starts or continues the campaign instead of printing help.
const argv = process.argv.length <= 2 ? [...process.argv, 'start'] : process.argv

try {
  await program.parseAsync(argv)
} catch (error) {
  if (!(error instanceof ProgressStoreError)) throw error
  p.cancel(pc.red(error.message))
  process.exitCode = EXIT_CODES.USAGE_ERROR
}
