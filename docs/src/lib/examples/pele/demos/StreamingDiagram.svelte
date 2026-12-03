<script lang="ts">
    import SvelteMarkdown from '@humanspeak/svelte-markdown'
    import type { RendererComponent, Renderers } from '@humanspeak/svelte-markdown'
    import {
        createPeleEngine,
        markedMermaid,
        MERMAID_ENGINE_CONTEXT_KEY,
        MermaidRenderer
    } from '@humanspeak/svelte-markdown/extensions/mermaid-pele'
    import { DemoSplitV2 } from '@humanspeak/docs-kit'
    import flowchart from 'pele/diagrams/flowchart'
    import { onDestroy, onMount, setContext } from 'svelte'

    const STREAM_SOURCE = `Here is the request path:

\`\`\`mermaid
flowchart LR
    A[Request] --> B{Cached?}
    B -->|yes| C[Return]
    B -->|no| D[Fetch]
    D --> E[Parse]
    E --> F[Store]
    F --> C
\`\`\`

The diagram grew one line at a time.`

    const CHUNK_SIZE = 3
    const CHUNK_DELAY_MS = 35

    // pele renders synchronously, so every completed line redraws the
    // diagram in the same frame as the chunk that finished it.
    setContext(MERMAID_ENGINE_CONTEXT_KEY, createPeleEngine({ diagrams: [flowchart] }))

    // renderOpenFences emits a `mermaid` token while the fence is still
    // open. Only complete lines reach the engine, and MermaidRenderer keeps
    // the last good diagram on screen in between.
    const extensions = [markedMermaid({ renderOpenFences: true })]

    interface MermaidRenderers extends Renderers {
        mermaid: RendererComponent
    }
    const renderers: Partial<MermaidRenderers> = { mermaid: MermaidRenderer }

    let source = $state('')
    let streaming = $state(false)
    let timer: ReturnType<typeof setTimeout> | undefined

    const start = () => {
        if (timer) clearTimeout(timer)
        // Reduced motion: show the finished diagram without the animation.
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            source = STREAM_SOURCE
            streaming = false
            return
        }
        source = ''
        streaming = true
        const writeNextChunk = () => {
            source = STREAM_SOURCE.slice(0, source.length + CHUNK_SIZE)
            if (source.length >= STREAM_SOURCE.length) {
                streaming = false
                return
            }
            timer = setTimeout(writeNextChunk, CHUNK_DELAY_MS)
        }
        writeNextChunk()
    }

    onMount(start)
    onDestroy(() => {
        if (timer) clearTimeout(timer)
    })
</script>

<DemoSplitV2 leftLabel="STREAM" leftTone="markdown" rightLabel="PREVIEW" rightTone="live">
    {#snippet left()}
        <div class="stream">
            <button type="button" class="stream-replay" onclick={start}>
                {streaming ? 'restart' : 'replay'} stream
            </button>
            <pre class="stream-source">{source}</pre>
        </div>
    {/snippet}
    {#snippet right()}
        <div class="md-preview prose prose-sm dark:prose-invert max-w-none">
            <SvelteMarkdown {source} streaming {extensions} {renderers} />
        </div>
    {/snippet}
</DemoSplitV2>

<style>
    .stream {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;
        min-height: 360px;
    }
    .stream-replay {
        border: 1px solid var(--brut-rule);
        background: var(--brut-bg-2);
        color: var(--brut-accent);
        font-family: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;
        font-size: 11px;
        letter-spacing: 0.08em;
        padding: 4px 10px;
        cursor: pointer;
    }
    .stream-replay:hover {
        border-color: var(--brut-accent);
    }
    .stream-source {
        margin: 0;
        white-space: pre-wrap;
        color: var(--brut-ink, var(--foreground, inherit));
        font-family: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;
        font-size: 12.5px;
        line-height: 1.7;
    }
    .md-preview {
        font-family: 'Inter Variable', 'Inter', system-ui, sans-serif;
        color: var(--brut-ink-2, var(--muted-foreground, inherit));
    }
    /* pele is themed with CSS variables, so dark mode follows the page tokens. */
    .md-preview :global(.pele) {
        --pele-bg: var(--brut-bg);
        --pele-fg: var(--brut-ink);
        --pele-muted: var(--brut-ink-2);
        --pele-line: var(--brut-ink-2);
        --pele-border: var(--brut-rule);
        --pele-surface: var(--brut-bg-2);
        --pele-accent: var(--brut-accent);
    }
</style>
