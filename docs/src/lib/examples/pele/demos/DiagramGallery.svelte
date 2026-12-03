<script lang="ts">
    import SvelteMarkdown from '@humanspeak/svelte-markdown'
    import { HighlightedCode } from '@humanspeak/svelte-markdown/extensions/highlight'
    import type { RendererComponent, Renderers } from '@humanspeak/svelte-markdown'
    import {
        createPeleEngine,
        markedMermaid,
        MERMAID_ENGINE_CONTEXT_KEY,
        MermaidRenderer
    } from '@humanspeak/svelte-markdown/extensions/mermaid-pele'
    import { DemoSplitV2 } from '@humanspeak/docs-kit'
    import er from 'pele/diagrams/er'
    import gantt from 'pele/diagrams/gantt'
    import mindmap from 'pele/diagrams/mindmap'
    import pie from 'pele/diagrams/pie'
    import stateDiagram from 'pele/diagrams/state'
    import { setContext } from 'svelte'

    const defaultMarkdown = `## pele Diagram Types

### State Diagram

\`\`\`mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Streaming: first chunk
    Streaming --> Streaming: next chunk
    Streaming --> Done: stream closed
    Done --> [*]
\`\`\`

### Gantt Chart

\`\`\`mermaid
gantt
    title Release Plan
    dateFormat YYYY-MM-DD
    section Build
    Parser      :a1, 2026-01-05, 10d
    Renderers   :a2, after a1, 7d
    section Ship
    Docs        :b1, after a2, 5d
    Release     :milestone, after b1, 0d
\`\`\`

### Pie Chart

\`\`\`mermaid
pie title Tokens by Type
    "Paragraphs" : 48
    "Code" : 27
    "Lists" : 15
    "Diagrams" : 10
\`\`\`

### Mindmap

\`\`\`mermaid
mindmap
  root((Markdown))
    Blocks
      Headings
      Lists
      Tables
    Inline
      Links
      Emphasis
    Extensions
      Math
      Diagrams
\`\`\`

### Entity Relationship Diagram

\`\`\`mermaid
erDiagram
    USER ||--o{ CHAT : starts
    CHAT ||--|{ MESSAGE : contains
    MESSAGE }o--|| MODEL : "written by"
\`\`\``

    // Each diagram type is its own import, so only these five ship in the
    // bundle. A fence of any other type renders a "Diagram error" box.
    setContext(
        MERMAID_ENGINE_CONTEXT_KEY,
        createPeleEngine({ diagrams: [stateDiagram, gantt, pie, mindmap, er] })
    )

    interface MermaidRenderers extends Renderers {
        mermaid: RendererComponent
    }
    const renderers: Partial<MermaidRenderers> = {
        mermaid: MermaidRenderer,
        code: HighlightedCode
    }

    // pele renders synchronously, so the preview follows every keystroke
    // without a debounce.
    let source = $state(defaultMarkdown)
</script>

<DemoSplitV2 leftLabel="EDITOR" leftTone="markdown" rightLabel="PREVIEW" rightTone="pele">
    {#snippet left()}
        <textarea
            bind:value={source}
            class="md-editor"
            spellcheck="false"
            placeholder="Type markdown with ```mermaid code blocks..."></textarea>
    {/snippet}
    {#snippet right()}
        <div class="md-preview prose prose-sm dark:prose-invert max-w-none">
            <SvelteMarkdown {source} extensions={[markedMermaid()]} {renderers} />
        </div>
    {/snippet}
</DemoSplitV2>

<style>
    .md-editor {
        width: 100%;
        height: 100%;
        min-height: 360px;
        resize: none;
        border: 0;
        outline: none;
        background: transparent;
        color: var(--brut-ink, var(--foreground, inherit));
        font-family: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;
        font-size: 12.5px;
        line-height: 1.7;
        padding: 0;
    }
    .md-preview {
        font-family: 'Inter Variable', 'Inter', system-ui, sans-serif;
        color: var(--brut-ink-2, var(--muted-foreground, inherit));
    }
    .md-preview :global(h1),
    .md-preview :global(h2),
    .md-preview :global(h3),
    .md-preview :global(h4) {
        color: var(--brut-ink, var(--foreground, inherit));
        letter-spacing: -0.02em;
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
