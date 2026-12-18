import { Marked, type Token, type Tokens } from 'marked'
import { describe, expect, it } from 'vitest'
import { elapsed, LINEAR_BUDGET_MS } from '../../test/elapsed.js'
import { isTailWindowSafe } from '../../utils/tail-window.js'
import { markedInlineCode } from './markedInlineCode.js'

interface InlineCodespanToken extends Tokens.Codespan {
    lang?: string
}

const lexInline = (markdown: string): Token[] => {
    const marked = new Marked()
    marked.use(markedInlineCode())
    const tokens = marked.lexer(markdown)
    const first = tokens[0]
    if (first && 'tokens' in first && Array.isArray(first.tokens)) {
        return first.tokens
    }
    return tokens
}

describe('markedInlineCode', () => {
    it.each([
        ['double-quoted MDC', '`const x = 1`{lang="ts"}', 'const x = 1', 'ts'],
        ['single-quoted MDC', "`const x = 1`{lang='ts'}", 'const x = 1', 'ts'],
        ['unquoted MDC', '`const x = 1`{lang=ts}', 'const x = 1', 'ts'],
        ['colon shorthand', '`const x = 1`{:ts}', 'const x = 1', 'ts']
    ])('tokenizes %s syntax into a codespan token with lang', (_label, source, text, lang) => {
        const inline = lexInline(source)
        expect(inline).toHaveLength(1)
        const token = inline[0] as InlineCodespanToken
        expect(token.type).toBe('codespan')
        expect(token.text).toBe(text)
        expect(token.lang).toBe(lang)
        expect(token.raw).toBe(source)
    })

    it('leaves plain backticks untouched as standard codespan tokens with no lang', () => {
        const inline = lexInline('`plain`')
        expect(inline).toHaveLength(1)
        const token = inline[0] as InlineCodespanToken
        expect(token.type).toBe('codespan')
        expect(token.text).toBe('plain')
        expect(token.lang).toBeUndefined()
    })

    it.each([
        ['arbitrary attribute', '`x`{foo="bar"}', '{foo="bar"}'],
        ['empty braces', '`x`{}', '{}'],
        ['space before braces', '`x` {lang="ts"}', ' {lang="ts"}'],
        ['whitespace-only lang', '`x`{lang="   "}', '{lang="   "}']
    ])(
        'leaves non-matching %s untouched as plain codespan + trailing text',
        (_label, src, tail) => {
            const inline = lexInline(src)
            expect(inline.length).toBeGreaterThanOrEqual(2)
            const first = inline[0] as InlineCodespanToken
            expect(first.type).toBe('codespan')
            expect(first.text).toBe('x')
            expect(first.lang).toBeUndefined()
            const rest = inline
                .slice(1)
                .map((t) => t.raw)
                .join('')
            expect(rest).toBe(tail)
        }
    )

    it('preserves multi-backtick spans and CommonMark padding', () => {
        const multi = lexInline('`` `a` ``{lang="ts"}')
        expect(multi).toHaveLength(1)
        const multiToken = multi[0] as InlineCodespanToken
        expect(multiToken.type).toBe('codespan')
        expect(multiToken.text).toBe('`a`')
        expect(multiToken.lang).toBe('ts')

        const padded = lexInline('` x `{:js}')
        expect(padded).toHaveLength(1)
        const paddedToken = padded[0] as InlineCodespanToken
        expect(paddedToken.type).toBe('codespan')
        expect(paddedToken.text).toBe('x')
        expect(paddedToken.lang).toBe('js')
    })

    it('does not merge adjacent spans', () => {
        const inline = lexInline('`a` `b`{lang="ts"}')
        const codespans = inline.filter((t) => t.type === 'codespan') as InlineCodespanToken[]
        expect(codespans).toHaveLength(2)
        expect(codespans[0].text).toBe('a')
        expect(codespans[0].lang).toBeUndefined()
        expect(codespans[1].text).toBe('b')
        expect(codespans[1].lang).toBe('ts')
    })

    it('marks its tokenizer tail-window-safe and is synchronous', () => {
        const ext = markedInlineCode()
        expect(ext.async).toBeFalsy()
        expect(ext.extensions).toHaveLength(1)
        const entry = ext.extensions?.[0]
        expect(entry && 'tokenizer' in entry && isTailWindowSafe(entry.tokenizer)).toBe(true)
    })

    it('lexes pathological unclosed-backtick inputs in linear time', () => {
        const marked = new Marked()
        marked.use(markedInlineCode())

        const singleTicks = '` '.repeat(20_000)
        const first = elapsed(() => marked.lexer(singleTicks))
        expect(first.ms).toBeLessThan(LINEAR_BUDGET_MS)

        const doubleTicks = '`` '.repeat(20_000) + '`x`{lang="ts"}'
        const second = elapsed(() => marked.lexer(doubleTicks))
        expect(second.ms).toBeLessThan(LINEAR_BUDGET_MS)
    })
})
