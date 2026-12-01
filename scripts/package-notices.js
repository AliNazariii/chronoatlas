import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'))
const notices = []
for (const [dir, entry] of Object.entries(lock.packages)) {
  if (!dir || entry.dev) continue
  const files = readdirSync(dir).filter((name) =>
    /^(license|licence|copying)(\.|$)/i.test(name),
  )
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
  for (const file of files)
    notices.push(
      pkg.name +
        ' ' +
        pkg.version +
        '\n' +
        readFileSync(join(dir, file), 'utf8').trim(),
    )
}
writeFileSync(
  'dist/THIRD_PARTY.txt',
  notices.join('\n\n' + '='.repeat(64) + '\n\n') + '\n',
)
