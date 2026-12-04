import type { Token, Tokenizer, Tokens } from 'marked'
import {
    assertMappedValue,
    concatMapped,
    mappedSource,
    replaceMapped,
    replacementMapped,
    sliceMapped,
    trimMapped,
    type MappedView
} from '../streaming-provenance.js'
type RuleSet = Tokenizer['rules']
interface GrammarEvent {
    rule: string
    token?: Token
    text?: string
    /** `blockquote` and `fences`: lexed at the top level, outside any block quote. */
    expandColumns?: boolean
}
const empty = () => mappedSource('')
/**
 * Pseudo-rule for text the inline lexer emits itself, not a Tokenizer method
 * name. As of marked 18.4.0 the lexer consumes a run of `*`, `_` or `~` that
 * has no possible closer as literal text without calling a tokenizer.
 */
export const LEXER_TEXT = '\0lexerText'
const newline = (view: MappedView, at: number) => sliceMapped(view, at, at + 1)
/**
 * Replays marked's `unescapeLinkLabel` (18.4.0): drops the
 * backslash of `\[` and `\]`, except inside a code span, whose content is
 * literal.
 */
const unescapeLabel = (view: MappedView, rules: RuleSet) => {
    const value = view.value
    const pieces: MappedView[] = []
    let start = 0
    for (let i = 0; i < value.length; i++) {
        if (value[i] === '`') {
            const code = rules.inline.code.exec(value.slice(i))
            if (code) {
                i += code[0].length - 1
                continue
            }
        }
        if (value[i] === '\\' && (value[i + 1] === '[' || value[i + 1] === ']')) {
            pieces.push(sliceMapped(view, start, i))
            start = ++i
        }
    }
    pieces.push(sliceMapped(view, start))
    return concatMapped(...pieces)
}
/**
 * Replays marked's `decodeNumericCharacterReferences` (18.4.0):
 * text without a numeric reference is left alone; otherwise every numeric
 * reference is decoded and every `&` that is not part of a reference becomes
 * `&amp;`, so a decoded character cannot join its neighbours into a new one.
 */
const decodeNumeric = (view: MappedView, rules: RuleSet) =>
    rules.other.numericCharacterReference.test(view.value)
        ? replaceMapped(view, rules.other.numericCharacterReferenceOrAmpersand, (match, input) => {
              if (match[1] === undefined && match[2] === undefined)
                  return replacementMapped('&amp;', input)
              const code = Number.parseInt(match[1] ?? match[2], match[1] === undefined ? 16 : 10)
              const invalid = code === 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)
              return replacementMapped(
                  invalid ? '�' : code === 38 ? '&amp;' : String.fromCodePoint(code),
                  input
              )
          })
        : view
export const expandTabs = (view: MappedView, indent = 0): MappedView => {
    let col = indent
    const pieces: MappedView[] = []
    // Marked's tab columns count codepoints, while mapping offsets are UTF-16.
    let at = 0
    for (const char of view.value) {
        const input = sliceMapped(view, at, at + char.length)
        const width = char === '\t' ? 4 - (col % 4) : 1
        pieces.push(char === '\t' ? replacementMapped(' '.repeat(width), input) : input)
        col += width
        at += char.length
    }
    return concatMapped(...pieces)
}
/** Four spaces marked inserts itself; they have no source. */
const padding = () => replacementMapped('    ', empty())
/**
 * A list item line that is not indented enough to be dedented, as marked
 * appends it to the item contents (18.4.0): usually unchanged, but indented
 * four spaces when dropping the item indent would turn it into a setext
 * underline or into another list item.
 *
 * @param next - The source line
 * @param expanded - `next` with its leading tabs expanded
 * @param previous - The preceding line as marked's `line` holds it
 * @param lazy - Whether the preceding line was itself a lazy continuation
 * @param rules - The tokenizer's rules
 * @param pedantic - Whether pedantic mode is on
 * @returns The mapped continuation
 */
