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
    import classDiagram from 'pele/diagrams/class'
    import flowchart from 'pele/diagrams/flowchart'
    import sequence from 'pele/diagrams/sequence'
    import timeline from 'pele/diagrams/timeline'
    import { setContext } from 'svelte'

    const defaultMarkdown = `## Mermaid Diagrams with pele

### Timeline

\`\`\`mermaid
timeline
    title Product Launch
    section Plan
        January : Research : Roadmap
        February : Design review
    section Build
        March : Alpha
        April : Beta : Docs
    section Ship
        May : Launch
\`\`\`

### Sequence Diagram

\`\`\`mermaid
sequenceDiagram
    participant A as Alice
    participant B as Bob
    A->>B: Hello Bob!
    B->>A: Hi Alice!
    A->>B: How are you?
    B->>A: Great, thanks!
\`\`\`

### Class Diagram

\`\`\`mermaid
classDiagram
    class Animal {
        +String name
        +int age
        +makeSound()
    }
    class Dog {
        +fetch()
    }
    class Cat {
        +purr()
    }
    Animal <|-- Dog
    Animal <|-- Cat
\`\`\`

### Flowchart

\`\`\`mermaid
graph TD
    A[Start] --> B{Decision}
    B -->|Yes| C[Action 1]
    B -->|No| D[Action 2]
    C --> E[End]
    D --> E
\`\`\``

    // pele only bundles and renders the diagram types registered here.
    // Context scopes the engine to this demo; call setMermaidEngine(engine)
    // instead to use pele for every MermaidRenderer in your app.
    setContext(
        MERMAID_ENGINE_CONTEXT_KEY,
        createPeleEngine({ diagrams: [timeline, sequence, classDiagram, flowchart] })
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
