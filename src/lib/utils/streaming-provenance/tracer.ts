import { Lexer, Tokenizer, type Token, type TokenizerExtensionFunction, type Tokens } from 'marked'
import {
    assertMappedValue,
    concatMapped,
    mappedSource,
    ProvenanceCollector,
    replaceMapped,
    replacementMapped,
    sliceMapped,
    type MappedView
} from '../streaming-provenance.js'
import {
    createTextAdapters,
    expandTabs,
    LEXER_TEXT,
    linesMapped,
    listViews,
    normalizeBlock,
    tableCells
} from './grammar.js'

// The installed grammar remains authoritative. Adapters replay only its input transformations.
type AnyToken = Token & { text?: string; tokens?: Token[] }
interface Frame {
    source: string
    normalized: string
    tokens: Token[]
    inline: boolean
    events: Event[]
    cursor: number
    last?: AnyToken
    /** Inline frames: `events.length` and `tokens.length` at the latest first probe. */
    probe?: { events: number; tokens: number }
}
interface Event {
    rule: string
    input: string
    offset: number
    token?: AnyToken
    raw?: string
    text?: string
    target?: AnyToken
    frames: Frame[]
    frame: Frame
    steps: (Frame | Event)[]
    /** `blockquote` and `fences`: lexed at the top level, outside any block quote. */
    expandColumns?: boolean
}
type TokenizerMethod = (..._args: unknown[]) => AnyToken | undefined
type Provenance = NonNullable<ReturnType<ProvenanceCollector['get']>>
/** A block quote cannot lazily continue after one of these. */
const QUOTE_ENDING_TYPES = new Set(['code', 'heading', 'hr', 'html', 'table'])
const isSpaceOrTab = (char: string | undefined) => char === ' ' || char === '\t'
/** Handle on an instrumented lex. */
export interface LexerTrace {
    /** Removes the probes. Call as soon as the lex returns or throws, before `resolve`. */
    release: () => void
    /** Maps the lexed tokens to their source; on failure marks them all unknown. */
    resolve: () => void
}
const empty = () => mappedSource('')
/** Pseudo-rule for a top-level extension token; not a Tokenizer method name. */
const EXTENSION = '\0extension'
/** Instance-local tracer. Frames are captured provisionally, then resolved from accepted rules. */
export const traceLexer = (
    lexer: Lexer,
    source: string,
    inline: boolean,
    collector: ProvenanceCollector,
    base: number,
    suppliedTokenizer = false
): LexerTrace => {
    const tokenizer = lexer.options.tokenizer!
    const rules = tokenizer.rules
    const stack: Frame[] = []
    const calls: Event[] = []
    const owners = new WeakMap<Token[], object>()
    const roots: Frame[] = []
    const unsupported =
        suppliedTokenizer ||
        (!!lexer.options.tokenizer && Object.getPrototypeOf(tokenizer) !== Tokenizer.prototype) ||
        !!lexer.options.walkTokens
    // Supplied tokenizers may override instance methods without subclassing. Never instrument
    // or mutate such shared instances. walkTokens may rewrite any token after lexing, so it
    // conservatively makes this whole parse unknown; equality of type/raw/text cannot establish
    // origins.
    if (unsupported)
        return {
            resolve: () => {
                collector.capture(lexer.tokens)
            },
            release: () => {}
        }

    // Extension tokenizers are opaque: their tokens, and everything lexed on their behalf,
    // stay unknown. Built-in tokens around them keep exact provenance. Merging built-in text
    // into an opaque token (or any resolution failure) poisons the whole parse back to unknown.
    // A top-level extension token still records its source span, so it can arrive as one unit.
    let suspended = 0
    let poisoned = false
    const opaque = new WeakSet<object>()
    const extensions = lexer.options.extensions
    if (extensions) {
        const wrap = (fn: TokenizerExtensionFunction): TokenizerExtensionFunction =>
            function (src, tokens) {
                const frame = stack.at(-1)
                const top = !suspended && frame
                if (top) finish(frame)
                const queued = lexer.inlineQueue.length
                suspended++
                let token: ReturnType<TokenizerExtensionFunction>
                try {
                    token = fn.call(this, src, tokens)
                } finally {
                    suspended--
                }
                for (const entry of lexer.inlineQueue.slice(queued)) opaque.add(entry.tokens)
                if (token) opaque.add(token)
                // Extensions run before the probes that advance the cursor, so locate the token
                // from the unconsumed input. The token is already its own target: never a merge.
                if (token && top)
                    frame.events.push({
                        rule: EXTENSION,
                        input: src,
                        offset:
                            (frame.inline ? frame.source.length : frame.normalized.length) -
                            src.length,
                        token,
                        raw: token.raw,
                        target: token,
                        frames: [],
                        frame,
                        steps: []
                    })
                return token
            }
        // The lexer owns a shallow copy of the caller's options; replace, never mutate, the
        // shared extensions object.
        lexer.options = {
            ...lexer.options,
            extensions: {
                ...extensions,
                ...(extensions.block ? { block: extensions.block.map(wrap) } : {}),
                ...(extensions.inline ? { inline: extensions.inline.map(wrap) } : {})
            }
        }
    }

    for (const kind of ['blockTokens', 'inlineTokens'] as const) {
        const original = lexer[kind].bind(lexer)
        const wrapped = (input: string, tokens: Token[] = [], clipped?: boolean) => {
            if (suspended || opaque.has(tokens)) {
                suspended++
                try {
                    return original(input, tokens, clipped)
                } finally {
                    suspended--
                }
            }
            const frame: Frame = {
                source: input,
                normalized: normalizeBlock(mappedSource(input), lexer.options.pedantic ?? false)
                    .value,
                tokens,
                inline: kind === 'inlineTokens',
                events: [],
                cursor: 0
            }
            if (calls.length) {
                calls.at(-1)!.frames.push(frame)
                calls.at(-1)!.steps.push(frame)
            } else roots.push(frame)
            stack.push(frame)
            const output = original(input, tokens, clipped)
            finish(frame)
            if (frame.inline) recordLexerText(frame, frame.source.length)
            frame.last = frame.tokens.at(-1) as AnyToken | undefined
            stack.pop()
            return output
        }
        if (kind === 'blockTokens') lexer.blockTokens = wrapped as typeof lexer.blockTokens
        else lexer.inlineTokens = wrapped
    }
    /**
     * Records source the inline lexer consumed since the latest first probe
     * without any tokenizer accepting it: the lexer pushed it as a new text
     * token, or appended it to the preceding one.
     */
    const recordLexerText = (frame: Frame, cursor: number) => {
        const probe = frame.probe
        if (!probe || cursor <= frame.cursor || frame.events.length !== probe.events) return
        const raw = frame.source.slice(frame.cursor, cursor)
        const last = frame.tokens.at(-1) as AnyToken
        const pushed = frame.tokens.length > probe.tokens
        frame.events.push({
            rule: LEXER_TEXT,
            input: frame.source.slice(frame.cursor),
            offset: frame.cursor,
            token: pushed ? last : ({ type: 'text', raw, text: raw } as AnyToken),
            raw,
            text: raw,
            target: last,
            frames: [],
            frame,
            steps: []
        })
    }
    /**
     * The first tokenizer the lexer tries in each loop pass (`escape` inline, `space` in a
     * block) receives the full unconsumed frame, unlike clipped text probes, so it places
     * the cursor.
     */
    const firstProbe = (frame: Frame, input: string) => {
        finish(frame)
        if (!frame.inline) {
            frame.cursor = frame.normalized.length - input.length
            return
        }
        const cursor = frame.source.length - input.length
        recordLexerText(frame, cursor)
        frame.cursor = cursor
        frame.probe = { events: frame.events.length, tokens: frame.tokens.length }
    }
    const finish = (frame: Frame) => {
        const event = frame.events.at(-1)
        if (!event?.token || event.target) return
        if (frame.tokens.includes(event.token)) event.target = event.token
        else {
            const last = frame.tokens.at(-1) as AnyToken | undefined
            // Only actual mutation of the preceding emitted token is a merge. A definition
            // that follows a paragraph is appended to it; any other one is pushed.
            if (
                (last && (last.type === 'text' || last.type === 'paragraph')) ||
                (last && event.rule === 'space' && event.raw?.length === 1)
            )
                event.target = last
        }
    }
    // The probes go on `Tokenizer.prototype` for the duration of this synchronous lex, and
    // only act on this lexer's tokenizer. An own method on the instance would change the
    // parse: marked compares `tokenizer.paragraph` (and `emStrong`, `del`) with the prototype's
    // to detect a custom tokenizer, and then stops merging adjacent paragraphs.
    const methods = Tokenizer.prototype as unknown as Record<string, TokenizerMethod>
    const restore: (() => void)[] = []
    for (const rule of Object.getOwnPropertyNames(Tokenizer.prototype)) {
        if (rule === 'constructor') continue
        const method = methods[rule]
        restore.push(() => {
            methods[rule] = method
        })
        methods[rule] = function (this: unknown, ...args) {
            if (this !== tokenizer || suspended) return method.apply(this, args)
            const original = (...probeArgs: unknown[]) => method.apply(tokenizer, probeArgs)
            const frame = stack.at(-1)!
            const input = args[0] as string
            if (rule === (frame.inline ? 'escape' : 'space')) firstProbe(frame, input)
            const parent = calls.at(-1)
            const direct = parent?.frame === frame && (rule === 'blockquote' || rule === 'list')
            const event: Event = {
                rule,
                input,
                offset: direct ? 0 : frame.cursor,
                frames: [],
                frame,
                steps: []
            }
            if (rule === 'blockquote' || rule === 'fences')
                event.expandColumns = lexer.state.top && !lexer.state.inBlockquote
            calls.push(event)
            const token = original(...args)
            calls.pop()
            if (token) {
                event.token = token
                event.raw = token.raw
                event.text = token.text
                if (direct) {
                    event.target = token
                    parent.steps.push(event)
                } else frame.events.push(event)
            }
            return token
        }
    }
    const release = () => {
        // Newest first, so nested traces unwind to the methods they found.
        while (restore.length) restore.pop()!()
    }
    const textAdapters = createTextAdapters(rules, lexer.options.pedantic ?? false)
    const resolveTable = (token: AnyToken, raw: MappedView) => {
        const cap = new RegExp(rules.block.table.source, rules.block.table.flags + 'd').exec(
            raw.value
        )!
        const headerRange = cap.indices![1]!
        const cells = tableCells(sliceMapped(raw, headerRange[0], headerRange[1]))
        const table = token as Tokens.Table
        table.header.forEach((cell, i) => {
            collector.set(cell, {
                exact: true,
                sourceSpans: cells[i].runs.flatMap((run) => run.sources),
                text: assertMappedValue(cells[i], cell.text, 'header cell')
            })
            owners.set(cell.tokens, cell)
        })
        if (cap.indices![3]) {
            const range = cap.indices![3]
            const rows = linesMapped(
                replaceMapped(
                    sliceMapped(raw, range[0], range[1]),
                    rules.other.tableRowBlankLine,
                    () => empty()
                )
            )
            table.rows.forEach((row, i) => {
                const mapped = tableCells(rows[i], table.header.length)
                row.forEach((cell, j) => {
                    collector.set(cell, {
                        exact: true,
                        sourceSpans: mapped[j].runs.flatMap((run) => run.sources),
                        text: assertMappedValue(mapped[j], cell.text, 'row cell')
                    })
                    owners.set(cell.tokens, cell)
                })
            })
        }
    }
    /**
     * Replays marked's `splitBlockquoteLine`: reads the `>` markers at the
     * start of a line. `expanded` has the tabs in them and in the first four
     * columns of content indentation expanded, `keptIndent` only the tab the
     * optional space after the last marker cuts into, and `content` is what
     * follows the markers.
     */
    const splitQuoteLine = (line: MappedView, maxDepth: number) => {
        const value = line.value
        const tabWidth = (char: string, col: number) => (char === '\t' ? 4 - (col % 4) : 1)
        let i = 0
        let col = 0
        let depth = 0
        let contentCol = 0
        const prefix: MappedView[] = []
        while (depth < maxDepth) {
            let j = i
            let markerCol = col
            while (isSpaceOrTab(value[j])) {
                markerCol += tabWidth(value[j], markerCol)
                j++
            }
            if (value[j] !== '>' || markerCol - contentCol > 3) break
            const gap = sliceMapped(line, i, j)
            const spaces = ' '.repeat(markerCol - col)
            prefix.push(
                gap.value === spaces ? gap : replacementMapped(spaces, gap),
                sliceMapped(line, j, j + 1)
            )
            depth++
            i = j + 1
            col = markerCol + 1
            contentCol = isSpaceOrTab(value[i]) ? col + 1 : col
        }
        if (depth === 0) return { depth, expanded: line, keptIndent: line, content: value }
        const indent: MappedView[] = []
        const keptIndent: MappedView[] = []
        while (isSpaceOrTab(value[i]) && col < contentCol + 4) {
            const added = tabWidth(value[i], col)
            const char = sliceMapped(line, i, i + 1)
            const spaces = replacementMapped(' '.repeat(added), char)
            indent.push(value[i] === '\t' ? spaces : char)
            keptIndent.push(col < contentCol && added > 1 ? spaces : char)
            col += added
            i++
        }
        const rest = sliceMapped(line, i)
        return {
            depth,
            expanded: concatMapped(...prefix, ...indent, rest),
            keptIndent: concatMapped(...prefix, ...keptIndent, rest),
            content: ' '.repeat(Math.max(0, col - contentCol)) + rest.value
        }
    }
    /** Replays marked's `expandBlockquoteTabs`, line by line. */
    const expandQuoteTabs = (lines: MappedView[]): MappedView[] => {
        let fence: { marker: string; depth: number } | undefined
        let inListItem = false
        return lines.map((line) => {
            if (inListItem) return line
            const split = splitQuoteLine(line, fence?.depth ?? Infinity)
            if (fence?.depth !== split.depth) fence = undefined
            if (fence) {
                const close = rules.other.blockquoteFenceClose.exec(split.content)?.[1]
                if (!close || close[0] !== fence.marker[0] || close.length < fence.marker.length)
                    return split.keptIndent
                fence = undefined
                return split.expanded
            }
            inListItem = rules.other.blockquoteListItemStart.test(split.content)
            if (inListItem) return line
            const open = rules.other.blockquoteFenceOpen.exec(split.content)?.[1]
            if (open) fence = { marker: open, depth: split.depth }
            return split.expanded
        })
    }
    /**
     * Replays how marked turns the lines of one block quote run into the text
     * it lexes: tab expansion, the setext guard, then marker removal.
     *
     * @param lines - The run's lines
     * @param newlines - The line break after each line but the last
     * @param expandColumns - Whether marked measures tab stops from the line
     *   start (only for an outermost, top-level block quote)
     * @returns The mapped text
     */
    const quoteText = (lines: MappedView[], newlines: MappedView[], expandColumns: boolean) => {
        const expand = expandColumns && lines.some((line) => line.value.includes('\t'))
        const joined = concatMapped(
            ...(expand ? expandQuoteTabs(lines) : lines).flatMap((line, i) =>
                i ? [newlines[i - 1], line] : [line]
            )
        )
        const tabs = replaceMapped(joined, rules.other.blockquoteMarkerWhitespace, (match, input) =>
            concatMapped(
                sliceMapped(input, 0, match[1].length),
                expandTabs(sliceMapped(input, match[1].length), match[1].length)
            )
        )
        return replaceMapped(
            replaceMapped(tabs, rules.other.blockquoteSetextReplace, (match, input) =>
                concatMapped(
                    sliceMapped(input, 0, 1),
                    replacementMapped('    ', empty()),
                    sliceMapped(input, input.value.length - match[1].length)
                )
            ),
            rules.other.blockquoteSetextReplace2,
            () => empty()
        )
    }
    /** Resolves a nested block quote or list that marked re-lexed with continuation lines. */
    const resolveDirect = (step: Event, directInput: MappedView) => {
        assertMappedValue(directInput, step.input, 'direct continuation input')
        resolve(
            {
                source: step.input,
                normalized: step.input,
                tokens: [step.token!],
                inline: false,
                events: [step],
                cursor: 0
            },
            directInput
        )
        return collector.get(step.token!)!
    }
    /** Replays marked's `blockquote` tokenizer (18.4.0) over the steps it recorded. */
    const resolveQuote = (event: Event, input: MappedView) => {
        const cap = rules.block.blockquote.exec(input.value)!
        const body = sliceMapped(input, 0, cap[0].replace(/\n+$/, '').length)
        const lines = linesMapped(body)
        const starts: number[] = []
        lines.reduce((at, line) => (starts.push(at), at + line.value.length + 1), 0)
        /** Lines `from` (inclusive) to `to` (exclusive), joined as in the source. */
        const span = (from: number, to: number) =>
            sliceMapped(body, starts[from], starts[to - 1] + lines[to - 1].value.length)
        /** The line break before line `index`. */
        const breakBefore = (index: number) => sliceMapped(body, starts[index] - 1, starts[index])
        const isQuoteLine = (index: number) => rules.other.blockquoteStart.test(lines[index].value)
        const steps = event.steps.values()
        const nextStep = <T extends Frame | Event>(direct: boolean): T => {
            const step = steps.next().value
            if (!step || 'events' in step === direct)
                throw new Error('Provenance block quote steps do not match the grammar')
            return step as T
        }
        // Marked concatenates a literal newline even when old raw already ends in one.
        const literalBreak = () => replacementMapped('\n', empty())
        const state = { raw: empty(), text: empty(), at: 0 }
        /** Lexes the next run: lines up to the first lazy line after a quoted one. */
        const lexRun = (): Frame => {
            const at = state.at
            let inQuote = false
            let end = at
            for (; end < lines.length; end++) {
                if (isQuoteLine(end)) inQuote = true
                else if (inQuote) break
            }
            const partText = quoteText(
                lines.slice(at, end),
                lines.slice(at + 1, end).map((_line, i) => breakBefore(at + 1 + i)),
                !!event.expandColumns
            )
            const rawSeparator = state.raw.value ? breakBefore(at) : empty()
            const textSeparator = state.text.value ? breakBefore(at) : empty()
            state.raw = concatMapped(state.raw, rawSeparator, span(at, end))
            state.text = concatMapped(state.text, textSeparator, partText)
            const frame = nextStep<Frame>(false)
            resolve(frame, partText, rawSeparator)
            state.at = end
            return frame
        }
        /** A nested block quote re-lexed with the lines left; `true` to keep going. */
        const continueQuote = (old: Provenance, rest: MappedView): boolean => {
            const step = nextStep<Event>(true)
            const continuation = replaceMapped(rest, rules.other.blockquoteSetextReplace2, () =>
                empty()
            )
            const directInput = concatMapped(old.raw!, literalBreak(), continuation)
            const next = resolveDirect(step, directInput)
            const leftover = directInput.value.slice(step.raw!.length).replace(/^\n/, '')
            const leftoverCount = leftover ? leftover.split('\n').length : 0
            const consumed = Math.max(lines.length - state.at - leftoverCount, 0)
            if (consumed > 0)
                state.raw = concatMapped(
                    state.raw,
                    breakBefore(state.at),
                    span(state.at, state.at + consumed)
                )
            state.text = concatMapped(
                sliceMapped(state.text, 0, state.text.value.length - old.text!.value.length),
                next.text!
            )
            state.at += consumed
            return state.at < lines.length && isQuoteLine(state.at)
        }
        /** A nested list re-lexed with the lines left; `true` to keep going. */
        const continueList = (old: Provenance, rest: MappedView): boolean => {
            const step = nextStep<Event>(true)
            const directInput = concatMapped(old.raw!, literalBreak(), rest)
            resolveDirect(step, directInput)
            const oldLength = old.raw!.value.length
            const consumed =
                step.raw!.length > oldLength
                    ? directInput.value.slice(oldLength + 1, step.raw!.length).split('\n').length
                    : 0
            if (consumed > 0) {
                const taken = span(state.at, state.at + consumed)
                state.raw = concatMapped(state.raw, breakBefore(state.at), taken)
                state.text = concatMapped(state.text, breakBefore(state.at), taken)
            }
            state.at += consumed
            return state.at === lines.length || isQuoteLine(state.at)
        }
        /** What marked does with the lines left after a run; `true` to keep going. */
        const continueAfter = (last: AnyToken | undefined): boolean => {
            if (last && QUOTE_ENDING_TYPES.has(last.type)) return false
            if (last?.type !== 'blockquote' && last?.type !== 'list') return true
            const old = collector.get(last)
            if (!old?.raw)
                throw new Error('Direct continuation has no mapped previous nested token')
            const rest = span(state.at, lines.length)
            return last.type === 'blockquote' ? continueQuote(old, rest) : continueList(old, rest)
        }
        while (state.at < lines.length) {
            const frame = lexRun()
            if (state.at === lines.length || !continueAfter(frame.last)) break
        }
        assertMappedValue(state.raw, event.raw!, 'blockquote raw construction')
        assertMappedValue(state.text, event.text!, 'blockquote text construction')
        const target = event.target!
        collector.set(target, {
            exact: true,
            raw: state.raw,
            text: state.text,
            sourceSpans: state.raw.runs.flatMap((run) => run.sources)
        })
        if (target.tokens) owners.set(target.tokens, target)
    }
    const mergeSeparator = (
        event: Event,
        frame: Frame,
        view: MappedView,
        text: MappedView | undefined,
        previousText: MappedView | undefined,
        leading: MappedView
    ) => {
        return !frame.inline && text && previousText
            ? event.offset
                ? sliceMapped(view, event.offset - 1, event.offset)
                : leading
            : empty()
    }
    /** Opaque targets stay unknown. A lone newline only extends their raw; any other merge poisons. */
    const mergesIntoOpaque = (event: Event) => {
        if (!event.target || !opaque.has(event.target)) return false
        if (!(event.rule === 'space' && event.raw?.length === 1)) poisoned = true
        return true
    }
    /** marked adds a line break before a merged definition unless the raw already ends in one. */
    const definitionBreak = (event: Event, previousRaw: MappedView, separator: MappedView) =>
        event.rule === 'def' && !previousRaw.value.endsWith('\n') ? separator : empty()
    /** A definition that follows a paragraph is appended to it, and its raw becomes text. */
    const isMergedDefinition = (event: Event) =>
        event.rule === 'def' && !!event.target && event.target !== event.token
    /** The text an event contributes, checked against the token marked produced. */
    const eventText = (event: Event, raw: MappedView) => {
        if (isMergedDefinition(event)) return raw
        const text = textAdapters[event.rule]?.(event, raw)
        return text && assertMappedValue(text, event.text!, event.rule)
    }
    const recordEvent = (
        event: Event,
        frame: Frame,
        view: MappedView,
        raw: MappedView,
        text: MappedView | undefined,
        leading: MappedView
    ) => {
        const token = event.token!
        const target = event.target
        if (mergesIntoOpaque(event)) return
        if (target) {
            const previous = target === token ? undefined : collector.get(target)
            const separator = mergeSeparator(event, frame, view, text, previous?.text, leading)
            const combinedText =
                previous?.text && text
                    ? concatMapped(previous.text, separator, text)
                    : (text ?? previous?.text)
            const combinedRaw = previous?.raw
                ? concatMapped(previous.raw, definitionBreak(event, previous.raw, separator), raw)
                : raw
            collector.set(target, {
                exact: true,
                sourceSpans: combinedRaw.runs.flatMap((run) => run.sources),
                raw: combinedRaw,
                ...(combinedText ? { text: combinedText } : {})
            })
            if (target.tokens) owners.set(target.tokens, target)
        }
    }
    const finalizeList = (list: Tokens.List, descendants: MappedView[]) => {
        list.items.forEach((item, i) => {
            let itemView = descendants[i]
            if (item.task) {
                itemView = replaceMapped(itemView, rules.other.listReplaceTask, () => empty())
                const first = item.tokens.find(
                    (child) => child.type === 'text' || child.type === 'paragraph'
                ) as AnyToken | undefined
                if (first) {
                    const map = collector.get(first)!
                    const textView = replaceMapped(map.text!, rules.other.listReplaceTask, () =>
                        empty()
                    )
                    collector.set(first, { ...map, text: textView })
                }
            }
            collector.set(item, {
                exact: true,
                sourceSpans: itemView.runs.flatMap((run) => run.sources),
                text: assertMappedValue(itemView, item.text, 'list item text')
            })
        })
    }
    const resolveEvent = (event: Event, frame: Frame, view: MappedView, leading: MappedView) => {
        const raw = sliceMapped(view, event.offset, event.offset + event.raw!.length)
        assertMappedValue(raw, event.raw!, `${event.rule} raw`)
        const token = event.token!
        if (event.rule === EXTENSION) {
            // Contents stay opaque: only the span is known, never a text mapping.
            collector.set(token, {
                exact: false,
                opaque: true,
                sourceSpans: raw.runs.flatMap((run) => run.sources),
                raw
            })
            return
        }
        const text = eventText(event, raw)
        const descendants =
            event.rule === 'list'
                ? listViews(raw, token as Tokens.List, rules, lexer.options.pedantic ?? false)
                : []
        if (event.rule === 'table') resolveTable(token, raw)
        if (
            !textAdapters[event.rule] &&
            !['list', 'table'].includes(event.rule) &&
            event.text !== undefined
        )
            throw new Error(`Missing built-in provenance adapter: ${event.rule}`)
        recordEvent(event, frame, view, raw, text, leading)
        // Children are provisional until the successful parent tells us its transformation.
        event.frames.forEach((child, i) => resolve(child, descendants[i] ?? text ?? raw))
        if (event.rule === 'list') finalizeList(token as Tokens.List, descendants)
        if ((event.rule === 'autolink' || event.rule === 'url') && token.tokens)
            token.tokens.forEach((child) =>
                collector.set(child, {
                    exact: true,
                    sourceSpans: text!.runs.flatMap((run) => run.sources),
                    raw: text,
                    text
                })
            )
    }
    const resolve = (frame: Frame, view: MappedView, leading = empty()) => {
        view = frame.inline ? view : normalizeBlock(view, lexer.options.pedantic ?? false)
        assertMappedValue(view, frame.inline ? frame.source : frame.normalized, 'frame input')
        collector.counters.mappedInputUnits += view.value.length
        for (const event of frame.events) {
            if (event.rule === 'blockquote') {
                resolveQuote(event, sliceMapped(view, event.offset))
                continue
            }
            resolveEvent(event, frame, view, leading)
        }
    }
    const resolveAll = () => {
        let input = mappedSource(source, base)
        if (!inline)
            input = replaceMapped(input, /\r\n|\r/g, (_match, span) =>
                replacementMapped('\n', span)
            )
        resolve(roots[0], input)
        // Deferred queue entries are token arrays, not values. Resolve their FINAL owner inputs.
        for (const frame of roots.slice(1)) {
            const owner = owners.get(frame.tokens)
            const text = owner && collector.get(owner)?.text
            if (!text) throw new Error('Provenance deferred inline input has no accepted owner')
            resolve(frame, assertMappedValue(text, frame.source, 'deferred inline input'))
        }
    }
    const resolveOrUnknown = () => {
        try {
            resolveAll()
            if (!poisoned) return
        } catch {
            // Fall through: an extension, or a marked release the adapters do not replay
            // yet, shaped the parse in a way they cannot map. The tokens are still marked's
            // own; only their origins are unknown, so the text arrives without per-unit
            // provenance instead of the parse throwing.
        }
        markUnknown(collector, lexer.tokens)
    }
    return { resolve: resolveOrUnknown, release }
}

/** Overwrite every sidecar in `tokens` with unknown provenance, discarding partial mappings. */
const markUnknown = (collector: ProvenanceCollector, tokens: readonly object[]): void => {
    for (const token of tokens) {
        collector.set(token, { exact: false, sourceSpans: [] })
        const node = token as {
            tokens?: object[]
            items?: object[]
            header?: object[]
            rows?: object[][]
        }
        for (const key of ['tokens', 'items', 'header'] as const) {
            if (Array.isArray(node[key])) markUnknown(collector, node[key])
        }
        node.rows?.forEach((row) => markUnknown(collector, row))
    }
}
