#!/usr/bin/env node
import { readdir, mkdir, rm, stat } from 'node:fs/promises'
import { createWriteStream } from 'node:fs'
import { join, resolve } from 'node:path'
import { ZipArchive } from 'archiver'

const LOG_DIR = resolve(process.env.LOG_DIR ?? join(process.cwd(), 'logs'))
const ARCHIVE_DIR = join(LOG_DIR, 'archive')

const MONTH_RE = /^(\d{4})-(\d{2})$/

function printUsage() {
  console.log(`
Usage: yarn archive-logs [YYYY-MM] [--remove]

Arguments:
  YYYY-MM    Mes a archivar. Si se omite, usa el mes anterior.

Options:
  --remove   Borra los .log originales después de zipearlos.
  --help     Muestra esta ayuda.

Examples:
  yarn archive-logs            # archiva el mes anterior
  yarn archive-logs 2026-07    # archiva julio 2026
  yarn archive-logs 2026-07 --remove
`)
}

function previousMonth(now = new Date()) {
  const y = now.getUTCFullYear()
  const m = now.getUTCMonth()
  const prev = new Date(Date.UTC(y, m - 1, 1))
  const yy = prev.getUTCFullYear()
  const mm = String(prev.getUTCMonth() + 1).padStart(2, '0')
  return `${yy}-${mm}`
}

async function listLogFiles(monthKey) {
  let entries
  try {
    entries = await readdir(LOG_DIR)
  } catch (err) {
    if (err.code === 'ENOENT') return []
    throw err
  }
  const prefix = `${monthKey}-`
  const matches = []
  for (const name of entries) {
    if (!name.startsWith(prefix) || !name.endsWith('.log')) continue
    const full = join(LOG_DIR, name)
    const st = await stat(full)
    if (st.isFile()) matches.push({ path: full, name })
  }
  return matches.sort((a, b) => a.name.localeCompare(b.name))
}

async function archiveMonth(monthKey, removeOriginals) {
  const files = await listLogFiles(monthKey)
  if (files.length === 0) {
    console.log(`No se encontraron logs para ${monthKey} en ${LOG_DIR}`)
    return 0
  }

  await mkdir(ARCHIVE_DIR, { recursive: true })
  const zipName = `logs-${monthKey}.zip`
  const zipPath = join(ARCHIVE_DIR, zipName)

  await new Promise((resolveZip, rejectZip) => {
    const output = createWriteStream(zipPath)
    const archive = new ZipArchive({ zlib: { level: 9 } })
    output.on('close', resolveZip)
    output.on('error', rejectZip)
    archive.on('warning', (err) => {
      if (err.code === 'ENOENT') console.warn('[archive] warning:', err)
      else rejectZip(err)
    })
    archive.on('error', rejectZip)
    archive.pipe(output)
    for (const f of files) archive.file(f.path, { name: f.name })
    archive.finalize()
  })

  const zipStat = await stat(zipPath)
  console.log(`✔ ${files.length} archivo(s) -> ${zipPath} (${zipStat.size} bytes)`)

  if (removeOriginals) {
    for (const f of files) await rm(f.path)
    console.log(`✔ Originales eliminados`)
  }
  return files.length
}

async function main() {
  const args = process.argv.slice(2)
  if (args.includes('--help') || args.includes('-h')) {
    printUsage()
    return
  }

  const removeOriginals = args.includes('--remove')
  const positional = args.filter((a) => !a.startsWith('--'))
  const month = positional[0] ?? previousMonth()

  if (!MONTH_RE.test(month)) {
    console.error(`Mes inválido: "${month}". Usa el formato YYYY-MM (ej. 2026-07).`)
    process.exit(1)
  }

  console.log(`LOG_DIR = ${LOG_DIR}`)
  const count = await archiveMonth(month, removeOriginals)
  if (count === 0) process.exit(2)
}

main().catch((err) => {
  console.error('[archive-logs] error:', err)
  process.exit(1)
})
