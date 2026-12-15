<script lang="ts">
    import {
        CodeReferenceV2,
        ExampleV2,
        formatSheetLabel,
        type ExampleSection
    } from '@humanspeak/docs-kit'
    import { demoCodeSample } from '#lib/demo-loaders.js'
    import { getSeoContext } from '#lib/components/contexts/Seo/Seo.context.js'
    import ComponentRendered from '#lib/examples/mermaid/demos/ComponentRendered.svelte'
    import PeleRendered from '#lib/examples/mermaid/demos/PeleRendered.svelte'
    import SnippetRendered from '#lib/examples/mermaid/demos/SnippetRendered.svelte'
    import BookOpen from '@lucide/svelte/icons/book-open'
    import Code from '@lucide/svelte/icons/code'
    import Feather from '@lucide/svelte/icons/feather'
    import Frame from '@lucide/svelte/icons/frame'
    import GitBranch from '@lucide/svelte/icons/git-branch'
    import Layers from '@lucide/svelte/icons/layers'
    import Moon from '@lucide/svelte/icons/moon'
    import Puzzle from '@lucide/svelte/icons/puzzle'
    import Zap from '@lucide/svelte/icons/zap'

    const seo = getSeoContext()
    if (seo) {
        seo.title = 'Mermaid Timeline, Sequence & Class Diagram Examples | Svelte Markdown'
        seo.h1 = { title: 'Mermaid Diagram Examples' }
        seo.description =
            'Live, editable Mermaid examples in markdown: timeline, sequence diagram, class diagram, and flowchart. Rendered in Svelte 5 with mermaid.js or the lightweight pele engine.'
        seo.ogTitle = 'Mermaid Diagram Examples'
        seo.ogTagline = 'Timeline, sequence, class, and flowchart diagrams from editable markdown.'
        seo.ogFeatures = ['Timeline', 'Sequence Diagrams', 'Class Diagrams', 'mermaid.js + pele']
        seo.ogSlug = 'examples-mermaid'
    }

    const SOURCE_URL =
        'https://github.com/humanspeak/svelte-markdown/blob/main/docs/src/lib/examples/'
    const sections: ExampleSection[] = [
        {
            figId: 'FIG-001',
            tag: 'COMPONENT',
            title: { prefix: 'component ', accent: 'renderer', end: '.' },
            description:
                'Pass the built-in `MermaidRenderer` through the `renderers` prop. Handles async rendering, loading + error states, and dark-mode reactivity with no custom logic on your end.',
            snippet: componentSection,
            codeSnippet: componentCode,
            notes: componentNotes,
            barCells: [{ k: 'override', v: 'component' }],
            sourceUrl: `${SOURCE_URL}mermaid/demos/ComponentRendered.svelte`
        },
        {
            figId: 'FIG-002',
            tag: 'SNIPPET',
            title: { prefix: 'snippet ', accent: 'wrapped', end: '.' },
            description:
                'Wrap each diagram in extra chrome via `{#snippet mermaid}` — figure + caption, custom container, anything you want. Delegates the async rendering itself to MermaidRenderer.',
            snippet: snippetSectionRender,
            codeSnippet: snippetCode,
            notes: snippetNotes,
            barCells: [{ k: 'override', v: 'snippet wrap' }],
            sourceUrl: `${SOURCE_URL}mermaid/demos/SnippetRendered.svelte`
        },
        {
            figId: 'FIG-003',
            tag: 'ENGINE',
            title: { prefix: 'pele ', accent: 'engine', end: '.' },
            description:
                'The same timeline, sequence, class, and flowchart diagrams drawn by pele, a lightweight synchronous engine for Mermaid syntax. No async load, so the preview follows every keystroke.',
            snippet: peleSection,
            codeSnippet: peleCode,
            notes: peleNotes,
            barCells: [{ k: 'engine', v: 'pele' }],
            sourceUrl: `${SOURCE_URL}mermaid/demos/PeleRendered.svelte`
        }
    ]
