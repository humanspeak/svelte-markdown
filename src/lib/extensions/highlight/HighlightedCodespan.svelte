<!--
@component
Engine-agnostic drop-in replacement for the default `codespan` renderer that
renders language-annotated inline code spans through whichever
`CodeHighlighter` is configured (Shiki, TanStack Highlight, or your own).

Pair with `markedInlineCode()` so `` `const x = 1`{lang="ts"} `` and
`` `const x = 1`{:ts} `` carry a `lang` token property:

```svelte
<script>
  import {
    HighlightedCodespan,
    markedInlineCode,
    setCodeHighlighter
  } from '@humanspeak/svelte-markdown/extensions/highlight'
</script>

<SvelteMarkdown
  {source}
  extensions={[markedInlineCode()]}
  renderers={{ codespan: HighlightedCodespan }}
/>
```

Plain unannotated spans (when both `lang` and `defaultLang` are absent) render
plain `<code>{code}</code>` identically to the built-in `Codespan.svelte` with
no `{@html}` usage and no extra classes.
-->
<script lang="ts">
    import { getContext } from 'svelte'
    import { renderInlineFallback, type CodeHighlighter } from './codeHighlighter.js'
    import { getCodeHighlighter, HIGHLIGHT_CONTEXT_KEY } from './highlightContext.js'

    interface Props {
        /** Raw markdown source of the codespan (fallback when `text` is omitted). */
        raw?: string
        /** Normalized code text parsed by Marked. */
        text?: string
        /** Optional language identifier (e.g. from `markedInlineCode`). Untrusted. */
        lang?: string
        /** Optional fallback language when `lang` is absent (for wrappers that want all inline code highlighted). */
        defaultLang?: string
        /** Optional explicit highlighter; overrides context and singleton. */
        highlighter?: CodeHighlighter
    }

    const { raw = '', text, lang, defaultLang, highlighter }: Props = $props()

    /**
     * Derives a code span's content from its raw markdown source, applying
     * CommonMark normalization and stripping an optional trailing `{...}`
     * language annotation when `text` is omitted.
     */
    const codeFromRaw = (source: string): string => {
        const stripped = source.replace(/\{[^}\r\n]*\}$/, '')
        const delimited = /^(`+)([\s\S]*?)\1$/.exec(stripped)
        const inner = (delimited ? delimited[2] : source).replace(/\r\n?|\n/g, ' ')
        const padded = /[^ ]/.test(inner) && inner.startsWith(' ') && inner.endsWith(' ')
        return padded ? inner.slice(1, -1) : inner
    }

    const code = $derived(text ?? codeFromRaw(raw))

    // Context is stable for the component's lifetime; read once at init.
    const contextHighlighter = getContext<CodeHighlighter | undefined>(HIGHLIGHT_CONTEXT_KEY)

    const resolved = $derived(highlighter ?? contextHighlighter ?? getCodeHighlighter())

    const effectiveLang = $derived(lang || defaultLang || '')

    const html = $derived.by(() => {
        if (!effectiveLang) return undefined
        if (resolved?.highlightInline) return resolved.highlightInline(code, effectiveLang)
        return renderInlineFallback(code, effectiveLang)
    })
</script>

{#if html !== undefined}
    <!-- trunk-ignore(eslint/svelte/no-at-html-tags) -->
    {@html html}
{:else}
    <code>{code}</code>
{/if}
