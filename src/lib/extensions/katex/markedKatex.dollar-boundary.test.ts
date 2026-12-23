import { elapsed, LINEAR_BUDGET_MS } from '#lib/test/elapsed.js'
import { Marked } from 'marked'
import { describe, expect, it } from 'vitest'
import { INLINE_KATEX_TOKEN, markedKatex, type MarkedKatexOptions } from './markedKatex.js'

/**
 * Lexes `source` with the full Marked lexer and collects the inline math in it,
 * including math nested in emphasis, lists, and other containers.
 *
 * @param source - Markdown to lex
 * @param options - Extension options; `$...$` is enabled unless overridden
 * @returns The text of each inline math token, in document order
 */
const inlineMath = (
    source: string,
    options: MarkedKatexOptions = { singleDollarInline: true }
): string[] => {
    const marked = new Marked(markedKatex(options))
    const found: string[] = []
    void marked.walkTokens(marked.lexer(source), (token) => {
        if (token.type === INLINE_KATEX_TOKEN) {
            found.push((token as unknown as { text: string }).text)
        }
    })
    return found
}

// https://github.com/humanspeak/svelte-markdown/issues/432
describe('markedKatex $...$ boundaries', () => {
    describe('math next to CJK text', () => {
        it.each([
            { source: '- 残差连接（$X + \\dots$）：给信息开辟一条高速公路', math: ['X + \\dots'] },
            { source: '- 取出向量 $h_n$（它已经融合了上下文）', math: ['h_n'] },
            { source: '- 设$x=1$为初始值', math: ['x=1'] },
            { source: '变量$x$、$y$；以及$z$', math: ['x', 'y', 'z'] },
            { source: '「$x$」', math: ['x'] },
            { source: '【$x$】', math: ['x'] },
            { source: '“$x$”', math: ['x'] },
            { source: '$x$(说明)', math: ['x'] },
            { source: '関数$f$は連続', math: ['f'] },
            { source: '변수$x$는 정수', math: ['x'] }
        ])('finds math in $source', ({ source, math }) => {
            expect(inlineMath(source)).toEqual(math)
        })

        it('stays off when singleDollarInline is off', () => {
            expect(inlineMath('设$x=1$为初始值', {})).toEqual([])
        })
    })

    describe('math next to punctuation outside the original allowlist', () => {
        it.each([
            { source: 'the value "$x$" here', math: ['x'] },
            { source: '$x$; $y$—done', math: ['x', 'y'] },
            { source: 'the $n$-th term', math: ['n'] }
        ])('finds math in $source', ({ source, math }) => {
            expect(inlineMath(source)).toEqual(math)
        })
    })

    describe('math that already rendered', () => {
        it.each([
            { source: '$ x + y $', math: ['x + y'] },
            { source: '$ x + y $ is padded', math: ['x + y'] },
            { source: '$ x + y $, padded', math: ['x + y'] },
            { source: '$x $ and $ y$', math: ['x', 'y'] },
            { source: '**$x$** and *$y$*', math: ['x', 'y'] },
            { source: '($e$, $0$)', math: ['e', '0'] },
            { source: '$\\$$', math: ['\\$'] },
            { source: '$5 and $\\alpha$', math: ['\\alpha'] }
        ])('still finds math in $source', ({ source, math }) => {
            expect(inlineMath(source)).toEqual(math)
        })
    })

    describe('a price before math', () => {
        it('does not pair the price with the opening $ of the math', () => {
            expect(inlineMath('$5 and $\\alpha$为')).toEqual(['\\alpha'])
        })
    })

    describe('dollars that are not math', () => {
        it.each([
            { source: '$5,000 across $42' },
            { source: '$50 到 $100' },
            { source: '$50到$100' },
            { source: '$0$42' },
            { source: '$HOME/$USER' },
            { source: '$HOME/${USER}' },
            { source: '$FOO:$_BAR' },
            { source: '$x$foo' },
            // Padded math only matches before the original allowlist: spaces
            // around a `$` in running text are more often a price.
            { source: '$ x + y $为' },
            { source: '（$ x + y $）' }
        ])('leaves $source as text', ({ source }) => {
            expect(inlineMath(source)).toEqual([])
        })
    })

    describe('unclosed $', () => {
        it.each([
            { name: 'one $ before a long line', source: `$${'a '.repeat(50_000)}` },
            { name: 'one $ before a run of spaces', source: `$${' '.repeat(100_000)}a` },
            { name: 'one $ before a run of escapes', source: `$${'\\a'.repeat(15_000)}` },
            { name: 'a run of $', source: '$a '.repeat(10_000) }
        ])('lexes $name in linear time', ({ source }) => {
            const { result, ms } = elapsed(() => inlineMath(source))
            expect(result).toEqual([])
            expect(ms).toBeLessThan(LINEAR_BUDGET_MS)
        })
    })
})
