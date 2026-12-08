import { elapsed, LINEAR_BUDGET_MS } from '#lib/test/elapsed.js'
import { Marked } from 'marked'
import { describe, expect, it } from 'vitest'
import { markedKatex } from './markedKatex.js'

// Each input repeats a delimiter that never closes. Sizes are chosen so a
// re-scan of the remaining source per delimiter takes several seconds.
describe('markedKatex with unclosed delimiters', () => {
    it.each([
        { name: '\\[ run', source: '\\['.repeat(15_000) },
        { name: '$$ lines', source: '$$ a\n'.repeat(12_000) },
        { name: '\\begin{align} run', source: '\\begin{align}'.repeat(10_000) },
        { name: 'backslash run', source: '\\ '.repeat(30_000) }
    ])('lexes a $name without re-scanning the rest of the source', ({ source }) => {
        const { result, ms } = elapsed(() => new Marked(markedKatex()).lexer(source))
        expect(result.some((token) => token.type === 'blockKatex')).toBe(false)
        expect(ms).toBeLessThan(LINEAR_BUDGET_MS)
    })

    it.each([
        'The total is $$ for now',
        'Open \\[ bracket only',
        'An environment \\begin{align} with no end'
    ])('leaves the paragraph %j exactly as Marked lexes it without the extension', (source) => {
        const strip = (tokens: unknown) => JSON.parse(JSON.stringify(tokens))
        expect(strip(new Marked(markedKatex()).lexer(source))).toEqual(
            strip(new Marked().lexer(source))
        )
    })

    it.each([
        { source: 'before\n$$\nx\n$$\nafter', text: 'x' },
        { source: 'before \\[y\\]\nafter', text: 'y' },
        {
            source: 'before\n\\begin{align}\nz\n\\end{align}\nafter',
            text: '\\begin{align}\nz\n\\end{align}'
        }
    ])('still interrupts a paragraph for closed math in $source', ({ source, text }) => {
        const tokens = new Marked(markedKatex()).lexer(source)
        expect(tokens.find((token) => token.type === 'blockKatex')).toMatchObject({ text })
    })
})
