import { Marked, type TokenizerExtension } from 'marked'
import { describe, expect, it } from 'vitest'
import { markedMermaid, type MarkedMermaidOptions } from './markedMermaid.js'

function getTokenizerDef(options?: MarkedMermaidOptions): TokenizerExtension {
    const ext = markedMermaid(options)
    return ext.extensions![0] as TokenizerExtension
}

describe('markedMermaid', () => {
    it('should return a valid MarkedExtension', () => {
        const ext = markedMermaid()
        expect(ext).toBeDefined()
        expect(ext.extensions).toBeDefined()
        expect(ext.extensions).toHaveLength(1)
    })

    it('should define a block-level extension named "mermaid"', () => {
        const def = getTokenizerDef()
        expect(def.name).toBe('mermaid')
        expect(def.level).toBe('block')
    })

    describe('start()', () => {
        it('should return the index of a mermaid fence', () => {
            const def = getTokenizerDef()
            const result = def.start!.call({} as never, 'some text\n```mermaid\ngraph TD\n```')
            expect(result).toBe(10)
        })

        it('should return undefined when no mermaid fence is present', () => {
            const def = getTokenizerDef()
            const result = def.start!.call({} as never, 'just regular text')
            expect(result).toBeUndefined()
        })

        it('should return 0 when mermaid fence is at the start', () => {
            const def = getTokenizerDef()
            const result = def.start!.call({} as never, '```mermaid\ngraph TD\n```')
            expect(result).toBe(0)
        })

        it('should return undefined for empty string', () => {
            const def = getTokenizerDef()
            const result = def.start!.call({} as never, '')
            expect(result).toBeUndefined()
        })

        it('should not match case-insensitive variants', () => {
            const def = getTokenizerDef()
            expect(def.start!.call({} as never, '```Mermaid\ngraph TD\n```')).toBeUndefined()
            expect(def.start!.call({} as never, '```MERMAID\ngraph TD\n```')).toBeUndefined()
        })

        it('should not match partial fence like ```mermaidx', () => {
            const def = getTokenizerDef()
            // start() reports only what tokenizer() could accept, and
            // ```mermaidx has no line break directly after "mermaid".
            const result = def.start!.call({} as never, '```mermaidx\ngraph TD\n```')
            expect(result).toBeUndefined()
        })
    })

    describe('tokenizer()', () => {
        it('should tokenize a fenced mermaid block', () => {
            const def = getTokenizerDef()
            const src = '```mermaid\ngraph TD\n    A --> B\n```'
            const token = def.tokenizer.call({} as never, src, [])
            expect(token).toBeDefined()
            expect(token!.type).toBe('mermaid')
            expect(token!.raw).toBe(src)
            expect(token!.text).toBe('graph TD\n    A --> B')
        })

        it('should trim whitespace from the diagram text', () => {
            const def = getTokenizerDef()
            const src = '```mermaid\n  graph TD  \n```'
            const token = def.tokenizer.call({} as never, src, [])
            expect(token).toBeDefined()
            expect(token!.text).toBe('graph TD')
        })

        it('should return undefined for non-mermaid content', () => {
            const def = getTokenizerDef()
            const src = '```javascript\nconsole.log("hi")\n```'
            const token = def.tokenizer.call({} as never, src, [])
            expect(token).toBeUndefined()
        })

        it('should return undefined for plain text', () => {
            const def = getTokenizerDef()
            const token = def.tokenizer.call({} as never, 'just plain text', [])
            expect(token).toBeUndefined()
        })

        it('should handle multi-line diagram content', () => {
            const def = getTokenizerDef()
            const diagram = 'sequenceDiagram\n    A->>B: Hello\n    B->>A: Hi'
            const src = `\`\`\`mermaid\n${diagram}\n\`\`\``
            const token = def.tokenizer.call({} as never, src, [])
            expect(token).toBeDefined()
            expect(token!.text).toBe(diagram)
        })

        it('should return undefined for empty string', () => {
            const def = getTokenizerDef()
            const token = def.tokenizer.call({} as never, '', [])
            expect(token).toBeUndefined()
        })

        it('should return empty text for an empty mermaid block', () => {
            const def = getTokenizerDef()
            const src = '```mermaid\n```'
            const token = def.tokenizer.call({} as never, src, [])
            expect(token).toBeDefined()
            expect(token!.text).toBe('')
            expect(token!.raw).toBe(src)
        })

        it('should return undefined for unclosed mermaid fence', () => {
            const def = getTokenizerDef()
            const src = '```mermaid\ngraph TD\n    A --> B'
            const token = def.tokenizer.call({} as never, src, [])
            expect(token).toBeUndefined()
        })

        it('should not match case-insensitive variants', () => {
            const def = getTokenizerDef()
            expect(def.tokenizer.call({} as never, '```Mermaid\ngraph TD\n```', [])).toBeUndefined()
            expect(def.tokenizer.call({} as never, '```MERMAID\ngraph TD\n```', [])).toBeUndefined()
        })

        it('should not match ```mermaidx (extra characters after mermaid)', () => {
            const def = getTokenizerDef()
            const src = '```mermaidx\ngraph TD\n```'
            const token = def.tokenizer.call({} as never, src, [])
            expect(token).toBeUndefined()
        })

        it('should only match from the start of the string', () => {
            const def = getTokenizerDef()
            const src = 'prefix ```mermaid\ngraph TD\n```'
            const token = def.tokenizer.call({} as never, src, [])
            expect(token).toBeUndefined()
        })

        it('should match only the first closing fence', () => {
            const def = getTokenizerDef()
            const src = '```mermaid\ngraph TD\n```\nextra content\n```'
            const token = def.tokenizer.call({} as never, src, [])
            expect(token).toBeDefined()
            expect(token!.raw).toBe('```mermaid\ngraph TD\n```')
            expect(token!.text).toBe('graph TD')
        })

        it('should handle diagram text with special characters', () => {
            const def = getTokenizerDef()
            const src = '```mermaid\ngraph TD\n    A["Node with (parens) & <angles>"]\n```'
            const token = def.tokenizer.call({} as never, src, [])
            expect(token).toBeDefined()
            expect(token!.text).toBe('graph TD\n    A["Node with (parens) & <angles>"]')
        })

        it('should return a new object on each call', () => {
            const def = getTokenizerDef()
            const src = '```mermaid\ngraph TD\n```'
            const token1 = def.tokenizer.call({} as never, src, [])
            const token2 = def.tokenizer.call({} as never, src, [])
            expect(token1).not.toBe(token2)
            expect(token1).toEqual(token2)
        })
    })

    describe('renderOpenFences', () => {
        const openOptions: MarkedMermaidOptions = { renderOpenFences: true }

        it('emits a closed:false token for an open fence, with only complete lines in text', () => {
            const def = getTokenizerDef(openOptions)
            const src = '```mermaid\ngraph TD\n    A --> B\n    B --'
            const token = def.tokenizer.call({} as never, src, [])
            expect(token).toEqual({
                type: 'mermaid',
                raw: src,
                text: 'graph TD\n    A --> B',
                closed: false
            })
        })

        it('emits no closed key for a closed fence', () => {
            const def = getTokenizerDef(openOptions)
            const src = '```mermaid\ngraph TD\n    A --> B\n```'
            const token = def.tokenizer.call({} as never, src, [])
            expect(token).toBeDefined()
            expect(token!.text).toBe('graph TD\n    A --> B')
            expect('closed' in token!).toBe(false)
        })

        it('emits empty text for an open fence with no body yet', () => {
            const def = getTokenizerDef(openOptions)
            const src = '```mermaid\n'
            const token = def.tokenizer.call({} as never, src, [])
            expect(token).toEqual({ type: 'mermaid', raw: src, text: '', closed: false })
        })

        it('emits empty text while the first diagram line is still incomplete', () => {
            const def = getTokenizerDef(openOptions)
            const src = '```mermaid\ngraph TD'
            const token = def.tokenizer.call({} as never, src, [])
            expect(token).toEqual({ type: 'mermaid', raw: src, text: '', closed: false })
        })

        it('returns undefined for an open fence when the option is not set', () => {
            const def = getTokenizerDef()
            const token = def.tokenizer.call({} as never, '```mermaid\ngraph TD\n    A --> B', [])
            expect(token).toBeUndefined()
        })
    })

    describe('factory', () => {
        it('should return a new extension object on each call', () => {
            const ext1 = markedMermaid()
            const ext2 = markedMermaid()
            expect(ext1).not.toBe(ext2)
            expect(ext1.extensions![0].name).toBe(ext2.extensions![0].name)
        })
    })

    describe('fence text that cannot open a diagram', () => {
        it('start() ignores "```mermaid" with no line break directly after it', () => {
            const def = getTokenizerDef()
            expect(def.start!.call({} as never, 'text ```mermaid')).toBeUndefined()
            expect(def.start!.call({} as never, '```mermaid```mermaid```mermaid')).toBeUndefined()
            expect(def.start!.call({} as never, 'a ```mermaid b\n```mermaid\ngraph TD')).toBe(15)
        })

        it.each(['Use a ```mermaid fence for diagrams', 'Inline ```mermaid x``` sample'])(
            'leaves %j exactly as Marked lexes it without the extension',
            (source) => {
                const strip = (tokens: unknown) => JSON.parse(JSON.stringify(tokens))
                expect(strip(new Marked(markedMermaid()).lexer(source))).toEqual(
                    strip(new Marked().lexer(source))
                )
            }
        )
    })
})
