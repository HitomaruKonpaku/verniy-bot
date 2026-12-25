import { mkdirSync } from 'fs'
import path from 'path'
import winston, { format } from 'winston'
import DailyRotateFile from 'winston-daily-rotate-file'
import {
  LOGGER_CONSOLE_LEVEL,
  LOGGER_DATE_PATTERN,
  LOGGER_DIR,
  LOGGER_FILE_LEVEL,
  LOGGER_ZIP_ARCHIVE,
} from './constant/logger.constant'

const VALID_LOG_LEVELS = new Set([
  'error',
  'warn',
  'info',
  'http',
  'verbose',
  'debug',
  'silly',
])

const TRUTHY_VALUES = new Set(['true', '1', 'yes', 'on'])
const FALSY_VALUES = new Set(['false', '0', 'no', 'off'])
const UNLIMITED_VALUES = new Set(['0', 'none', 'unlimited', 'off', 'false'])

interface RotateTransportOptions {
  level: string
  dirname: string
  filename: string
  datePattern: string
  maxSize?: string | number
  maxFiles?: string | number
  zippedArchive: boolean
  auditFile: string
}

function parseLogLevel(value: string | undefined, fallback: string): string {
  const normalized = value?.trim().toLowerCase()
  if (normalized && VALID_LOG_LEVELS.has(normalized)) {
    return normalized
  }
  return fallback
}

function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  const normalized = value?.trim().toLowerCase()
  if (!normalized) {
    return fallback
  }
  if (TRUTHY_VALUES.has(normalized)) {
    return true
  }
  if (FALSY_VALUES.has(normalized)) {
    return false
  }
  return fallback
}

function parseOptionalMaxSize(
  value: string | undefined,
  fallback?: string | number,
): string | number | undefined {
  const normalized = value?.trim().toLowerCase().replace(/(kb|mb|gb)$/, (unit) => unit[0])
  if (!normalized) {
    return fallback
  }
  if (UNLIMITED_VALUES.has(normalized)) {
    return undefined
  }
  if (/^\d+[kmg]$/.test(normalized) && Number(normalized.slice(0, -1)) > 0) {
    return normalized
  }
  if (/^\d+$/.test(normalized)) {
    const bytes = Number(normalized)
    if (bytes > 0) {
      return bytes
    }
  }
  return fallback
}

function parseOptionalMaxFiles(value: string | undefined): string | number | undefined {
  const normalized = value?.trim().toLowerCase()
  if (!normalized || UNLIMITED_VALUES.has(normalized)) {
    return undefined
  }
  if (/^\d+d$/.test(normalized) && Number(normalized.slice(0, -1)) > 0) {
    return normalized
  }
  if (/^\d+$/.test(normalized)) {
    const count = Number(normalized)
    if (count > 0) {
      return count
    }
  }
  return undefined
}

function parseOptionalPositiveInt(value: string | undefined): number | undefined {
  const normalized = value?.trim().toLowerCase()
  if (!normalized || UNLIMITED_VALUES.has(normalized)) {
    return undefined
  }
  const parsed = Number(normalized)
  if (Number.isInteger(parsed) && parsed > 0) {
    return parsed
  }
  return undefined
}

let metaMaxLength: number | undefined = parseOptionalPositiveInt(process.env.LOG_META_MAX_LENGTH)

function serializeMetadata(metadata: unknown): string {
  if (!metadata || (typeof metadata === 'object' && !Object.keys(metadata as Record<string, unknown>).length)) {
    return ''
  }

  try {
    const seen = new WeakSet<object>()
    const serialized = JSON.stringify(metadata, (...args) => {
      const value = args[1]
      if (value instanceof Error) {
        return {
          name: value.name,
          message: value.message,
          ...(value.stack ? { stack: value.stack } : {}),
        }
      }
      if (typeof value === 'bigint') {
        return value.toString()
      }
      if (typeof value === 'object' && value !== null) {
        if (seen.has(value)) {
          return '[Circular]'
        }
        seen.add(value)
      }
      return value
    })
    if (!serialized) {
      return ''
    }
    if (metaMaxLength !== undefined && serialized.length > metaMaxLength) {
      const truncated = serialized.length - metaMaxLength
      return `${serialized.slice(0, metaMaxLength)}...[truncated ${truncated} chars]`
    }
    return serialized
  } catch {
    return '[Unserializable metadata]'
  }
}

function getPrintFormat() {
  return format.printf((info) => {
    const meta = serializeMetadata(info.metadata)
    const messageText = info.message !== undefined && info.message !== null ? String(info.message) : ''
    const stackText = typeof info.stack === 'string' ? info.stack : ''
    let headline = messageText
    if (stackText) {
      headline = stackText.includes(messageText)
        ? stackText
        : `${messageText} ${stackText}`.trim()
    }
    const content = [
      info.timestamp,
      [
        `[${info.level}]`,
        info.context ? `[${info.context}]` : '',
        headline,
      ].filter((v) => v).join(' '),
      meta,
    ].filter((v) => v).join(' | ')
    return content
  })
}

