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
    import sequence from 'pele/diagrams/sequence'
    import { setContext } from 'svelte'

    const source = `\`\`\`mermaid
flowchart LR
    A[Markdown] --> B{Fence?}
    B -->|mermaid| C[pele]
    B -->|other| D[Code block]
    C --> E[SVG]
\`\`\`

\`\`\`mermaid
sequenceDiagram
    participant U as User
    participant M as Model
    U->>M: Draw the flow
    M->>U: Streams a diagram
\`\`\``

    interface Palette {
        name: string
        vars: Record<string, string>
    }

    // A theme is a set of --pele-* CSS variables on the diagram or any
    // parent element. Changing them restyles the SVG without re-rendering.
    const palettes: Palette[] = [
        {
            name: 'paper',
            vars: {
                '--pele-bg': '#fffcf0',
                '--pele-fg': '#100f0f',
                '--pele-muted': '#6f6e69',
                '--pele-line': '#100f0f',
                '--pele-surface': '#f2f0e5',
                '--pele-border': '#cecdc3',
                '--pele-accent': '#205ea6'
            }
        },
        {
            name: 'midnight',
            vars: {
                '--pele-bg': '#0f172a',
                '--pele-fg': '#e2e8f0',
                '--pele-muted': '#94a3b8',
                '--pele-line': '#94a3b8',
                '--pele-surface': '#1e293b',
                '--pele-border': '#475569',
                '--pele-accent': '#60a5fa'
            }
        },
        {
            name: 'forest',
            vars: {
                '--pele-bg': '#f3f7f1',
                '--pele-fg': '#14291a',
                '--pele-muted': '#587a61',
                '--pele-line': '#2f5d3a',
                '--pele-surface': '#dcebd8',
                '--pele-border': '#8fb596',
                '--pele-accent': '#2f7d4f'
            }
        }
    ]

    setContext(MERMAID_ENGINE_CONTEXT_KEY, createPeleEngine({ diagrams: [flowchart, sequence] }))

    interface MermaidRenderers extends Renderers {
        mermaid: RendererComponent
    }
    const renderers: Partial<MermaidRenderers> = { mermaid: MermaidRenderer }

    let selected = $state(palettes[0])
    const style = $derived(
        Object.entries(selected.vars)
            .map(([name, value]) => `${name}: ${value}`)
            .join('; ')
    )
    const css = $derived(
        `.pele {\n${Object.entries(selected.vars)
            .map(([name, value]) => `    ${name}: ${value};`)
            .join('\n')}\n}`
    )
</script>

<DemoSplitV2 leftLabel="THEME" leftTone="css" rightLabel="PREVIEW" rightTone={selected.name}>
    {#snippet left()}
        <div class="theme">
            <div class="theme-options" role="group" aria-label="Diagram theme">
                {#each palettes as palette (palette.name)}
                    <button
                        type="button"
                        class="theme-option"
                        aria-pressed={palette === selected}
                        onclick={() => (selected = palette)}
                    >
                        <span
                            class="theme-swatch"
                            style="background: {palette.vars['--pele-accent']}"
                        ></span>
                        {palette.name}
                    </button>
                {/each}
            </div>
            <pre class="theme-css">{css}</pre>
        </div>
    {/snippet}
    {#snippet right()}
        <div class="theme-preview" {style}>
            <SvelteMarkdown {source} extensions={[markedMermaid()]} {renderers} />
        </div>
    {/snippet}
</DemoSplitV2>

<style>
    .theme {
        display: flex;
        flex-direction: column;
        gap: 16px;
        min-height: 360px;
    }
    .theme-options {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
    }
    .theme-option {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        border: 1px solid var(--brut-rule);
        background: var(--brut-bg-2);
        color: var(--brut-ink-2);
        font-family: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;
        font-size: 11px;
        letter-spacing: 0.08em;
        padding: 4px 10px;
        cursor: pointer;
    }
    .theme-option[aria-pressed='true'] {
        border-color: var(--brut-accent);
        color: var(--brut-ink);
    }
    .theme-swatch {
        width: 10px;
        height: 10px;
        border-radius: 50%;
    }
    .theme-css {
        margin: 0;
        color: var(--brut-ink, var(--foreground, inherit));
        font-family: 'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, monospace;
        font-size: 12.5px;
        line-height: 1.7;
    }
    .theme-preview {
        display: flex;
        flex-direction: column;
        gap: 16px;
        padding: 16px;
        background: var(--pele-bg);
    }
</style>
