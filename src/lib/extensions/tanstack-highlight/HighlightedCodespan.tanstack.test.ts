/**
 * Streaming-compatibility and memoization coverage for the TanStack engine
 * driving the shared `HighlightedCodespan` renderer alongside `markedInlineCode`.
 *
 * Load-bearing assertions:
 *   1. mixed markdown with `{lang="ts"}`, `{:json}`, and plain unannotated
 *      codespans renders highlighted inline `<code>` elements with `th-*`
 *      classes and plain `<code>` for unannotated spans,
 *   2. mounting `<SvelteMarkdown streaming>` with `markedInlineCode()` and
 *      chunk-by-chunk streaming (splitting mid-`{lang="ts"}` suffix) emits NO
 *      async-extension warning and matches non-streaming normalized DOM,
 *   3. an already-closed inline codespan is NOT re-highlighted as trailing
 *      prose streams in after it.
 */

import { json } from '@tanstack/highlight/languages/json'
import { ts } from '@tanstack/highlight/languages/ts'
import '@testing-library/jest-dom'
import { act, render } from '@testing-library/svelte'
import { afterEach, beforeEach, describe, expect, type Mock, test, vi } from 'vitest'
import SvelteMarkdown from '../../SvelteMarkdown.svelte'
import { tokenCache } from '../../utils/token-cache.js'
import type { CodeHighlighter } from '../highlight/codeHighlighter.js'
import {
    createTanstackHighlighter,
    HighlightedCode,
    HighlightedCodespan,
    markedInlineCode,
    setCodeHighlighter
} from './index.js'

let highlightSpy: Mock<(code: string, lang: string) => string>
let highlightInlineSpy: Mock<(code: string, lang: string) => string>
let highlighter: CodeHighlighter

beforeEach(() => {
    tokenCache.clearAllTokens()
    const real = createTanstackHighlighter({ languages: [ts, json] })
    highlightSpy = vi.fn((code: string, lang: string) => real.highlight(code, lang))
    highlightInlineSpy = vi.fn((code: string, lang: string) => {
        if (!real.highlightInline) {
            throw new Error('Expected createTanstackHighlighter to implement highlightInline')
        }
        return real.highlightInline(code, lang)
    })
    highlighter = {
        highlight: highlightSpy,
        highlightInline: highlightInlineSpy,
        hasLang: (lang: string) => real.hasLang(lang)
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

const MIXED_INLINE_DOC = `# Inline Highlighting

Use \`const x = 1\`{lang="ts"} for TypeScript, \`{"a":1}\`{:json} for JSON, and plain \`unannotated\` spans.

\`\`\`ts
const block: number = 42
\`\`\`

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

describe('HighlightedCodespan with the TanStack engine', () => {
    test('renders annotated inline spans with th-* classes and leaves plain spans unstyled', async () => {
        const container = await renderStatic(MIXED_INLINE_DOC)

        const tsSpan = container.querySelector('code.th-code-inline--ts')
        expect(tsSpan).not.toBeNull()
        expect(tsSpan?.getAttribute('data-language')).toBe('ts')
        expect(tsSpan?.querySelector('.th-keyword')).not.toBeNull()
        expect(tsSpan?.closest('pre')).toBeNull()

        const jsonSpan = container.querySelector('code.th-code-inline--json')
        expect(jsonSpan).not.toBeNull()
        expect(jsonSpan?.getAttribute('data-language')).toBe('json')
        expect(jsonSpan?.closest('pre')).toBeNull()

        const plainSpans = Array.from(container.querySelectorAll('p code')).filter(
            (el) => !el.classList.contains('th-code-inline')
        )
        expect(plainSpans).toHaveLength(1)
        expect(plainSpans[0].textContent).toBe('unannotated')
        expect(plainSpans[0].getAttribute('class')).toBeNull()

        expect(container.querySelector('pre.th-code--ts')).not.toBeNull()
    })
})

describe('TanStack inline highlighting streaming compatibility', () => {
    test('emits no async-extension warning and matches non-streaming DOM when split mid-suffix', async () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})

        // 3-character chunks split across `{lang="ts"}` and `{:json}` suffixes.
        const chunks = MIXED_INLINE_DOC.match(/.{1,3}/gs) ?? []
        expect(chunks.join('')).toBe(MIXED_INLINE_DOC)
        expect(chunks.every((c) => !c.includes('{lang="ts"}'))).toBe(true)

        const streamed = await renderStreamedChunks(chunks)
        const staticContainer = await renderStatic(MIXED_INLINE_DOC)

        const asyncWarnings = warnSpy.mock.calls
            .map((c) => String(c[0]))
            .filter((m) => m.includes('async extension'))
        expect(asyncWarnings).toEqual([])

        expect(normalizeHtml(streamed.innerHTML)).toBe(normalizeHtml(staticContainer.innerHTML))
        expect(streamed.querySelector('code.th-code-inline--ts')).not.toBeNull()
        expect(streamed.querySelector('code.th-code-inline--json')).not.toBeNull()

        warnSpy.mockRestore()
    })

    test('does NOT re-highlight an already-closed inline codespan as trailing prose streams in', async () => {
        const closedParagraph = 'Here is `const answer = 42`{lang="ts"} inline.\n\n'
        const harness = render(SvelteMarkdown, {
            props: {
                source: '',
                streaming: true,
                extensions: [markedInlineCode()],
                renderers: { code: HighlightedCode, codespan: HighlightedCodespan }
            }
        })

        await act(() => harness.component.writeChunk(closedParagraph))
        await flushStreamingBatch()

        expect(highlightInlineSpy).toHaveBeenCalledWith('const answer = 42', 'ts')
        const callsBeforeTrailing = highlightInlineSpy.mock.calls.length

        for (const chunk of ['Some ', 'trailing ', 'prose ', 'that ', 'keeps ', 'coming.']) {
            await act(() => harness.component.writeChunk(chunk))
            await flushStreamingBatch()
        }

        expect(highlightInlineSpy.mock.calls.length).toBe(callsBeforeTrailing)
    })
})
