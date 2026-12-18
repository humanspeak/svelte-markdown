<!--
Test-only host that sets the shared highlight context before mounting
`HighlightedCodespan`, so the resolution-order tests can exercise the context
channel without a full `SvelteMarkdown` tree.
-->
<script lang="ts">
    import { setContext } from 'svelte'
    import type { CodeHighlighter } from '../extensions/highlight/codeHighlighter.js'
    import { HIGHLIGHT_CONTEXT_KEY } from '../extensions/highlight/highlightContext.js'
    import HighlightedCodespan from '../extensions/highlight/HighlightedCodespan.svelte'

    interface Props {
        contextHighlighter?: CodeHighlighter
        propHighlighter?: CodeHighlighter
        lang?: string
        text?: string
        defaultLang?: string
    }

    const { contextHighlighter, propHighlighter, lang, text, defaultLang }: Props = $props()

    // Context is read once at init by HighlightedCodespan; the initial value is
    // the intended one.
    // svelte-ignore state_referenced_locally
    setContext(HIGHLIGHT_CONTEXT_KEY, contextHighlighter)
</script>

<HighlightedCodespan {lang} {text} {defaultLang} highlighter={propHighlighter} />
