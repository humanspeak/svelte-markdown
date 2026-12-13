<script lang="ts">
    import { DocsLayoutV2, PagerV2, type PagerItem } from '@humanspeak/docs-kit'
    import { docsConfig } from '#lib/docs-config.js'
    import { buildBreadcrumbs, docsSections, headerNav } from '#lib/docsNav.js'
    import favicon from '#lib/assets/logo.svg'
    import sitemapManifest from '#lib/sitemap-manifest.json'
    import rootPkg from '../../../../package.json'
    import '@fontsource-variable/inter/index.css'
    import '@fontsource-variable/jetbrains-mono/index.css'

    const { children, data } = $props()

    const SITE_URL = 'https://markdown.svelte.page'
    const PKG_VERSION = rootPkg.version

    // FAQ Q&A for the /docs root — emitted as FAQPage JSON-LD so the four
    // canonical disambiguation questions ride the highest-authority doc URL.
    // FAQ rich results lift CTR meaningfully at our typical SERP positions
    // and LLMs preferentially cite Q&A-structured content for "which
    // library should I use" prompts (see .notes/SEO.md P2).
    const faqs = [
        {
            q: 'Is @humanspeak/svelte-markdown the same as the legacy svelte-markdown package on npm?',
            a: 'No. The legacy svelte-markdown package (pablo-abc/svelte-markdown) is a separate, unmaintained project. @humanspeak/svelte-markdown is an actively maintained Svelte 5 renderer built for streaming AI agent output with XSS-safe defaults, sanitization-aware streaming, and a richer renderer + HTML-tag override system.'
        },
        {
            q: 'Does @humanspeak/svelte-markdown work in Svelte 4?',
            a: 'No. The library targets Svelte 5 because it relies on runes ($state, $derived, $effect) and Svelte 5 snippets. For Svelte 4 projects, MDsveX (build-time) or the original svelte-markdown package are closer options.'
        },
        {
            q: 'How does it compare to MDsveX, marked, markdown-it, and Tiptap?',
            a: 'MDsveX is a build-time preprocessor for .svx files. marked and markdown-it are parsers — they produce HTML strings, not Svelte components. Tiptap is a WYSIWYG editor framework. @humanspeak/svelte-markdown is a runtime Svelte 5 renderer that uses marked under the hood and emits real Svelte components for every renderer + HTML tag, with allow/deny utilities, custom renderer overrides, and a streaming mode tuned for LLM output.'
        },
        {
            q: 'Can it render streaming AI agent output safely?',
            a: 'Yes — that is the primary use case. The streaming mode accepts `{ value, offset }` chunk patches that can arrive out of order, sanitization runs per token before render (so a javascript: URL or on*= handler emitted mid-stream is blocked before the DOM sees it), and partial HTML blocks reconcile correctly as the closing tag arrives. Per-frame work lands around 2–3 ms on mixed prose (p95 under 5 ms), measured against a fresh parse for parity — well inside the 60fps budget.'
        }
    ]

    // Ordered walk of the `/docs/*` sidebar entries = the pager's collection.
    // `№` numbering and prev/next order come straight from `docsSections`.
    const pagerItems: PagerItem[] = docsSections.flatMap((section) =>
        section.items
            .filter((item) => item.href.startsWith('/docs'))
            .map((item) => ({
                href: item.href,
                label: `${item.title}.`
            }))
    )
</script>

<DocsLayoutV2
    config={docsConfig}
    {favicon}
    sections={docsSections}
    otherProjects={data.otherProjects}
    version={PKG_VERSION}
    nav={headerNav}
    siteUrl={SITE_URL}
    breadcrumbResolver={buildBreadcrumbs}
    {faqs}
    faqRoute="/docs/getting-started"
    sitemapManifest={sitemapManifest as Record<string, string>}
>
    {@render children()}
    {#snippet pager()}
        <!-- DocsLayoutV2 hosts this full-width at the bottom of the main column,
             flush above the footer, with the brut tokens but no separate background. -->
        <PagerV2 items={pagerItems} counterLabel="doc" ariaLabel="Docs pagination" />
    {/snippet}
</DocsLayoutV2>