</script>

{#snippet componentSection()}
    <ComponentRendered />
{/snippet}
{#snippet componentNotes()}
    <ul>
        <li>
            <Puzzle />
            <span>
                <code>markedMermaid()</code> registers a synchronous block tokenizer that turns
                <code>```mermaid</code> fences into renderable tokens, so streaming stays enabled.
            </span>
        </li>
        <li>
            <GitBranch />
            <span>
                Built-in <code>MermaidRenderer</code> handles timelines, flowcharts, sequence diagrams,
                class diagrams, state diagrams, gantt charts.
            </span>
        </li>
        <li>
            <Moon />
            <span>
                Loading + error states + dark-mode theme switching are all handled — zero custom
                logic on your end.
            </span>
        </li>
        <li>
            <BookOpen />
            <span>
                Read the <a class="underline" href="/docs/advanced/mermaid">
                    Mermaid diagrams guide
                </a> for engines, theming, and streaming open fences.
            </span>
        </li>
    </ul>
{/snippet}
{#snippet componentCode()}
    <CodeReferenceV2
        samples={[
            demoCodeSample(
                'mermaid/demos/ComponentRendered.svelte',
                'component-rendered',
                'ComponentRendered.svelte'
            )
        ]}
        columns={1}
    />
{/snippet}

{#snippet snippetSectionRender()}
    <SnippetRendered />
{/snippet}
{#snippet snippetNotes()}
    <ul>
        <li>
            <Code />
            <span>
                <code>&#123;#snippet mermaid(&#123; text &#125;)&#125;</code> lets the page own the chrome
                around each diagram — figure + caption, custom container, anything.
            </span>
        </li>
        <li>
            <Frame />
            <span>
                The async rendering itself still delegates to <code>MermaidRenderer</code> — you only
                own the wrapper.
            </span>
        </li>
        <li>
            <Layers />
            <span>
                Pairs nicely with <code>markedMermaid()</code> — extension parses the fences, snippet
                shapes the output.
            </span>
        </li>
    </ul>
{/snippet}
{#snippet snippetCode()}
    <CodeReferenceV2
        samples={[
            demoCodeSample(
                'mermaid/demos/SnippetRendered.svelte',
                'snippet-rendered',
                'SnippetRendered.svelte'
            )
        ]}
        columns={1}
    />
{/snippet}

{#snippet peleSection()}
    <PeleRendered />
{/snippet}
{#snippet peleNotes()}
    <ul>
        <li>
            <Zap />
            <span>
                <code>createPeleEngine()</code> renders synchronously, so each diagram appears in the
                same frame instead of after an async load.
            </span>
        </li>
        <li>
            <Feather />
            <span>
                Only the diagram types you register are bundled — here
                <code>timeline</code>, <code>sequence</code>, <code>class</code>, and
                <code>flowchart</code>.
            </span>
        </li>
        <li>
            <BookOpen />
            <span>
                See live streaming diagrams and theming in the
                <a class="underline" href="/examples/pele">pele examples</a>, or read the
                <a class="underline" href="/docs/advanced/pele">pele guide</a> for setup.
            </span>
        </li>
    </ul>
{/snippet}
{#snippet peleCode()}
    <CodeReferenceV2
        samples={[
            demoCodeSample(
                'mermaid/demos/PeleRendered.svelte',
                'pele-rendered',
                'PeleRendered.svelte'
            )
        ]}
        columns={1}
    />
{/snippet}

{#each sections as section, i (section.figId)}
    <ExampleV2
        figId={section.figId}
        tag={section.tag}
        title={section.title}
        description={section.description}
        mode={section.mode ?? 'live'}
        sheetLabel={formatSheetLabel(i, sections.length)}
        barCells={section.barCells}
        sourceUrl={section.sourceUrl}
        codeSnippet={section.codeSnippet}
        codeLabel="show code"
        notes={section.notes}
    >
        {@render section.snippet()}
    </ExampleV2>
{/each}
