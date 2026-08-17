import { appendFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export interface LogMeta {
  [key: string]: unknown
}

const LEVELS: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
}

const LEVEL_LABEL: Record<LogLevel, string> = {
  debug: 'DEBUG',
  info: 'INFO',
  warn: 'WARN',
  error: 'ERROR',
}

const LOG_DIR = process.env.LOG_DIR ?? join(process.cwd(), 'logs')
const MIN_LEVEL: LogLevel =
  (process.env.LOG_LEVEL as LogLevel | undefined) ?? 'info'
const MIN_LEVEL_NUM = LEVELS[MIN_LEVEL] ?? LEVELS.info
const IS_EDGE = process.env.NEXT_RUNTIME === 'edge'

function dayKey(d = new Date()): string {
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function formatLine(
  level: LogLevel,
  context: string | undefined,
  message: string,
  meta: LogMeta | undefined,
): string {
  const ts = new Date().toISOString()
  const ctx = context ? ` [${context}]` : ''
  // 2.12: redacción automática de campos conocidos de PII antes de
  // serializar a disco/console. Reduce la huella de emails/teléfonos
  // en logs/{date}.log.
  const safeMeta = redactPii(meta)
  const tail =
    safeMeta && Object.keys(safeMeta).length > 0 ? ` ${JSON.stringify(safeMeta)}` : ''
  return `[${ts}] [${LEVEL_LABEL[level]}]${ctx} ${message}${tail}\n`
}

const PII_KEYS = new Set([
  'email',
  'user_email',
  'customer_email',
  'authEmail',
  'phone',
  'phone_number',
  'customer_phone',
])

function redactPii(meta: LogMeta | undefined): LogMeta | undefined {
  if (!meta) return meta
  const out: LogMeta = {}
  for (const [key, value] of Object.entries(meta)) {
    if (PII_KEYS.has(key)) {
      out[key] = maskValue(value)
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      out[key] = redactPii(value as LogMeta)
    } else {
      out[key] = value
    }
  }
  return out
}

function maskValue(value: unknown): string {
  if (typeof value !== 'string') return '[REDACTED]'
  if (value.length === 0) return ''
  if (value.includes('@')) {
    const [local, domain] = value.split('@')
    if (!domain) return '[REDACTED_EMAIL]'
    return `${local.slice(0, 2)}***@${domain}`
  }
  if (value.length <= 4) return '***'
  return `${value.slice(0, 2)}***${value.slice(-2)}`
}

let fileLoggingBroken = false

async function writeToFile(line: string): Promise<void> {
  if (fileLoggingBroken) return
  try {
    await mkdir(LOG_DIR, { recursive: true })
  } catch {
  }
  try {
    await appendFile(join(LOG_DIR, `${dayKey()}.log`), line, 'utf8')
  } catch {
    fileLoggingBroken = true
  }
}

type Parsed = {
  context: string | undefined
  message: string
  meta: LogMeta | undefined
}

function parseArgs(
  a: string,
  b?: string | LogMeta,
  c?: LogMeta,
): Parsed {
  if (b === undefined) {
    return { context: undefined, message: a, meta: undefined }
  }
  if (typeof b === 'string') {
    return { context: a, message: b, meta: c }
  }
  return { context: undefined, message: a, meta: b }
}

function emit(level: LogLevel, args: Parsed): void {
  if (LEVELS[level] < MIN_LEVEL_NUM) return

  const line = formatLine(level, args.context, args.message, args.meta)

  const consoleFn =
    level === 'error'
      ? console.error
      : level === 'warn'
        ? console.warn
        : level === 'debug'
          ? console.debug
          : console.info
  consoleFn(line.trimEnd())

  if (!IS_EDGE) {
    void writeToFile(line)
  }
}

type LogFn = {
  (message: string, meta?: LogMeta): void
  (context: string, message: string, meta?: LogMeta): void
}

function makeLogFn(level: LogLevel): LogFn {
  const fn = ((a: string, b?: string | LogMeta, c?: LogMeta) => {
    emit(level, parseArgs(a, b, c))
  }) as LogFn
  return fn
}

export const logger = {
  debug: makeLogFn('debug'),
  info: makeLogFn('info'),
  warn: makeLogFn('warn'),
  error: makeLogFn('error'),
}

export function throwLogged(
  context: string,
  message: string,
  cause?: unknown,
  extra?: LogMeta,
): never {
  const errMsg =
    cause instanceof Error
      ? cause.message
      : cause && typeof cause === 'object' && 'message' in cause
        ? String((cause as { message: unknown }).message)
        : cause == null
          ? 'Error desconocido'
          : String(cause)
  logger.error(context, message, { error: errMsg, ...extra })
  throw new Error(`${message}: ${errMsg}`)
}
