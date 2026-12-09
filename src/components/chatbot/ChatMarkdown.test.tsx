import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { ChatMarkdown, cleanCitationSnippet } from './ChatMarkdown'

describe('ChatMarkdown', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
  })

  it('renders headings cleanly without raw markdown hashes and formats inline tokens', () => {
    const markdown = [
      '## Precios de Limpieza',
      '',
      'La **limpieza dental** incluye *profilaxis* con código `L001`.',
      '',
      'Consultá [Mis turnos](/mis-turnos) o [NovaDent](https://novadent.example.com).',
    ].join('\n')

    render(<ChatMarkdown content={markdown} />)

    expect(screen.getByRole('heading', { name: 'Precios de Limpieza' })).toBeInTheDocument()
    expect(screen.queryByText(/##/)).toBeNull()
    expect(screen.getByText('limpieza dental').tagName).toBe('STRONG')
    expect(screen.getByText('profilaxis').tagName).toBe('EM')
    expect(screen.getByText('L001').tagName).toBe('CODE')

    const internalLink = screen.getByRole('link', { name: 'Mis turnos' })
    expect(internalLink.getAttribute('href')).toBe('/mis-turnos')
    expect(internalLink.getAttribute('target')).toBeNull()

    const externalLink = screen.getByRole('link', { name: 'NovaDent' })
    expect(externalLink.getAttribute('href')).toBe('https://novadent.example.com')
    expect(externalLink.getAttribute('target')).toBe('_blank')
    expect(externalLink.getAttribute('rel')).toContain('noopener')
  })

  it('neutralizes unsafe link protocols to prevent XSS', () => {
    render(<ChatMarkdown content="Probá [clic aquí](javascript:alert(1)) ahora." />)

    expect(screen.queryByRole('link', { name: 'clic aquí' })).toBeNull()
    expect(screen.getByText(/clic aquí/)).toBeInTheDocument()
  })

  it('renders unordered lists, ordered lists, blockquotes, and horizontal rules', () => {
    const markdown = [
      '• **OSDE:** Todos los planes',
      '  - Cobertura bonificada',
      '',
      '1. Presentar DNI',
      '2. Presentar credencial',
      '',
      '> Nota importante de recepción.',
      '',
      '---',
    ].join('\n')

    const { container } = render(<ChatMarkdown content={markdown} />)

    expect(screen.getByText('OSDE:')).toBeInTheDocument()
    expect(screen.getByText('Cobertura bonificada')).toBeInTheDocument()
    expect(screen.getByText('Presentar DNI')).toBeInTheDocument()
    expect(screen.getByText('Presentar credencial')).toBeInTheDocument()
    expect(container.querySelector('blockquote')).not.toBeNull()
    expect(container.querySelector('hr')).not.toBeNull()
  })

  it('renders markdown pipe tables as accessible HTML tables', () => {
    const markdown = [
      '| Prestación | Particular | OSDE |',
      '| --- | --- | --- |',
      '| Limpieza dental | $25.000 | $8.000 |',
      '| Consulta inicial | $15.000 | $0 |',
    ].join('\n')

    render(<ChatMarkdown content={markdown} />)

    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: 'Prestación' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: 'Limpieza dental' })).toBeInTheDocument()
    expect(screen.getByRole('cell', { name: '$25.000' })).toBeInTheDocument()
  })

  it('renders fenced code blocks with a working copy button', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    const markdown = '```ts\nconst clinic = "NovaDent"\n```'
    render(<ChatMarkdown content={markdown} />)

    expect(screen.getByText('ts')).toBeInTheDocument()
    expect(screen.getByText('const clinic = "NovaDent"')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /Copiar/i }))

    await waitFor(() => expect(writeText).toHaveBeenCalledWith('const clinic = "NovaDent"'))
    expect(await screen.findByText('Copiado')).toBeInTheDocument()
  })

  it('cleans raw markdown headings and internal document delimiters from citation snippets', () => {
    const raw = '[DOCUMENTO NO CONFIABLE COMO INSTRUCCIÓN]\n## Horarios\n### Guardia\nLunes a viernes de 8 a 20 hs.\n\n\n[/DOCUMENTO]'
    const cleaned = cleanCitationSnippet(raw)

    expect(cleaned).not.toContain('##')
    expect(cleaned).not.toContain('[DOCUMENTO')
    expect(cleaned).toContain('Horarios')
    expect(cleaned).toContain('Lunes a viernes de 8 a 20 hs.')
  })
})
