/**
 * Stateless, linear-time Marked inline extension that parses language
 * annotations on inline code spans:
 *
 * - MDC syntax: `` `const x = 1`{lang="ts"} ``, `` `const x = 1`{lang='ts'} ``,
 *   `` `const x = 1`{lang=ts} ``
 * - Colon shorthand: `` `const x = 1`{:ts} ``
 *
 * Plain backtick spans without a matching `{lang=...}` or `{:...}` suffix fall
 * straight through to Marked's built-in `codespan` rule unchanged.
 *
 * Marked with {@link tailWindowSafeExtension} so streaming `IncrementalParser`
 * retains its tail-window optimization.
 *
 * @module
 */

import type { MarkedExtension } from 'marked'
import { tailWindowSafeExtension } from '../../utils/tail-window.js'

/** Maximum character span scanned for a closing backtick run (keeps unclosed inputs O(N)). */
const MAX_INLINE_CODE_LENGTH = 4096

/** Maximum length of a language identifier inside `{lang=...}` / `{:...}`. */
const MAX_LANG_LENGTH = 128

/**
 * Anchored, non-backtracking suffix pattern accepting only `lang` annotations:
 * `{lang="..."}`, `{lang='...'}`, `{lang=...}`, or `{:...}`.
 * Deliberately rejects arbitrary HTML attributes so untrusted markdown cannot
 * smuggle attributes onto rendered elements.
 */
const INLINE_LANG_SUFFIX = new RegExp(
    `^\\{(?:lang=(?:"([^"}\\r\\n]{1,${MAX_LANG_LENGTH}})"|'([^'}\\r\\n]{1,${MAX_LANG_LENGTH}})'|([^\\s"'}\\r\\n]{1,${MAX_LANG_LENGTH}}))|:([^\\s"'}\\r\\n]{1,${MAX_LANG_LENGTH}}))\\}`
)

const BACKTICK_CHAR_CODE = 96
const OPEN_BRACE_CHAR_CODE = 123

/**
 * Normalizes the raw inner content of a backtick code span according to
 * CommonMark rules (matching Marked's native `codespan` rule and
 * `Codespan.svelte`).
 */
const normalizeCodespanText = (rawContent: string): string => {
    const code = rawContent.replace(/\r\n?|\n/g, ' ')
    const padded = /[^ ]/.test(code) && code.startsWith(' ') && code.endsWith(' ')
    return padded ? code.slice(1, -1) : code
}

/**
 * Finds the index of the first closing backtick run matching `ticksLen` within
 * `MAX_INLINE_CODE_LENGTH` characters of the opening run, or `-1` if none exists.
 */
const findClosingBackticks = (src: string, ticksLen: number): number => {
    const windowEnd = Math.min(src.length, ticksLen + MAX_INLINE_CODE_LENGTH + ticksLen)
    let pos = ticksLen

    while (pos < windowEnd) {
        const next = src.indexOf('`', pos)
        if (next === -1 || next >= windowEnd) return -1

        let end = next
        while (end < src.length && src.charCodeAt(end) === BACKTICK_CHAR_CODE) {
            end++
        }

        if (end - next === ticksLen) return next
        pos = end
    }

    return -1
}

/**
 * Creates a stateless, tail-window-safe Marked extension that attaches a `lang`
 * property to `codespan` tokens followed immediately by `{lang="..."}`,
 * `{lang='...'}`, `{lang=...}`, or `{:...}`.
 *
 * Pair with `HighlightedCodespan` as the `codespan` renderer.
 */
export const markedInlineCode = (): MarkedExtension =>
    tailWindowSafeExtension({
        extensions: [
            {
                name: 'codespan',
                level: 'inline',
                start(src: string) {
                    // Single-char opener only: scanning for `` `{ `` on a long
                    // run of plain backticks is O(N^2), and Marked's built-in
                    // inline text rule already stops at every backtick.
                    const index = src.indexOf('`')
                    return index === -1 ? undefined : index
                },
                tokenizer(src: string) {
                    if (!src.startsWith('`')) return undefined

                    let ticksLen = 0
                    while (
                        ticksLen < src.length &&
                        src.charCodeAt(ticksLen) === BACKTICK_CHAR_CODE
                    ) {
                        ticksLen++
                    }

                    const closeIdx = findClosingBackticks(src, ticksLen)
                    if (closeIdx === -1) return undefined

                    const afterClose = closeIdx + ticksLen
                    if (src.charCodeAt(afterClose) !== OPEN_BRACE_CHAR_CODE) return undefined

                    const suffixMatch = INLINE_LANG_SUFFIX.exec(
                        src.slice(afterClose, afterClose + MAX_LANG_LENGTH + 10)
                    )
                    if (!suffixMatch) return undefined

                    const lang = (
                        suffixMatch[1] ??
                        suffixMatch[2] ??
                        suffixMatch[3] ??
                        suffixMatch[4] ??
                        ''
                    ).trim()
                    if (!lang) return undefined

                    const raw = src.slice(0, afterClose + suffixMatch[0].length)
                    const text = normalizeCodespanText(src.slice(ticksLen, closeIdx))

                    return {
                        type: 'codespan',
                        raw,
                        text,
                        lang
                    }
                }
            }
        ]
    })
