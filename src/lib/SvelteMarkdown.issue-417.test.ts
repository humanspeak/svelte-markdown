/**
 * Regression coverage for issue #417.
 *
 * The built-in codespan renderer built its output by stripping every backtick
 * from the token's `raw` source. That removed backticks that belong to the
 * code (`` `` `a` `` ``) and skipped CommonMark's code-span normalization:
 * one leading and trailing padding space is dropped, and line endings become
 * spaces. Marked already applies those rules to the token's `text`.
 *
 * https://github.com/humanspeak/svelte-markdown/issues/417
 */

import { render } from '@testing-library/svelte'
import { beforeEach, describe, expect, test } from 'vitest'
import Codespan from './renderers/Codespan.svelte'
import SvelteMarkdown from './SvelteMarkdown.svelte'
import { tokenCache } from './utils/token-cache.js'

beforeEach(() => {
    tokenCache.clearAllTokens()
})

const codeText = (source: string, props: Record<string, unknown> = {}) => {
    const { container } = render(SvelteMarkdown, { props: { source, ...props } })
    return container.querySelector('code')?.textContent
}

describe('issue #417 inline code spans keep their backticks', () => {
    test.each([
        ['a backtick-wrapped value', '`` `a` ``', '`a`'],
        ['a backtick between characters', '``a`b``', 'a`b'],
        ['a double backtick inside single-space padding', '` `` `', '``'],
        ['a leading backtick', '`` `a ``', '`a'],
        ['a trailing backtick', '`` a` ``', 'a`']
    ])('keeps %s', (_name, source, expected) => {
        expect(codeText(source)).toBe(expected)
    })

    test.each([
        ['strips one padding space from each side', '` x `', 'x'],
        ['strips only one padding space from each side', '`  x  `', ' x '],
        ['keeps a span that is only spaces', '`  `', '  '],
        ['keeps one-sided spaces', '` x`', ' x'],
        ['converts a line ending to a space', '`a\nb`', 'a b']
    ])('%s', (_name, source, expected) => {
        expect(codeText(source)).toBe(expected)
    })

    test('renders HTML-like code as literal text, not markup', () => {
        const { container } = render(SvelteMarkdown, {
            props: { source: '`` <b>`x`</b> &amp; ``' }
        })
        const code = container.querySelector('code')
        expect(code?.textContent).toBe('<b>`x`</b> &amp;')
        expect(code?.querySelector('b')).toBeNull()
    })

    test('keeps backticks inside other inline and block containers', () => {
        expect(codeText('# Heading with `` `a` ``')).toBe('`a`')
        expect(codeText('- item **bold `` a`b ``**')).toBe('a`b')
        expect(codeText('| col |\n| --- |\n| `` `a` `` |')).toBe('`a`')
    })

    test('keeps backticks when streaming is enabled', () => {
        expect(codeText('Use `` `a` `` here', { streaming: true })).toBe('`a`')
    })
})

describe('issue #417 Codespan renderer props', () => {
    test('renders the parsed text when it is provided', () => {
        const { container } = render(Codespan, {
            props: { raw: '`` `a` ``', text: '`a`' }
        })
        expect(container.querySelector('code')?.textContent).toBe('`a`')
    })

    test('falls back to raw without its delimiters when text is missing', () => {
        const { container } = render(Codespan, { props: { raw: '`` a`b ``' } })
        expect(container.querySelector('code')?.textContent).toBe('a`b')
    })
})
