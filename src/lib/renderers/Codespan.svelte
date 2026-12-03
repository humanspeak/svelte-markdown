<!--
@component
Renders an inline code span (`` `code` ``) as a `<code>` element.

Renders the token's parsed `text`, which Marked has already normalized per
CommonMark: delimiters removed, line endings turned into spaces, and one
padding space stripped from each side. Backticks inside the span are kept.
`raw` is only used when `text` is not supplied.
-->
<script lang="ts">
    interface Props {
        raw?: string
        text?: string
    }

    const { raw = '', text }: Props = $props()

    /**
     * Derives a code span's content from its raw markdown source, applying the
     * same CommonMark rules Marked applies when it builds the token's `text`.
     *
     * @param source - Raw code span source including its backtick delimiters.
     * @returns The code content with delimiters removed and whitespace normalized.
     */
    const codeFromRaw = (source: string): string => {
        const delimited = /^(`+)([\s\S]*?)\1$/.exec(source)
        const code = (delimited ? delimited[2] : source).replace(/\n/g, ' ')
        const padded = /[^ ]/.test(code) && code.startsWith(' ') && code.endsWith(' ')
        return padded ? code.slice(1, -1) : code
    }

    const code = $derived(text ?? codeFromRaw(raw))
</script>

<code>{code}</code>
