import { tailWindowSafeExtension } from '#lib/utils/tail-window.js'
import type { MarkedExtension } from 'marked'

/**
 * Valid GitHub-style alert types.
 *
 * @see https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#alerts
 */
export type AlertType = 'note' | 'tip' | 'important' | 'warning' | 'caution'

const ALERT_TYPES: ReadonlySet<string> = new Set(['note', 'tip', 'important', 'warning', 'caution'])

/**
 * Creates a marked extension that tokenizes GitHub-style alert blockquotes
 * into custom `alert` tokens.
 *
 * The extension produces block-level tokens with
 * `{ type: 'alert', raw, text, alertType }` where `alertType` is one of
 * `note`, `tip`, `important`, `warning`, or `caution`, and `text` is the
 * alert body with leading `> ` stripped.
 *
 * Pair it with `AlertRenderer` (or your own component) to render the alerts.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   import SvelteMarkdown from '@humanspeak/svelte-markdown'
 *   import { markedAlert, AlertRenderer } from '@humanspeak/svelte-markdown/extensions'
 *
 *   const renderers = { alert: AlertRenderer }
 * </script>
 *
 * <SvelteMarkdown
 *   source={markdown}
 *   extensions={[markedAlert()]}
 *   {renderers}
 * />
 * ```
 *
 * @returns A `MarkedExtension` with a single block-level `alert` tokenizer
 */
export function markedAlert(): MarkedExtension {
    const ext: MarkedExtension = {
        extensions: [
            {
                name: 'alert',
                level: 'block',
                start(src: string) {
                    // Report only a marker the tokenizer could accept: `[!TYPE]`
                    // closed and followed by a line break. Marked ends the
                    // current paragraph at every index returned here, so a bare
                    // `> [!` in prose would otherwise split the paragraph and,
                    // repeated, re-lex the rest of the source each time.
                    return src.match(/>\s*\[!\w+\]\n/)?.index
                },
                tokenizer(src: string) {
                    const match = src.match(
                        /^(?:>\s*\[!(\w+)\]\n)((?:[^\n]*(?:\n(?:>\s?)[^\n]*)*)?)(?:\n|$)/
                    )
                    if (match) {
                        const alertType = match[1].toLowerCase()
                        if (!ALERT_TYPES.has(alertType)) return
                        const text = match[2]
                            .split('\n')
                            .map((line: string) => line.replace(/^>\s?/, ''))
                            .join('\n')
                            .trim()
                        return {
                            type: 'alert',
                            raw: match[0],
                            text,
                            alertType: alertType as AlertType
                        }
                    }
                }
            }
        ]
    }
    // The alert tokenizer is block-anchored (`> [!NOTE]`) and inspects only
    // `src` from the current position, so it is safe inside the streaming
    // tail-window.
    return tailWindowSafeExtension(ext)
}
