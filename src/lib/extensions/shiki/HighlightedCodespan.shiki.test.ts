/**
 * Component, streaming-compatibility, and memoization coverage for the Shiki
 * inline `codespan` renderer (`HighlightedCodespan` + `markedInlineCode()`).
 *
 * Modeled on `ShikiCode.test.ts`.
 */

import '@testing-library/jest-dom'
import { act, render } from '@testing-library/svelte'
import js from 'shiki/langs/javascript.mjs'
import ts from 'shiki/langs/typescript.mjs'
import githubDark from 'shiki/themes/github-dark.mjs'
import { afterEach, beforeEach, describe, expect, type Mock, test, vi } from 'vitest'
import SvelteMarkdown from '../../SvelteMarkdown.svelte'
import { tokenCache } from '../../utils/token-cache.js'
import {
    createShikiHighlighter,
    HighlightedCode,
    HighlightedCodespan,
    markedInlineCode,
    setCodeHighlighter,
    type ShikiHighlighter
} from './index.js'

let highlightInlineSpy: Mock<(code: string, lang: string) => string>
let highlighter: ShikiHighlighter

beforeEach(() => {
    tokenCache.clearAllTokens()
    const real = createShikiHighlighter({ langs: [js, ts], themes: [githubDark] })
    highlightInlineSpy = vi.fn((code: string, lang: string) => real.highlightInline!(code, lang))
    highlighter = {
        highlight: (code: string, lang: string) => real.highlight(code, lang),
        hasLang: (lang: string) => real.hasLang(lang),
        highlightInline: highlightInlineSpy
    }
    setCodeHighlighter(highlighter)

    vi.useFakeTimers()
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
        return setTimeout(() => cb(performance.now()), 16) as unknown as number
    })
    vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id))
})

afterEach(() => {
    setCodeHighlighter(undefined)
    vi.unstubAllGlobals()
    vi.useRealTimers()
})

const flushStreamingBatch = async () => {
    await act(async () => {
        await vi.advanceTimersByTimeAsync(50)
    })
}

const normalizeHtml = (html: string): string =>
    html
        .replace(/<!--[^>]*-->/g, '')
        .replace(/ id="[^"]*"/g, '')
        .replace(/>\s+</g, '><')
        .replace(/\s+/g, ' ')
        .trim()

const INLINE_DOC = `# Inline Code

Use \`const x = 1\`{lang="ts"} and \`let a = 1\`{:js}, alongside \`unannotated\` code.

Trailing prose paragraph.`

const renderStatic = async (source: string) => {
    const harness = render(SvelteMarkdown, {
        props: {
            source,
            extensions: [markedInlineCode()],
            renderers: { code: HighlightedCode, codespan: HighlightedCodespan }
        }
    })
    await act(async () => {
        await vi.advanceTimersByTimeAsync(20)
    })
    return harness.container
}

const renderStreamedChunks = async (chunks: string[]) => {
    const harness = render(SvelteMarkdown, {
        props: {
            source: '',
            streaming: true,
            extensions: [markedInlineCode()],
            renderers: { code: HighlightedCode, codespan: HighlightedCodespan }
        }
    })
    for (const chunk of chunks) {
        await act(() => harness.component.writeChunk(chunk))
        await flushStreamingBatch()
    }
    return harness.container
}

describe('HighlightedCodespan with Shiki', () => {
    test('renders mixed annotated and plain inline codespans', async () => {
        const container = await renderStatic(INLINE_DOC)
        const codes = Array.from(container.querySelectorAll('code'))
        expect(codes).toHaveLength(3)

        // First: `const x = 1`{lang="ts"}
        expect(codes[0]).toHaveClass('shiki', 'shiki-inline', 'github-dark')
        expect(codes[0].getAttribute('data-lang')).toBe('ts')
        expect(codes[0].querySelector('span')).not.toBeNull()

        // Second: `let a = 1`{:js}
        expect(codes[1]).toHaveClass('shiki', 'shiki-inline', 'github-dark')
        expect(codes[1].getAttribute('data-lang')).toBe('js')
        expect(codes[1].querySelector('span')).not.toBeNull()

        // Third: plain `unannotated`
        expect(codes[2].className).toBe('')
        expect(codes[2].textContent).toBe('unannotated')
        expect(codes[2].querySelector('span')).toBeNull()

        // No <pre> elements emitted for inline code spans.
        expect(container.querySelector('pre')).toBeNull()
    })

    test('emits no async-extension warning and matches static DOM when streamed across syntax boundaries', async () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

        // Deliberately split across backticks and `{lang="ts"}` / `{:js}` boundaries.
        const chunks = [
            '# Inline Code\n\nUse `con',
            'st x = 1`{la',
            'ng="ts"} and `le',
            't a = 1`{:',
            'js}, alongside `unanno',
            'tated` code.\n\nTrailing prose paragraph.'
        ]
        const streamed = await renderStreamedChunks(chunks)
        const staticContainer = await renderStatic(INLINE_DOC)

        const asyncWarnings = warnSpy.mock.calls
            .map((c) => String(c[0]))
            .filter((m) => m.includes('async extension'))
        expect(asyncWarnings).toEqual([])

        expect(normalizeHtml(streamed.innerHTML)).toBe(normalizeHtml(staticContainer.innerHTML))
        expect(streamed.querySelectorAll('code.shiki-inline')).toHaveLength(2)

        warnSpy.mockRestore()
    })

    test('does NOT re-highlight an already-closed inline codespan as trailing prose streams in', async () => {
        const firstParagraph = 'Value is `const answer = 42`{lang="ts"} here.\n\n'
        const harness = render(SvelteMarkdown, {
            props: {
                source: '',
                streaming: true,
                extensions: [markedInlineCode()],
                renderers: { code: HighlightedCode, codespan: HighlightedCodespan }
            }
        })

        await act(() => harness.component.writeChunk(firstParagraph))
        await flushStreamingBatch()

        expect(harness.container.querySelector('code.shiki-inline')).not.toBeNull()
        expect(
            highlightInlineSpy.mock.calls.some((c) => c[0] === 'const answer = 42' && c[1] === 'ts')
        ).toBe(true)

        highlightInlineSpy.mockClear()
        const proseChunks = ['Some ', 'trailing ', 'prose ', 'that ', 'keeps ', 'coming.']
        for (const chunk of proseChunks) {
            await act(() => harness.component.writeChunk(chunk))
            await flushStreamingBatch()
        }

        const rehighlights = highlightInlineSpy.mock.calls.filter(
            (c) => c[0] === 'const answer = 42'
        )
        expect(rehighlights).toEqual([])
    })
})