const lazyContinuation = (
    next: MappedView,
    expanded: MappedView,
    previous: string,
    lazy: boolean,
    rules: RuleSet,
    pedantic: boolean
): MappedView => {
    if (pedantic) return next
    if (
        /^ {0,3}(?:=+|-+) *$/.test(next.value) &&
        rules.block.lheading.test(`${previous}\n${next.value}`)
    )
        return concatMapped(
            padding(),
            replaceMapped(expanded, /^ {0,3}/, () => empty())
        )
    const nested =
        !lazy && expanded.value.startsWith('    ') ? rules.block.list.exec(previous) : null
    if (nested?.[2]) {
        const markerWidth = nested[1].length
        const content = nested[2].replace(
            rules.other.leadingSpaceTab,
            (whitespace) => expandTabs(mappedSource(whitespace), markerWidth).value
        )
        const pad = content.search(rules.other.nonSpaceChar)
        if (
            pad > 0 &&
            pad <= 4 &&
            !rules.other.nestedBlockMarker.test(content.slice(pad)) &&
            expanded.value.search(rules.other.nonSpaceChar) >= markerWidth + pad &&
            rules.other.listInterruptsParagraph.test(expanded.value.slice(markerWidth + pad))
        )
            return concatMapped(padding(), expanded)
    }
    return next
}
export const linesMapped = (view: MappedView): MappedView[] => {
    let at = 0
    return view.value.split('\n').map((line) => {
        const result = sliceMapped(view, at, at + line.length)
        at += line.length + 1
        return result
    })
}
/** An item begins with at most one blank line: after a second one marked reads no further lines. */
const endsAfterBlankStart = (first: string, lines: MappedView[], rules: RuleSet) =>
    !first.trim() && lines.length > 1 && rules.other.blankLine.test(lines[1].value)
/** Replay list contents from the authoritative item raw spans. Items are sequential, never searched. */
export const listViews = (
    raw: MappedView,
    token: Tokens.List,
    rules: RuleSet,
    pedantic: boolean
): MappedView[] => {
    let cursor = 0
    const bullet = token.ordered
        ? `\\d{1,9}\\${token.raw.match(/^ *\d+([.)])/)![1]}`
        : pedantic
          ? '[*+-]'
          : `\\${token.raw.trimStart()[0]}`
    return token.items.map((item, index) => {
        const itemRaw = sliceMapped(raw, cursor, cursor + item.raw.length)
        assertMappedValue(itemRaw, item.raw, 'list item raw')
        cursor += item.raw.length
        const cap = rules.other.listItemRegex(bullet).exec(itemRaw.value)!
        const first = cap[2].split('\n', 1)[0]
        const bulletIndent = cap[1].length
        let line = sliceMapped(itemRaw, bulletIndent, bulletIndent + first.length)
        line = pedantic
            ? expandTabs(line, bulletIndent)
            : replaceMapped(line, rules.other.leadingSpaceTab, (_match, input) =>
                  expandTabs(input, bulletIndent)
              )
        let indent: number
        let contents: MappedView
        if (pedantic) {
            indent = 2
            contents = sliceMapped(line, line.value.length - line.value.trimStart().length)
        } else if (!line.value.trim()) {
            indent = bulletIndent + 1
            contents = empty()
        } else {
            indent = line.value.search(rules.other.nonSpaceChar)
            indent = indent > 4 ? 1 : indent
            contents = sliceMapped(line, indent)
            indent += bulletIndent
        }
        const lines = linesMapped(itemRaw)
        if (itemRaw.value.endsWith('\n')) lines.pop()
        if (endsAfterBlankStart(line.value, lines, rules)) lines.length = 1
        let lineOffset = lines[0].value.length
        // marked's `line`: the previous line as later checks see it.
        let previous = pedantic || !line.value.trim() ? line.value : contents.value
        let lazy = false
        for (let i = 1; i < lines.length; i++) {
            let next = lines[i]
            if (pedantic)
                next = replaceMapped(next, rules.other.listReplaceNesting, (_match, input) =>
                    replacementMapped('  ', input)
                )
            const expanded = pedantic
                ? next
                : replaceMapped(next, rules.other.leadingSpaceTab, (_match, input) =>
                      expandTabs(input)
                  )
            const dedented =
                expanded.value.search(rules.other.nonSpaceChar) >= indent || !next.value.trim()
            const continuation = dedented
                ? sliceMapped(expanded, indent)
                : lazyContinuation(next, expanded, previous, lazy, rules, pedantic)
            contents = concatMapped(contents, newline(itemRaw, lineOffset), continuation)
            lazy = !dedented
            previous = expanded.value.slice(indent)
            lineOffset += lines[i].value.length + 1
        }
        if (index === token.items.length - 1) contents = trimMapped(contents, true)
        // item.text has already had a task marker removed, but its block frame did not.
        return contents
    })
}
export const tableCells = (row: MappedView, count?: number): MappedView[] => {
    const cells: MappedView[] = []
    let at = 0
    for (let i = 0; i < row.value.length; i++) {
        if (row.value[i] !== '|') continue
        let slashes = 0
        for (let j = i - 1; j >= 0 && row.value[j] === '\\'; j--) slashes++
        if (slashes % 2) continue
        cells.push(sliceMapped(row, at, i))
        at = i + 1
    }
    cells.push(sliceMapped(row, at))
    if (!cells[0].value.trim()) cells.shift()
    if (cells.length && !cells.at(-1)!.value.trim()) cells.pop()
    if (count) {
        cells.splice(count)
        while (cells.length < count) cells.push(empty())
    }
    return cells.map((cell) =>
        replaceMapped(trimMapped(cell), /\\\|/g, (_match, input) => sliceMapped(input, 1))
    )
}

