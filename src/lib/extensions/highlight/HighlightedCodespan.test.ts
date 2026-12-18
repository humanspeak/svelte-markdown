/**
 * Engine-agnostic inline-code renderer coverage. Pins resolution order,
 * plain-span pass-through, `defaultLang`, fallback behavior when no
 * highlighter or no `highlightInline` is configured, XSS escaping, and
 * end-to-end integration with `<SvelteMarkdown>` + `markedInlineCode()`.
 */

import '@testing-library/jest-dom'
import { render } from '@testing-library/svelte'
import { afterEach, describe, expect, test } from 'vitest'
import SvelteMarkdown from '../../SvelteMarkdown.svelte'
import ContextHost from '../../test/HighlightCodespanContextHost.svelte'
import { escapeHtml, INLINE_FALLBACK_CLASS, type CodeHighlighter } from './codeHighlighter.js'
import { setCodeHighlighter } from './highlightContext.js'
import HighlightedCodespan from './HighlightedCodespan.svelte'
import { markedInlineCode } from './markedInlineCode.js'

const stub = (label: string): CodeHighlighter & { inlineCalls: [string, string][] } => {
    const inlineCalls: [string, string][] = []
    return {
        inlineCalls,
        hasLang: () => true,
        highlight(code, lang) {
            return `<pre class="stub" data-engine="${label}" data-lang="${escapeHtml(lang)}"><code>${escapeHtml(code)}</code></pre>`
        },
        highlightInline(code, lang) {
            inlineCalls.push([code, lang])
            return `<code class="stub-inline" data-engine="${label}" data-lang="${escapeHtml(lang)}">${escapeHtml(code)}</code>`
        }
    }
}

afterEach(() => {
    setCodeHighlighter(undefined)
})

describe('HighlightedCodespan resolution order', () => {
    test('uses the explicit prop over context and singleton', () => {
        setCodeHighlighter(stub('singleton'))
        const { container } = render(ContextHost, {
            props: {
                contextHighlighter: stub('context'),
                propHighlighter: stub('prop'),
                lang: 'ts',
                text: 'const x = 1'
            }
        })
        const code = container.querySelector('code')
        expect(code?.dataset.engine).toBe('prop')
        expect(code?.dataset.lang).toBe('ts')
        expect(code?.textContent).toBe('const x = 1')
    })

    test('uses context over the singleton', () => {
        setCodeHighlighter(stub('singleton'))
        const { container } = render(ContextHost, {
            props: {
                contextHighlighter: stub('context'),
                lang: 'ts',
                text: 'const x = 1'
            }
        })
        expect(container.querySelector('code')?.dataset.engine).toBe('context')
    })

    test('falls back to the singleton', () => {
        setCodeHighlighter(stub('singleton'))
        const { container } = render(HighlightedCodespan, {
            props: { lang: 'ts', text: 'const x = 1' }
        })
        expect(container.querySelector('code')?.dataset.engine).toBe('singleton')
    })
})

describe('HighlightedCodespan plain spans and defaultLang', () => {
    test('renders plain <code> without calling highlightInline when lang and defaultLang are absent', () => {
        const highlighter = stub('singleton')
        setCodeHighlighter(highlighter)
        const { container } = render(HighlightedCodespan, {
            props: { text: 'plain' }
        })
        const code = container.querySelector('code')
        expect(code?.textContent).toBe('plain')
        expect(code?.className).toBe('')
        expect(code?.dataset.engine).toBeUndefined()
        expect(highlighter.inlineCalls).toHaveLength(0)
    })

    test('uses defaultLang when lang is omitted and lets explicit lang override it', () => {
        const highlighter = stub('singleton')
        setCodeHighlighter(highlighter)

        const first = render(HighlightedCodespan, {
            props: { text: 'const a = 1', defaultLang: 'ts' }
        })
        expect(first.container.querySelector('code')?.dataset.lang).toBe('ts')

        const second = render(HighlightedCodespan, {
            props: { text: 'SELECT 1', lang: 'sql', defaultLang: 'ts' }
        })
        expect(second.container.querySelector('code')?.dataset.lang).toBe('sql')
    })

    test('falls back to normalizing raw when text is omitted', () => {
        const highlighter = stub('singleton')
        setCodeHighlighter(highlighter)

        const annotated = render(HighlightedCodespan, {
            props: { raw: '` const x = 1 `{lang="ts"}', lang: 'ts' }
        })
        expect(annotated.container.querySelector('code')?.textContent).toBe('const x = 1')

        const plain = render(HighlightedCodespan, {
            props: { raw: '`` `a` ``' }
        })
        expect(plain.container.querySelector('code')?.textContent).toBe('`a`')
    })
})

