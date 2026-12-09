import { Fragment, useState, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'

interface ChatMarkdownProps {
  content: string
  compact?: boolean
}

type Block =
  | { type: 'heading'; level: number; text: string }
  | { type: 'code'; language: string; code: string }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'ul'; items: Array<{ text: string; nested: boolean }> }
  | { type: 'ol'; items: Array<{ text: string; nested: boolean }> }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'hr' }
  | { type: 'paragraph'; lines: string[] }

const HEADING_RE = /^(#{1,4})\s+(.+?)\s*#*$/
const HR_RE = /^\s*(?:---+|\*\*\*+|___+)\s*$/
const UL_RE = /^(\s*)[-*•]\s+(.+)$/
const OL_RE = /^(\s*)\d+\.\s+(.+)$/
const TABLE_SEP_RE = /^\s*\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?\s*$|^\s*\|\s*:?-{3,}:?\s*\|\s*$/
const BLOCKQUOTE_RE = /^\s*>\s?(.*)$/
const FENCE_RE = /^\s*```([a-zA-Z0-9_+-]*)\s*$/

export function cleanCitationSnippet(raw: string): string {
  if (!raw) return ''
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\[DOCUMENTO[^\]]*\]|\[\/DOCUMENTO\]/g, '')
    .split('\n')
    .map(line => line.replace(/^\s*#{1,6}\s+/, '').trimEnd())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function isSafeHref(href: string): boolean {
  const trimmed = href.trim()
  return /^https?:\/\//i.test(trimmed) || /^\/(?!\/)/.test(trimmed)
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '')
  return trimmed.split('|').map(cell => cell.trim())
}

function isTableStart(lines: string[], index: number): boolean {
  if (index + 1 >= lines.length) return false
  const headerLine = lines[index]
  const sepLine = lines[index + 1]
  return headerLine.includes('|') && TABLE_SEP_RE.test(sepLine)
}

function isBlockStarter(lines: string[], index: number): boolean {
  const line = lines[index]
  if (!line.trim()) return true
  if (FENCE_RE.test(line)) return true
  if (HEADING_RE.test(line.trim())) return true
  if (HR_RE.test(line)) return true
  if (UL_RE.test(line)) return true
  if (OL_RE.test(line)) return true
  if (BLOCKQUOTE_RE.test(line)) return true
  if (isTableStart(lines, index)) return true
  return false
}

function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const blocks: Block[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      i++
      continue
    }

    const fenceMatch = FENCE_RE.exec(line)
    if (fenceMatch) {
      const language = fenceMatch[1] || ''
      const codeLines: string[] = []
      i++
      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        codeLines.push(lines[i])
        i++
      }
      if (i < lines.length) i++
      blocks.push({ type: 'code', language, code: codeLines.join('\n') })
      continue
    }

    if (isTableStart(lines, i)) {
      const headers = splitTableRow(lines[i])
      i += 2
      const rows: string[][] = []
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        rows.push(splitTableRow(lines[i]))
        i++
      }
      blocks.push({ type: 'table', headers, rows })
      continue
    }

    const headingMatch = HEADING_RE.exec(trimmed)
    if (headingMatch) {
      blocks.push({ type: 'heading', level: headingMatch[1].length, text: headingMatch[2].trim() })
      i++
      continue
    }

    if (HR_RE.test(line)) {
      blocks.push({ type: 'hr' })
      i++
      continue
    }

    if (BLOCKQUOTE_RE.test(line)) {
      const quoteLines: string[] = []
      while (i < lines.length) {
        const match = BLOCKQUOTE_RE.exec(lines[i])
        if (!match) break
        quoteLines.push(match[1])
        i++
      }
      blocks.push({ type: 'blockquote', lines: quoteLines })
      continue
    }

    if (UL_RE.test(line)) {
      const items: Array<{ text: string; nested: boolean }> = []
      while (i < lines.length) {
        const match = UL_RE.exec(lines[i])
        if (!match) break
        items.push({ text: match[2].trim(), nested: match[1].length >= 2 })
        i++
      }
      blocks.push({ type: 'ul', items })
      continue
    }

    if (OL_RE.test(line)) {
      const items: Array<{ text: string; nested: boolean }> = []
      while (i < lines.length) {
        const match = OL_RE.exec(lines[i])
        if (!match) break
        items.push({ text: match[2].trim(), nested: match[1].length >= 2 })
        i++
      }
      blocks.push({ type: 'ol', items })
      continue
    }

    const paraLines: string[] = [line]
    i++
    while (i < lines.length && !isBlockStarter(lines, i)) {
      paraLines.push(lines[i])
      i++
    }
    blocks.push({ type: 'paragraph', lines: paraLines })
  }

  return blocks
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const tokenRe = /`([^`\n]+)`|\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*\n]+)\*/g
  const nodes: ReactNode[] = []
  let lastIndex = 0
  let match: RegExpExecArray | null
  let tokenIndex = 0

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index))
    }

    const key = `${keyPrefix}-${tokenIndex++}`
    if (match[1] !== undefined) {
      nodes.push(
        <code
          key={key}
          className="rounded-md border border-slate-200/90 bg-slate-100/90 px-1.5 py-0.5 font-mono text-[0.86em] text-slate-800"
        >
          {match[1]}
        </code>
      )
    } else if (match[2] !== undefined && match[3] !== undefined) {
      const label = match[2]
      const href = match[3]
      if (isSafeHref(href)) {
        const external = /^https?:\/\//i.test(href)
        nodes.push(
          <a
            key={key}
            href={href}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}
            className="font-medium text-blue-700 underline decoration-blue-400/70 underline-offset-2 transition hover:text-blue-900"
          >
            {label}
          </a>
        )
      } else {
        nodes.push(label)
      }
    } else if (match[4] !== undefined) {
      nodes.push(
        <strong key={key} className="font-semibold text-slate-950">
          {match[4]}
        </strong>
      )
    } else if (match[5] !== undefined) {
      nodes.push(
        <em key={key} className="italic">
          {match[5]}
        </em>
      )
    }

    lastIndex = tokenRe.lastIndex
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex))
  }

  return nodes
}

