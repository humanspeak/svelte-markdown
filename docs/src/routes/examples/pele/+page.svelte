<script lang="ts">
    import {
        CodeReferenceV2,
        ExampleV2,
        formatSheetLabel,
        type ExampleSection
    } from '@humanspeak/docs-kit'
    import { demoCodeSample } from '#lib/demo-loaders.js'
    import { getSeoContext } from '#lib/components/contexts/Seo/Seo.context.js'
    import DiagramGallery from '#lib/examples/pele/demos/DiagramGallery.svelte'
    import StreamingDiagram from '#lib/examples/pele/demos/StreamingDiagram.svelte'
    import ThemedDiagram from '#lib/examples/pele/demos/ThemedDiagram.svelte'
    import BookOpen from '@lucide/svelte/icons/book-open'
    import Feather from '@lucide/svelte/icons/feather'
    import Moon from '@lucide/svelte/icons/moon'
    import Palette from '@lucide/svelte/icons/palette'
    import Radio from '@lucide/svelte/icons/radio'
    import ShieldCheck from '@lucide/svelte/icons/shield-check'
    import Workflow from '@lucide/svelte/icons/workflow'
    import Zap from '@lucide/svelte/icons/zap'

    const seo = getSeoContext()
    if (seo) {
        seo.title = 'pele Examples: Live Streaming Mermaid Diagrams in Svelte | Svelte Markdown'
        seo.h1 = { title: 'pele Diagram Examples' }
        seo.description =
            'Live pele examples for @humanspeak/svelte-markdown: Mermaid diagrams drawn while they stream, state, gantt, pie, mindmap, and ER diagrams, and CSS-variable theming.'
        seo.ogTitle = 'pele Diagram Examples'
        seo.ogTagline =
            'A lightweight synchronous Mermaid engine: streaming, diagram types, theming.'
        seo.ogFeatures = [
            'Live Streaming',
            'Synchronous',
            'CSS Variable Themes',
            'Per-Type Bundles'
        ]
        seo.ogSlug = 'examples-pele'
    }

    const SOURCE_URL =
        'https://github.com/humanspeak/svelte-markdown/blob/main/docs/src/lib/examples/'
    const sections: ExampleSection[] = [
        {
            figId: 'FIG-001',
            tag: 'STREAMING',
            title: { prefix: 'live ', accent: 'streaming', end: '.' },
            description:
                'A Mermaid diagram drawn while its fence is still open. With `renderOpenFences`, each completed line reaches pele and the diagram redraws in the same frame — no waiting for the closing fence.',
            snippet: streamingSection,
            codeSnippet: streamingCode,
            notes: streamingNotes,
            barCells: [{ k: 'engine', v: 'pele' }],
            sourceUrl: `${SOURCE_URL}pele/demos/StreamingDiagram.svelte`
        },
        {
            figId: 'FIG-002',
            tag: 'DIAGRAMS',
            title: { prefix: 'diagram ', accent: 'types', end: '.' },
            description:
                'State, gantt, pie, mindmap, and entity relationship diagrams in one editable document. Each type is a separate import, so only the ones you register are bundled.',
            snippet: gallerySection,
            codeSnippet: galleryCode,
            notes: galleryNotes,
            barCells: [{ k: 'registered', v: '5 types' }],
            sourceUrl: `${SOURCE_URL}pele/demos/DiagramGallery.svelte`
        },
        {
            figId: 'FIG-003',
            tag: 'THEMING',
            title: { prefix: 'css variable ', accent: 'themes', end: '.' },
            description:
                'pele diagrams take their colors from `--pele-*` CSS variables. Switch palettes and the same SVG restyles in place, without a re-render.',
            snippet: themedSection,
            codeSnippet: themedCode,
            notes: themedNotes,
            barCells: [{ k: 'theme', v: 'css variables' }],
            sourceUrl: `${SOURCE_URL}pele/demos/ThemedDiagram.svelte`
        }
    ]
</script>

{#snippet streamingSection()}
    <StreamingDiagram />
{/snippet}
{#snippet streamingNotes()}
    <ul>
        <li>
            <Radio />
            <span>
                <code>{'markedMermaid({ renderOpenFences: true })'}</code> emits a diagram token while
                the fence is open, built from complete lines only.
            </span>
        </li>
        <li>
            <Zap />
            <span>
                pele renders synchronously, so there is no async load between a finished line and
                the redraw.
            </span>
        </li>
        <li>
            <ShieldCheck />
            <span>
                <code>MermaidRenderer</code> keeps the last good diagram on screen while a line is half-written,
                and only shows an error after the fence closes.
            </span>
        </li>
    </ul>
{/snippet}
{#snippet streamingCode()}
    <CodeReferenceV2
        samples={[
            demoCodeSample(
                'pele/demos/StreamingDiagram.svelte',
                'streaming-diagram',
                'StreamingDiagram.svelte'
            )
        ]}
        columns={1}
    />
{/snippet}

{#snippet gallerySection()}
    <DiagramGallery />
{/snippet}
{#snippet galleryNotes()}
    <ul>
        <li>
            <Feather />
            <span>
                <code>createPeleEngine({'{ diagrams }'})</code> registers only the types you import
                from
                <code>pele/diagrams/*</code>.
            </span>
        </li>
        <li>
            <Workflow />
            <span>
                Looking for timeline, sequence, class, and flowchart? They run on both engines in
                the <a class="underline" href="/examples/mermaid">Mermaid examples</a>.
            </span>
        </li>
        <li>
            <BookOpen />
            <span>
                Setup, options, and engine scoping are covered in the
                <a class="underline" href="/docs/advanced/pele">pele guide</a>.
            </span>
        </li>
    </ul>
{/snippet}
{#snippet galleryCode()}
    <CodeReferenceV2
        samples={[
            demoCodeSample(
                'pele/demos/DiagramGallery.svelte',
                'diagram-gallery',
                'DiagramGallery.svelte'
            )
        ]}
        columns={1}
    />
{/snippet}

{#snippet themedSection()}
    <ThemedDiagram />
{/snippet}
{#snippet themedNotes()}
    <ul>
        <li>
            <Palette />
            <span>
                Set <code>--pele-*</code> variables on <code>.pele</code> or any parent element — no theme
                objects, no engine options.
            </span>
        </li>
        <li>
            <Moon />
            <span>
                Dark mode is a stylesheet concern: redefine the variables under your dark selector
                and every diagram follows.
            </span>
        </li>
    </ul>
{/snippet}
{#snippet themedCode()}
    <CodeReferenceV2
        samples={[
            demoCodeSample(
                'pele/demos/ThemedDiagram.svelte',
                'themed-diagram',
                'ThemedDiagram.svelte'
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