describe('HighlightedCodespan fallback and XSS safety', () => {
    test('renders escaped inline fallback when no highlighter is configured', () => {
        const adversarialLang = '"><img src=x onerror=alert(1)>'
        const { container } = render(HighlightedCodespan, {
            props: { lang: adversarialLang, text: '<script>alert(1)</script>' }
        })
        const code = container.querySelector('code')
        expect(code?.className).toBe(INLINE_FALLBACK_CLASS)
        expect(code?.dataset.lang).toBe(adversarialLang)
        expect(code?.textContent).toBe('<script>alert(1)</script>')
        expect(container.querySelector('script')).toBeNull()
        expect(container.querySelector('img')).toBeNull()
    })

    test('renders escaped inline fallback when configured highlighter omits highlightInline', () => {
        const blockOnlyHighlighter: CodeHighlighter = {
            hasLang: () => true,
            highlight: (code, lang) =>
                `<pre data-lang="${escapeHtml(lang)}"><code>${escapeHtml(code)}</code></pre>`
        }
        const adversarialLang = '"><svg onload=alert(1)>'
        const { container } = render(HighlightedCodespan, {
            props: {
                lang: adversarialLang,
                text: '<b>bold</b>',
                highlighter: blockOnlyHighlighter
            }
        })
        const code = container.querySelector('code')
        expect(code?.className).toBe(INLINE_FALLBACK_CLASS)
        expect(code?.dataset.lang).toBe(adversarialLang)
        expect(code?.textContent).toBe('<b>bold</b>')
        expect(container.querySelector('b')).toBeNull()
        expect(container.querySelector('svg')).toBeNull()
    })
})

describe('HighlightedCodespan integration with SvelteMarkdown and markedInlineCode', () => {
    test('highlights annotated spans and leaves plain spans untouched', () => {
        const highlighter = stub('integration')
        setCodeHighlighter(highlighter)

        const source = 'Use `plain`, `const x = 1`{lang="ts"}, and `{"ok": true}`{:json}.'
        const { container } = render(SvelteMarkdown, {
            props: {
                source,
                extensions: [markedInlineCode()],
                renderers: { codespan: HighlightedCodespan }
            }
        })

        const codes = Array.from(container.querySelectorAll('code'))
        expect(codes).toHaveLength(3)

        expect(codes[0].textContent).toBe('plain')
        expect(codes[0].className).toBe('')
        expect(codes[0].dataset.engine).toBeUndefined()

        expect(codes[1].textContent).toBe('const x = 1')
        expect(codes[1].className).toBe('stub-inline')
        expect(codes[1].dataset.engine).toBe('integration')
        expect(codes[1].dataset.lang).toBe('ts')

        expect(codes[2].textContent).toBe('{"ok": true}')
        expect(codes[2].className).toBe('stub-inline')
        expect(codes[2].dataset.engine).toBe('integration')
        expect(codes[2].dataset.lang).toBe('json')

        expect(highlighter.inlineCalls).toEqual([
            ['const x = 1', 'ts'],
            ['{"ok": true}', 'json']
        ])
    })
})