function getConsoleLevel(fallback = LOGGER_CONSOLE_LEVEL): string {
  return parseLogLevel(process.env.LOG_CONSOLE_LEVEL || process.env.LOG_LEVEL, fallback)
}

function getFileLevel(): string {
  return parseLogLevel(process.env.LOG_FILE_LEVEL || process.env.LOG_LEVEL, LOGGER_FILE_LEVEL)
}

function attachTransportErrorHandler(transport: DailyRotateFile) {
  // Crash if a log file cannot be written, as before: never run without log files
  const onError = (error: Error) => {
    process.stderr.write(`[Logger] File transport error: ${error.message}\n`)
    throw error
  }
  transport.on('error', onError)
  if (transport.logStream) {
    transport.logStream.on('error', onError)
  }
}

function createRotateTransport(options: RotateTransportOptions): DailyRotateFile {
  const transport = new DailyRotateFile({
    level: options.level,
    format: format.combine(getPrintFormat()),
    datePattern: options.datePattern,
    dirname: options.dirname,
    filename: options.filename,
    ...(options.maxSize !== undefined ? { maxSize: options.maxSize } : {}),
    ...(options.maxFiles !== undefined ? { maxFiles: options.maxFiles } : {}),
    zippedArchive: options.zippedArchive,
    auditFile: options.auditFile,
  })
  attachTransportErrorHandler(transport)
  return transport
}

const consoleTransport = new winston.transports.Console({
  level: getConsoleLevel(),
  format: format.combine(
    format.colorize(),
    getPrintFormat(),
  ),
})

const transports: winston.transport[] = [consoleTransport]
let appFileTransport: DailyRotateFile | null = null

if (parseBoolean(process.env.LOG_FILE_ENABLED, true)) {
  const envName = process.env.NODE_ENV || 'dev'
  const logDir = process.env.LOG_DIR?.trim() || LOGGER_DIR
  const datePattern = process.env.LOG_DATE_PATTERN?.trim() || LOGGER_DATE_PATTERN
  const zippedArchive = parseBoolean(process.env.LOG_ZIP_ARCHIVE, LOGGER_ZIP_ARCHIVE)

  // Crash at start if the log dir cannot be created: never run without log files
  mkdirSync(logDir, { recursive: true })

  appFileTransport = createRotateTransport({
    level: getFileLevel(),
    dirname: logDir,
    filename: `${envName}.%DATE%.log`,
    datePattern,
    // No size rotation by default: one file per day, gzip only on day change
    maxSize: parseOptionalMaxSize(process.env.LOG_MAX_SIZE),
    maxFiles: parseOptionalMaxFiles(process.env.LOG_MAX_FILES),
    zippedArchive,
    auditFile: path.join(logDir, `.${envName}-audit.json`),
  })

  const errorFileTransport = createRotateTransport({
    level: 'error',
    dirname: logDir,
    filename: `${envName}.%DATE%_error.log`,
    datePattern,
    maxSize: parseOptionalMaxSize(process.env.LOG_ERROR_MAX_SIZE),
    maxFiles: parseOptionalMaxFiles(process.env.LOG_ERROR_MAX_FILES),
    zippedArchive,
    auditFile: path.join(logDir, `.${envName}_error-audit.json`),
  })

  transports.push(appFileTransport, errorFileTransport)
}

const logger = winston.createLogger({
  format: format.combine(
    format.errors({ stack: true }),
    format.timestamp(),
    format.metadata({ fillExcept: ['timestamp', 'level', 'message', 'stack'] }),
    format((info) => Object.assign(info, { level: info.level.toUpperCase() }))(),
    format((info) => {
      const metadata = info.metadata as Record<string, unknown>
      if (metadata?.context) {
        Object.assign(info, { context: metadata.context })
        delete metadata.context
      }
      return info
    })(),
  ),
  transports,
})

let debugConsoleForced = false

function toggleDebugConsole() {
  debugConsoleForced = true
  consoleTransport.level = 'debug'
}

function reloadLoggerLevels() {
  metaMaxLength = parseOptionalPositiveInt(process.env.LOG_META_MAX_LENGTH)
  // Keep the console at debug after an env reload if toggleDebugConsole() set it
  if (!debugConsoleForced) {
    consoleTransport.level = getConsoleLevel(!process.env.NODE_ENV ? 'debug' : LOGGER_CONSOLE_LEVEL)
  }
  if (appFileTransport) {
    appFileTransport.level = getFileLevel()
  }
}

export {
  logger,
  logger as baseLogger,
  toggleDebugConsole,
  reloadLoggerLevels,
}