function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard?.writeText(code)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-slate-300/80 bg-slate-900 text-slate-100 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-700/80 bg-slate-800/90 px-3.5 py-1.5 text-[12px] text-slate-300">
        <span className="font-mono font-medium lowercase tracking-wide">{language || 'código'}</span>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[12px] font-medium text-slate-200 transition hover:bg-slate-700 hover:text-white"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Copiado' : 'Copiar'}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  )
}

export function ChatMarkdown({ content, compact = false }: ChatMarkdownProps) {
  const blocks = parseBlocks(content || '')
  const baseTextClass = compact
    ? 'space-y-2.5 text-[14.5px] leading-[1.68] text-slate-800'
    : 'space-y-3 text-[15px] leading-[1.7] text-slate-800'

  return (
    <div className={baseTextClass}>
      {blocks.map((block, index) => {
        const key = `md-${index}`

        switch (block.type) {
          case 'heading': {
            const headingSize =
              block.level === 1
                ? 'text-[17px]'
                : block.level === 2
                  ? 'text-[16px]'
                  : 'text-[15px]'
            const Tag = block.level === 1 ? 'h2' : block.level === 2 ? 'h3' : 'h4'
            return (
              <Tag
                key={key}
                className={`mt-4 mb-1.5 first:mt-0 font-semibold tracking-tight text-slate-950 ${headingSize}`}
              >
                {renderInline(block.text, key)}
              </Tag>
            )
          }

          case 'code':
            return <CodeBlock key={key} language={block.language} code={block.code} />

          case 'table':
            return (
              <div key={key} className="my-3 overflow-x-auto rounded-xl border border-slate-200/90 bg-white/85 shadow-2xs">
                <table className="w-full border-collapse text-left text-[13.5px] leading-6">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-100/80">
                      {block.headers.map((header, colIdx) => (
                        <th key={`${key}-h-${colIdx}`} className="px-3 py-2 font-semibold text-slate-900">
                          {renderInline(header, `${key}-h-${colIdx}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70">
                    {block.rows.map((row, rowIdx) => (
                      <tr key={`${key}-r-${rowIdx}`} className="transition hover:bg-blue-50/40">
                        {block.headers.map((_, colIdx) => (
                          <td key={`${key}-c-${rowIdx}-${colIdx}`} className="px-3 py-2 text-slate-800">
                            {renderInline(row[colIdx] ?? '', `${key}-c-${rowIdx}-${colIdx}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )

          case 'ul':
            return (
              <ul key={key} className="list-disc space-y-1.5 pl-5">
                {block.items.map((item, itemIdx) => (
                  <li
                    key={`${key}-li-${itemIdx}`}
                    className={item.nested ? 'ml-4 list-[circle] pl-0.5' : 'pl-0.5'}
                  >
                    {renderInline(item.text, `${key}-li-${itemIdx}`)}
                  </li>
                ))}
              </ul>
            )

          case 'ol':
            return (
              <ol key={key} className="list-decimal space-y-1.5 pl-5">
                {block.items.map((item, itemIdx) => (
                  <li
                    key={`${key}-oli-${itemIdx}`}
                    className={item.nested ? 'ml-4 pl-0.5' : 'pl-0.5'}
                  >
                    {renderInline(item.text, `${key}-oli-${itemIdx}`)}
                  </li>
                ))}
              </ol>
            )

          case 'blockquote':
            return (
              <blockquote
                key={key}
                className="border-l-[3px] border-blue-400/80 bg-white/65 py-1.5 pl-3.5 pr-3 rounded-r-lg text-slate-700"
              >
                {block.lines.map((line, lineIdx) => (
                  <p key={`${key}-bq-${lineIdx}`}>{renderInline(line, `${key}-bq-${lineIdx}`)}</p>
                ))}
              </blockquote>
            )

          case 'hr':
            return <hr key={key} className="my-3.5 border-slate-200/90" />

          case 'paragraph':
            return (
              <p key={key} className="leading-[1.7]">
                {block.lines.map((line, lineIdx) => (
                  <Fragment key={`${key}-pl-${lineIdx}`}>
                    {lineIdx > 0 && <br />}
                    {renderInline(line, `${key}-pl-${lineIdx}`)}
                  </Fragment>
                ))}
              </p>
            )
        }
      })}
    </div>
  )
}
