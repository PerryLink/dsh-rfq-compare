import { RfqError } from './errors.js'

/** RFC 4180 field escaping: quote on comma, quote, CR or LF and double embedded quotes. */
const CSV_NEEDS_QUOTES = /[",\r\n]/

export function csvField(value: string): string {
  return CSV_NEEDS_QUOTES.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

const FORMULA_LEAD = /^[=+\-@\t\r\n]/u
const PLAIN_NUMBER = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/u
/** Keep plain numbers intact, but prefix formula-shaped text so spreadsheets do not evaluate it. */
function neutralizeFormula(value: string): string {
  if (value === '' || !FORMULA_LEAD.test(value)) return value
  if (PLAIN_NUMBER.test(value) && Number.isFinite(Number(value))) return value
  return `'${value}`
}

/** Build a UTF-8 CSV body with a trailing newline; empty input yields an empty string. */
export function toCsv(rows: readonly (readonly string[])[]): string {
  if (rows.length === 0) return ''
  return `${rows.map((row) => row.map((value) => csvField(neutralizeFormula(value))).join(',')).join('\n')}\n`
}

/**
 * Parse an RFC 4180 CSV body into rows of cells.
 *
 * Handles quoted commas, doubled quotes, CRLF/LF and embedded newlines. A BOM is
 * stripped, blank rows are dropped, and an unterminated quote fails with
 * `E_RFQ_CSV` instead of silently truncating the file.
 */
export function parseCsvRows(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, '')
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let quoted = false
  let quoteClosed = false
  let index = 0

  const endField = () => {
    row.push(field)
    field = ''
  }
  const endRow = () => {
    endField()
    rows.push(row)
    row = []
  }

  while (index < source.length) {
    const character = source[index]!
    if (quoted) {
      if (character === '"') {
        if (source[index + 1] === '"') {
          field += '"'
          index += 2
          continue
        }
        quoted = false
        quoteClosed = true
        index += 1
        continue
      }
      field += character
      index += 1
      continue
    }
    if (quoteClosed && character !== ',' && character !== '\r' && character !== '\n') {
      throw new RfqError('E_RFQ_CSV', `unexpected character after closing quote: ${JSON.stringify(character)}`)
    }
    if (character === '"') {
      if (field.trim() !== '') throw new RfqError('E_RFQ_CSV', `unexpected quote after ${JSON.stringify(field)}`)
      field = ''
      quoted = true
      quoteClosed = false
      index += 1
      continue
    }
    if (character === ',') {
      endField()
      quoteClosed = false
      index += 1
      continue
    }
    if (character === '\r' || character === '\n') {
      if (character === '\r' && source[index + 1] === '\n') index += 1
      endRow()
      quoteClosed = false
      index += 1
      continue
    }
    field += character
    index += 1
  }

  if (quoted) throw new RfqError('E_RFQ_CSV', 'unterminated quoted field')
  endField()
  rows.push(row)
  return rows.filter((cells) => cells.some((cell) => cell.trim() !== ''))
}