export const normalizeBlock = (view: MappedView, pedantic: boolean): MappedView =>
    pedantic
        ? replaceMapped(
              replaceMapped(view, /\t/g, (_match, input) => replacementMapped('    ', input)),
              /^ +$/gm,
              () => empty()
          )
        : view

export const createTextAdapters = (rules: RuleSet, pedantic: boolean) => {
    const adaptParagraph = (event: GrammarEvent, raw: MappedView): MappedView | undefined => {
        const token = event.token!
        let text: MappedView | undefined
        if (event.rule === 'reflink' && token.type !== 'text') {
            const cap = rules.inline.reflink.exec(raw.value) ?? rules.inline.nolink.exec(raw.value)!
            text = unescapeLabel(
                sliceMapped(
                    raw,
                    raw.value[0] === '!' ? 2 : 1,
                    (raw.value[0] === '!' ? 2 : 1) + cap[1].length
                ),
                rules
            )
        } else text = sliceMapped(raw, 0, event.text!.length)
        if (event.rule === 'inlineText' && !(token as Tokens.Text).escaped)
            text = decodeNumeric(raw, rules)
        return text
    }
    /**
     * Replays marked's block `text` tokenizer (18.4.0): indented
     * lines after the first continue the text, with their code indentation
     * removed.
     */
    const adaptBlockText = (event: GrammarEvent, raw: MappedView): MappedView | undefined => {
        const first = rules.block.text.exec(raw.value)?.[0].length ?? raw.value.length
        if (first === raw.value.length) return adaptParagraph(event, raw)
        return concatMapped(
            sliceMapped(raw, 0, first),
            replaceMapped(sliceMapped(raw, first), rules.other.codeRemoveIndent, () => empty())
        )
    }
    const adaptEmStrong = (event: GrammarEvent, raw: MappedView): MappedView | undefined => {
        const token = event.token!

        const width =
            token.type === 'strong' ? 2 : token.type === 'em' ? 1 : /^~+/.exec(raw.value)![0].length
        const text = sliceMapped(raw, width, raw.value.length - width)
        return text
    }
    const adaptLink = (_event: GrammarEvent, raw: MappedView): MappedView | undefined => {
        const cap = rules.inline.link.exec(raw.value)!
        const start = raw.value[0] === '!' ? 2 : 1
        const text = unescapeLabel(sliceMapped(raw, start, start + cap[1].length), rules)
        return text
    }
    const adaptHtml = (_event: GrammarEvent, raw: MappedView): MappedView | undefined => {
        const text = raw
        return text
    }
    const adaptEscape = (_event: GrammarEvent, raw: MappedView): MappedView | undefined => {
        const text = sliceMapped(raw, 1)
        return text
    }
    const adaptAutolink = (_event: GrammarEvent, raw: MappedView): MappedView | undefined => {
        const text = sliceMapped(raw, 1, raw.value.length - 1)
        return text
    }
    const adaptUrl = (_event: GrammarEvent, raw: MappedView): MappedView | undefined => {
        const text = raw
        return text
    }
    const adaptHeading = (_event: GrammarEvent, raw: MappedView): MappedView | undefined => {
        let text: MappedView | undefined

        const cap = new RegExp(rules.block.heading.source, rules.block.heading.flags + 'd').exec(
            raw.value
        )!
        const range = cap.indices![2]!
        text = trimMapped(sliceMapped(raw, range[0], range[1]))
        if (rules.other.endingHash.test(text.value)) {
            const end = text.value.replace(/#+$/, '').length
            if (pedantic || !end || rules.other.endingSpaceTabChar.test(text.value.slice(0, end)))
                text = trimMapped(sliceMapped(text, 0, end))
        }
        return text
    }
    const adaptLheading = (_event: GrammarEvent, raw: MappedView): MappedView | undefined => {
        const cap = rules.block.lheading.exec(raw.value)!
        const text = trimMapped(sliceMapped(raw, 0, cap[1].length))
        return text
    }
    const adaptCodespan = (_event: GrammarEvent, raw: MappedView): MappedView | undefined => {
        let text: MappedView | undefined

        const width = /^`+/.exec(raw.value)![0].length
        text = replaceMapped(
            sliceMapped(raw, width, raw.value.length - width),
            rules.other.newLineCharGlobal,
            (_match, input) => replacementMapped(' ', input)
        )
        if (
            rules.other.nonSpaceChar.test(text.value) &&
            text.value.startsWith(' ') &&
            text.value.endsWith(' ')
        )
            text = sliceMapped(text, 1, text.value.length - 1)
        return text
    }
    const adaptCode = (_event: GrammarEvent, raw: MappedView): MappedView | undefined => {
        const text = replaceMapped(raw, rules.other.codeRemoveIndent, () => empty())
        return text
    }
    /**
     * Replays marked's `fences` tokenizer and its `indentCodeCompensation`
     * (18.4.0): up to the fence's own indentation is removed from each line,
     * a tab inside that indentation runs to column four when the tab column
     * is known, and the line break the pattern leaves outside the capture is
     * kept when the content ends in a blank line.
     */
    const adaptFences = (event: GrammarEvent, raw: MappedView): MappedView | undefined => {
        const cap = new RegExp(rules.block.fences.source, rules.block.fences.flags + 'd').exec(
            raw.value
        )!
        const range = cap.indices![3]
        let text = range ? sliceMapped(raw, range[0], range[1]) : empty()
        const fenceIndent = rules.other.indentCodeCompensation.exec(raw.value)?.[1].length
        if (fenceIndent !== undefined && range) {
            const lines = linesMapped(text)
            let at = 0
            const pieces: MappedView[] = []
            lines.forEach((line, index) => {
                if (index) pieces.push(newline(text, at - 1))
                at += line.value.length + 1
                const indent = rules.other.beginningSpace.exec(line.value)?.[0]
                if (indent === undefined) return pieces.push(line)
                const tab = indent.indexOf('\t')
                if (tab !== -1 && tab < fenceIndent) {
                    if (event.expandColumns)
                        return pieces.push(
                            replacementMapped(
                                ' '.repeat(4 - fenceIndent),
                                sliceMapped(line, 0, tab + 1)
                            ),
                            sliceMapped(line, tab + 1)
                        )
                    if (raw.value[fenceIndent] === '~') return pieces.push(line)
                }
                return pieces.push(sliceMapped(line, Math.min(indent.length, fenceIndent)))
            })
            text = concatMapped(...pieces)
        }
        if (range && (text.value === '' || text.value.endsWith('\n'))) {
            const after = sliceMapped(raw, range[1], range[1] + 1)
            text = concatMapped(
                text,
                after.value === '\n' ? after : replacementMapped('\n', empty())
            )
        }
        return text
    }
    const textAdapters: Record<
        string,
        (_event: GrammarEvent, _raw: MappedView) => MappedView | undefined
    > = {
        paragraph: adaptParagraph,
        text: adaptBlockText,
        inlineText: adaptParagraph,
        reflink: adaptParagraph,
        emStrong: adaptEmStrong,
        del: adaptEmStrong,
        link: adaptLink,
        html: adaptHtml,
        tag: adaptHtml,
        escape: adaptEscape,
        autolink: adaptAutolink,
        url: adaptUrl,
        [LEXER_TEXT]: adaptUrl,
        heading: adaptHeading,
        lheading: adaptLheading,
        codespan: adaptCodespan,
        code: adaptCode,
        fences: adaptFences
    }
    return textAdapters
}
