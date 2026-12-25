import fs from 'node:fs'
const lock = JSON.parse(fs.readFileSync('package-lock.json'))
const rows = Object.entries(lock.packages).filter(([k]) => k).map(([k, v]) => [k.split('node_modules/').pop(), v.version, v.license ?? 'UNKNOWN'])
fs.writeFileSync('../THIRD_PARTY_NOTICES.md', '# Third-party packages\n\n| Package | Version | License |\n|---|---|---|\n' + rows.map(r => `| ${r.join(' | ')} |`).join('\n') + '\n')
console.log('Licenses:', [...new Set(rows.map(r => r[2]))].join(', '))
