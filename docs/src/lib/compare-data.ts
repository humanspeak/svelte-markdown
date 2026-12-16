import type { ComparisonOurs, Competitor } from '@humanspeak/docs-kit'

export type { ComparisonFeature, ComparisonOurs, Competitor } from '@humanspeak/docs-kit'

/**
 * Brand identity passed to `CompareIndexV2` + `ComparisonPageV2` on
 * every compare route. Keeping the literal here (not at each call site)
 * means changing the canonical URL once updates the index page, every
 * /compare/<slug> page, and the JSON-LD inside them.
 */
export const ours: ComparisonOurs = {
    docsBaseHref: '/docs/getting-started',
    name: 'Svelte Markdown',
    npmPackage: '@humanspeak/svelte-markdown',
    slug: 'svelte-markdown',
    url: 'https://markdown.svelte.page'
}

const shared = {
    prosUs: [
        'Svelte 5 runes-native — built for runes, not retrofitted',
        'TypeScript-first with full type safety',
        'Token caching for repeated content',
        'LLM streaming with imperative writeChunk() / resetStream() API',
        'Markdown renderers + HTML tag renderers — every override is a Svelte snippet',
        'First-class extensions: KaTeX math, Mermaid diagrams, GitHub alerts, footnotes',
        'Opt-in syntax highlighting with one renderer and your choice of engine — Shiki or TanStack Highlight (streaming-compatible, tree-shaken from core)',
        'Built-in XSS protection — protocol allowlist, event-handler stripping, attribute sanitization',
        'Allow/deny utilities (allowHtmlOnly, excludeRenderersOnly, etc.) for fine-grained control',
        'Drop-in component — works anywhere in your Svelte app'
    ],
    consUs: ['Smaller community (newer project)', 'Runtime-only (no build-time optimization)']
}

export const competitors: Competitor[] = [
    {
        slug: 'vs-svelte-streamdown',
        name: 'Svelte Streamdown',
        tagline: 'Two Svelte 5 Streaming Renderers — One Accepts Late and Out-of-Order Chunks',
        description:
            'Both render AI output as it streams. The biggest difference: Svelte Markdown accepts chunks that arrive late or out of order and puts them in the right place for you. Svelte Streamdown needs the full text, in order, on every update. They also differ in speed, styling, and built-in extras.',
        website: 'https://svelte-streamdown.beynar.workers.dev',
        github: 'https://github.com/beynar/svelte-streamdown',
        npm: 'svelte-streamdown',
        type: 'Streaming Markdown Renderer',
        approach: 'Reactive content prop with cached block splitting and block-level reuse',
        features: [
            {
                name: 'Late & Out-of-Order Packets',
                us: 'Yes — chunks can arrive in any order',
                them: false,
                note: 'Networks deliver packets late, twice, or out of order. Svelte Markdown places each chunk where it belongs and keeps rendering while the gaps fill. With Svelte Streamdown, your app has to reorder the chunks first.'
            },
            { name: 'Svelte 5 Compatibility', us: true, them: true },
            { name: 'TypeScript Support', us: true, them: true },
            {
                name: 'Streaming Input',
                us: 'Write chunks directly, or bind a growing string',
                them: 'Bind a growing string',
                note: 'Svelte Markdown can take chunks straight from your transport. Svelte Streamdown needs the full text so far on every update.'
            },
            {
                name: 'Mid-Stream Corrections',
                us: 'Rewrite an earlier part of the stream',
                them: 'Rebuild the full text',
                note: 'Useful for retries, transcription fixes, and edits to text that was already shown.'
            },
            {
                name: 'Reset Between Messages',
                us: 'Built in',
                them: 'Up to your app',
                note: 'Keeps one response from leaking into the next when a component is reused.'
            },
            {
                name: 'Incomplete Markdown',
                us: 'Shown as typed until it closes',
                them: 'Repaired while streaming',
                note: 'Streamdown closes unfinished bold, code and links on the fly. We render exactly what has arrived, so markers show briefly until the closing one lands. Open code blocks render as code right away.'
            },
            {
                name: 'Streaming HTML',
                us: 'HTML blocks settle as closing tags arrive',
                them: 'Incomplete blocks handled'
            },
            {
                name: 'Cache for Revisited Documents',
                us: 'Built in',
                them: false,
                note: 'Switching back to a message you already rendered is instant.'
            },
            {
                name: 'Streaming Speed',
                us: 'About 1.4–3.6x less work on prose, lists, tables, and long documents',
                them: 'Less work on a single open code block, on citation-heavy text, and on HTML blocks, which it shows as text by default',
                note: 'Measured 2026-12-03 against svelte-streamdown 5.1.1 with both renderers run back to back on the same content. Every scenario kept the winner it had against 5.0.0 on the same machine. Results vary by machine and content. Method and full numbers: Streaming Benchmarks in the docs.'
            },
            {
                name: 'Smoothness on Long Lists & Tables',
                us: 'Nearly every frame on time',
                them: 'About 16–39% of frames run long',
                note: 'A frame that runs long is a frame the browser cannot show at 60 fps. Measured on an Intel Core i9-10910. Slower machines see more long frames for both renderers.'
            },
            {
                name: 'Bursts of Updates',
                us: 'Combined into one update per frame',
                them: 'Each update is processed',
                note: 'When several chunks land in the same frame, Svelte Markdown does about half the work.'
            },
            {
                name: 'Page Weight',
                us: 'About 19% fewer elements on typical prose',
                them: 'Fewer elements on citation-heavy text',
                note: 'Fewer elements means less for the browser to lay out. Full counts: Streaming Benchmarks in the docs.'
            },
            {
                name: 'Custom Renderers',
                us: 'Markdown + HTML snippet overrides',
                them: 'Typed snippets + theme system'
            },
            {
                name: 'HTML Tag Control',
                us: 'HTML tags with allow/deny helpers',
                them: 'skipHtml + allowed element controls'
            },
            {
                name: 'Safe Links by Default',
                us: true,
                them: true,
                note: 'Both block javascript:, data:, and vbscript: links out of the box. Svelte Markdown also strips event-handler attributes.'
            },
            {
                name: 'Streaming Animations',
                us: 'Opt-in word, character, or whole-token fades',
                them: 'Word, character, or block animations',
                note: 'Svelte Markdown ships fade and rise presets in an optional motion add-on, plus a whole-token fade for math. Svelte Streamdown also animates whole blocks.'
            },
            { name: 'MDX-Style Components', us: false, them: true },
            { name: 'Inline Citations', us: false, them: 'Popover + list/carousel views' },
            {
                name: 'Built-in Styling',
                us: 'Unstyled by default',
                them: 'Tailwind typography + themes'
            },
            {
                name: 'Math (KaTeX)',
                us: 'Opt-in extension',
                them: 'Opt-in component'
            },
            {
                name: 'Diagrams (Mermaid)',
                us: 'Opt-in extension',
                them: 'Opt-in interactive component'
            },
            {
                name: 'Code Highlighting',
                us: 'Opt-in: Shiki or TanStack Highlight',
                them: 'Opt-in: TanStack Highlight + copy button',
                note: 'Svelte Markdown lets you pick the engine, or bring your own. Both keep streaming enabled.'
            },
            {
                name: 'Marked Extensions',
                us: 'Full extension objects',
                them: 'Custom tokenizers'
            },
            {
                name: 'Advanced Tables',
                us: 'GFM tables',
                them: 'GFM + row/column spans, footers, multiple headers'
            }
        ],
        prosUs: [
            'Handles late and out-of-order packets for you — no reordering code in your app',
            'Takes chunks straight from your transport',
            'Can correct or resend an earlier part of a stream',
            'Built-in reset between messages, so one response never leaks into the next',
            'Faster on prose, long lists, tables, and long documents',
            'Stays smooth when chunks arrive in bursts',
            'Built-in cache makes revisited documents instant',
            'Broad raw HTML support with per-tag control',
            'Safe links and attributes by default',
            'Your choice of syntax highlighter: Shiki or TanStack Highlight',
            'Unstyled core — no Tailwind required'
        ],
        prosThem: [
            'Streaming animations at word, character, and block level',
            'MDX-style Svelte components inside markdown',
            'Interactive citations with popovers, lists, and carousels',
            'Polished typography and themes out of the box',
            'Rich built-ins: interactive diagrams, copy buttons, advanced tables',
            'Faster on a single open code block and on citation-heavy text'
        ],
        consUs: [
            'No citation UI, and no block-level reveal animations',
            'No MDX-style components inside markdown',
            'You bring the styling',
            'Slower on a single open code block and on citation-heavy text',
            'A few frames can still run long on very long lists, tables, and documents',
            'Smaller community (newer project)'
        ],
        consThem: [
            'No support for late or out-of-order packets — your app must reorder chunks first',
            'Needs the full text on every update; no direct chunk input',
            'No way to rewrite an earlier part of the stream',
            'Resets between messages are up to your app',
            'No cache for revisited documents',
            'About twice the work when chunks arrive in bursts',
            'About 16–39% of frames run long on long lists and tables',
            'Requires Tailwind or theme overrides',
            'Newer, single-maintainer port of a React project'
        ],
        verdict:
            'Choose Svelte Streamdown if you want a ready-made AI chat look: animated reveals, citations, MDX-style components, interactive diagrams, and Tailwind themes. Choose Svelte Markdown if your packets can arrive late or out of order, if you need to correct text mid-stream, or if you want a fast, unstyled building block you control. Both are solid Svelte 5 choices. The technical details behind the speed claims are in the Streaming Benchmarks page of the docs.',
        keywords: [
            'svelte-streamdown',
            'svelte streamdown',
            'svelte-streamdown vs svelte-markdown',
            'svelte streaming markdown',
            'svelte ai markdown renderer',
            'streamdown svelte',
            'out of order streaming markdown',
            'late packet markdown streaming'
        ]
    },
    {
        slug: 'vs-mdsvex',
        name: 'MDsveX',
        seoTitle: 'MDsveX vs Svelte Markdown: Build-Time or Runtime?',
        tagline: 'Build-Time Preprocessor vs Runtime Component',
        description:
            'Compare MDsveX and @humanspeak/svelte-markdown: build-time .svx preprocessing versus runtime Svelte 5 markdown rendering, caching, and HTML control.',
        website: 'https://mdsvex.pngwn.io',
        github: 'https://github.com/pngwn/MDsveX',
        npm: 'mdsvex',
        type: 'Preprocessor',
        approach: 'Build-time (.svx files)',
        features: [
            { name: 'Svelte 5 Compatibility', us: true, them: true },
            { name: 'TypeScript Support', us: true, them: 'Partial' },
            { name: 'Runtime Rendering', us: true, them: false, note: 'MDsveX is build-time only' },
            {
                name: 'Dynamic Content',
                us: true,
                them: false,
                note: 'Cannot render user-supplied markdown'
            },
            { name: 'Custom Renderers', us: true, them: true },
            {
                name: 'Token Caching',
                us: true,
                them: false,
                note: 'Not needed — parsed at build time'
            },
            {
                name: 'LLM Streaming Mode',
                us: 'writeChunk() / resetStream()',
                them: false,
                note: 'MDsveX is build-time only, so there is no runtime markdown streaming mode.'
            },
            {
                name: 'Streaming HTML Output',
                us: 'Partial blocks reconcile when </tag> arrives',
                them: false,
                note: 'MDsveX compiles at build time — there is no runtime stream that could resolve partial HTML blocks across chunks.'
            },
            {
                name: 'HTML Tag Control',
                us: 'HTML tags with allow/deny',
                them: 'Via rehype plugins'
            },
            { name: 'Markdown in Components', us: true, them: true },
            { name: 'Components in Markdown', us: false, them: true },
            {
                name: 'Frontmatter',
                us: false,
                them: true,
                note: 'MDsveX has built-in frontmatter parsing'
            },
            {
                name: 'Math (KaTeX)',
                us: 'Built-in extension (markedKatex)',
                them: 'Via remark-math + rehype-katex'
            },
            {
                name: 'Diagrams (Mermaid)',
                us: 'Built-in extension (markedMermaid)',
                them: 'Via rehype-mermaid'
            },
            {
                name: 'GitHub Alerts',
                us: 'Built-in extension (markedAlert)',
                them: 'Via remark-github-alerts'
            },
            {
                name: 'Code Highlighting',
                us: 'Opt-in, engine-agnostic: Shiki or TanStack Highlight',
                them: 'Built-in (Shiki/Prism)'
            },
            { name: 'Remark/Rehype Plugins', us: false, them: true }
        ],
        prosUs: [
            ...shared.prosUs,
            'Renders dynamic/user-supplied markdown at runtime',
            'No build step required — works with any markdown string',
            'Math, Mermaid, alerts, and footnotes ship as first-class extensions — no remark/rehype pipeline required',
            'Simpler mental model — just pass a string, get rendered output'
        ],
        prosThem: [
            'Established Svelte markdown ecosystem (~3,000 GitHub stars)',
            'Build-time optimization — zero runtime parsing cost',
            'Use Svelte components directly inside markdown files',
            'Rich plugin ecosystem via unified/remark/rehype',
            'Built-in code syntax highlighting',
            'Frontmatter parsing out of the box'
        ],
        consUs: [
            ...shared.consUs,
            'Cannot embed Svelte components inside markdown content',
            'No frontmatter support (parse separately if needed)'
        ],
        consThem: [
            'Cannot render dynamic/user-supplied markdown',
            'Content must exist at build time as .svx files',
            'Adds build complexity (preprocessor configuration)',
            'Not suitable for CMS content, user input, or API-fetched markdown'
        ],
        verdict:
            'Choose MDsveX for static content sites, blogs, and documentation where markdown is known at build time. Choose @humanspeak/svelte-markdown when you need to render dynamic markdown — CMS content, user input, API responses, or any scenario where the markdown string is not known until runtime.',
        keywords: [
            'mdsvex',
            'svelte markdown',
            'mdsvex vs svelte-markdown',
            'svelte markdown preprocessor',
            'svelte markdown component'
        ]
    },
    {
        slug: 'vs-tiptap',
        name: 'Tiptap',
        seoTitle: 'Tiptap Svelte 5 Setup and Markdown Preview',
        tagline: 'Do you need to edit markdown, or just render it?',
        description:
            'For a Svelte 5 editor, install @tiptap/core, @tiptap/pm and @tiptap/starter-kit. Bind a div with bind:this, create the Editor in onMount with that element and StarterKit, and return a cleanup callback that calls editor.destroy().',
        seoDescription:
            'Set up Tiptap in Svelte 5 with onMount, StarterKit and editor cleanup. See how to export Markdown for a read-only preview with Svelte Markdown.',
        website: 'https://tiptap.dev',
        github: 'https://github.com/ueberdosis/tiptap',
        npm: '@tiptap/core',
        type: 'Rich Text Editor',
        approach: 'WYSIWYG editing (ProseMirror)',
        features: [
            {
                name: 'Svelte 5 Compatibility',
                us: true,
                them: 'Official integration guide (runes or legacy syntax)'
            },
            { name: 'TypeScript Support', us: true, them: true },
            { name: 'Markdown Rendering', us: true, them: '@tiptap/markdown import and export' },
            { name: 'WYSIWYG Editing', us: false, them: true },
            {
                name: 'Bundle Size',
                us: 'Focused renderer + parser',
                them: 'Editor core + selected extensions'
            },
            { name: 'Custom Renderers', us: true, them: 'Via node views' },
            { name: 'Token Caching', us: true, them: false },
            {
                name: 'AI Streaming',
                us: 'writeChunk() / resetStream()',
                them: 'Paid AI Toolkit',
                note: 'Tiptap can stream AI-generated text, HTML, and tool edits into an editor. This is a paid editing workflow, not a read-only streaming markdown renderer.'
            },
            {
                name: 'Streaming HTML Output',
                us: 'Partial blocks reconcile when </tag> arrives',
                them: 'Paid AI Toolkit streamHtml()',
                note: 'Tiptap streams HTML into an editable ProseMirror document; Svelte Markdown progressively renders an accumulating markdown/HTML response.'
            },
            {
                name: 'HTML Tag Control',
                us: 'HTML tags with allow/deny',
                them: 'Via schema'
            },
            { name: 'Collaborative Editing', us: false, them: true },
            { name: 'Toolbar/Menus', us: false, them: 'Headless (build your own)' },
            {
                name: 'Setup Complexity',
                us: 'Minimal — one component',
                them: 'Significant configuration'
            }
        ],
        prosUs: [
            ...shared.prosUs,
            'Fraction of the bundle size',
            'Zero configuration — just pass markdown and render',
            'Purpose-built for rendering, not editing'
        ],
        prosThem: [
            'Full WYSIWYG rich text editing experience',
            'ProseMirror plugin ecosystem',
            'Collaborative editing support (Y.js)',
            'Extensions for custom nodes and marks',
            'Framework-agnostic — works beyond Svelte'
        ],
        consUs: [...shared.consUs, 'No editing capabilities', 'No collaborative features'],
        consThem: [
            'Massive bundle size for simple rendering use cases',
            'Svelte integration is documented, but lower-level than the React and Vue packages',
            'Complex setup and configuration for basic markdown display',
            'Overkill if you just need to render markdown'
        ],
        verdict:
            'Use Tiptap for editing and Svelte Markdown for a read-only preview. Register the Markdown extension from @tiptap/markdown, call editor.getMarkdown() on update and pass the string to the SvelteMarkdown source prop. Keep the editor JSON if you need to preserve comments or custom nodes that cannot round-trip through Markdown.',
        keywords: [
            'tiptap svelte',
            'svelte rich text editor',
            'tiptap vs svelte-markdown',
            'svelte wysiwyg',
            'svelte-tiptap',
            'tiptap svelte 5',
            'tiptap markdown'
        ]
    },
    {
        slug: 'vs-markdown-it',
        name: 'markdown-it',
        seoTitle: 'markdown-it vs Svelte Markdown: Parser or Component?',
        tagline: 'Raw Parser vs Svelte Component',
        description:
            'Compare markdown-it and @humanspeak/svelte-markdown: raw HTML string parsing versus typed Svelte 5 renderers with caching, snippets, and HTML control.',
        website: 'https://markdown-it.github.io',
        github: 'https://github.com/markdown-it/markdown-it',
        npm: 'markdown-it',
        type: 'Markdown Parser',
        approach: 'String in, HTML string out',
        features: [
            { name: 'Svelte 5 Compatibility', us: true, them: 'Framework-agnostic' },
            { name: 'TypeScript Support', us: true, them: '@types/markdown-it' },
            { name: 'Component Output', us: 'Svelte components', them: 'Raw HTML string' },
            {
                name: 'Custom Renderers',
                us: 'Svelte components',
                them: 'Token stream manipulation'
            },
            { name: 'Token Caching', us: true, them: false },
            {
                name: 'HTML Safety',
                us: 'Allow/deny per tag',
                them: 'Manual (use with {@html})'
            },
            {
                name: 'LLM Streaming Mode',
                us: 'writeChunk() / resetStream()',
                them: false,
                note: 'markdown-it is a parser, not a streaming UI layer.'
            },
            {
                name: 'Streaming HTML Output',
                us: 'Partial blocks reconcile when </tag> arrives',
                them: false,
                note: 'Each parse returns a full HTML string — reconciling partial <tag>...</tag> structures across chunks is the caller’s responsibility.'
            },
            { name: 'Plugin Ecosystem', us: 'Via marked extensions', them: '200+ plugins' },
            {
                name: 'CommonMark Compliance',
                us: 'Via marked (GFM)',
                them: '100% CommonMark + extensions'
            },
            {
                name: 'XSS Protection',
                us: 'Built-in (URL allowlist + attr sanitization)',
                them: 'Manual sanitization required'
            },
            {
                name: 'Math (KaTeX)',
                us: 'Built-in extension (markedKatex)',
                them: 'Via markdown-it-katex plugin'
            },
            {
                name: 'GitHub Alerts',
                us: 'Built-in extension (markedAlert)',
                them: 'Via plugin'
            },
            {
                name: 'Footnotes',
                us: 'Built-in extension (markedFootnote)',
                them: 'Via markdown-it-footnote plugin'
            },
            {
                name: 'Framework Integration',
                us: 'Native Svelte component',
                them: 'Framework-agnostic (requires {@html})'
            }
        ],
        prosUs: [
            ...shared.prosUs,
            'Renders as Svelte components — not raw HTML injection',
            'No need for {@html} and manual sanitization'
        ],
        prosThem: [
            'Massive ecosystem (27M+ weekly npm downloads)',
            '100% CommonMark compliant with spec test suite',
            '200+ community plugins available',
            'Framework-agnostic — use anywhere',
            'Battle-tested in production at scale'
        ],
        consUs: [...shared.consUs, 'Fewer plugins than markdown-it ecosystem'],
        consThem: [
            'Outputs raw HTML strings — requires {@html} in Svelte',
            'No built-in XSS protection — manual sanitization needed',
            'No Svelte component integration — cannot use Svelte renderers',
            'No caching layer — re-parses every render'
        ],
        verdict:
            'Choose markdown-it when you need a framework-agnostic parser with maximum CommonMark compliance and a vast plugin ecosystem. Choose @humanspeak/svelte-markdown when you want a native Svelte experience with component-based rendering, built-in safety controls, and caching.',
        keywords: [
            'markdown-it',
            'markdown-it svelte',
            'svelte markdown parser',
            'markdown-it vs marked'
        ]
    },
    {
        slug: 'vs-marked',
        name: 'marked',
        seoTitle: 'Using marked in Svelte 5: Render Markdown as Components',
        tagline: 'The Engine Under Our Hood',
        description:
            'Compare marked and @humanspeak/svelte-markdown: direct markdown parsing versus a Svelte 5 component layer with renderers, caching, and safety controls.',
        seoDescription:
            'Using marked in Svelte? Svelte Markdown runs marked for you and renders each token as a Svelte 5 component: no {@html}, safe links, built-in caching.',
        website: 'https://marked.js.org',
        github: 'https://github.com/markedjs/marked',
        npm: 'marked',
        type: 'Markdown Parser',
        approach: 'String in, HTML string out',
        features: [
            { name: 'Svelte 5 Compatibility', us: true, them: 'Framework-agnostic' },
            { name: 'TypeScript Support', us: true, them: true },
            { name: 'Component Output', us: 'Svelte components', them: 'Raw HTML string' },
            { name: 'Custom Renderers', us: 'Svelte components', them: 'Token manipulation' },
            { name: 'Token Caching', us: 'Built-in LRU cache', them: 'Manual implementation' },
            { name: 'HTML Safety', us: 'Allow/deny per tag', them: 'Manual sanitization' },
            {
                name: 'LLM Streaming Mode',
                us: 'writeChunk() / resetStream()',
                them: false,
                note: 'marked is the parsing engine only; incremental streaming behavior must be built manually on top.'
            },
            {
                name: 'Streaming HTML Output',
                us: 'Partial blocks reconcile when </tag> arrives',
                them: false,
                note: 'marked parses to tokens or HTML strings per call; streaming reconciliation of nested HTML across chunks is left to the consumer.'
            },
            {
                name: 'Extensions',
                us: 'Full marked extensions support',
                them: 'Full extensions API'
            },
            {
                name: 'Math (KaTeX)',
                us: 'Built-in extension (markedKatex)',
                them: 'Via marked-katex-extension'
            },
            {
                name: 'Diagrams (Mermaid)',
                us: 'Built-in extension (markedMermaid)',
                them: 'Via marked-mermaid'
            },
            {
                name: 'GitHub Alerts',
                us: 'Built-in extension (markedAlert)',
                them: 'Via marked-alert'
            },
            {
                name: 'Footnotes',
                us: 'Built-in extension (markedFootnote)',
                them: 'Via marked-footnote'
            },
            { name: 'GFM Support', us: true, them: true },
            {
                name: 'Bundle Size',
                us: 'Renderer layer + marked',
                them: 'Parser only'
            },
            { name: 'Framework Integration', us: 'Native Svelte', them: 'Requires {@html}' }
        ],
        prosUs: [
            ...shared.prosUs,
            'All the power of marked, wrapped in Svelte components',
            'Full marked extensions API pass-through',
            'No {@html} needed — renders as safe Svelte components'
        ],
        prosThem: [
            'One of the most popular JS markdown parsers (63M+ weekly npm downloads)',
            'Smaller bundle (parser only, no rendering layer)',
            'Framework-agnostic — use anywhere',
            'Maximum flexibility with token/renderer hooks',
            'Extensive extension ecosystem'
        ],
        consUs: [
            ...shared.consUs,
            'Slightly larger bundle (includes rendering layer on top of marked)'
        ],
        consThem: [
            'Outputs raw HTML — requires {@html} and manual XSS handling',
            'No component-based rendering in Svelte',
            'Must manually implement caching',
            'No allow/deny controls for HTML tags'
        ],
        verdict:
            'We use marked internally — so you get all of its parsing power for free. Choose marked directly when you need a framework-agnostic parser or want the absolute smallest bundle. Choose @humanspeak/svelte-markdown when you want the Svelte DX layer: component rendering, caching, HTML controls, and TypeScript types.',
        keywords: [
            'marked js',
            'svelte markdown renderer',
            'marked svelte',
            'marked vs svelte-markdown',
            'svelte marked',
            'marked svelte 5'
        ]
    },
    {
        slug: 'vs-milkdown',
        name: 'Milkdown',
        seoTitle: 'Milkdown vs Svelte Markdown: Editor or Renderer?',
        tagline: 'Plugin-Driven Editor vs Focused Renderer',
        description:
            'Compare Milkdown and @humanspeak/svelte-markdown: a ProseMirror markdown editor versus a lightweight Svelte 5 component for rendering markdown content.',
        website: 'https://milkdown.dev',
        github: 'https://github.com/Milkdown/milkdown',
        npm: '@milkdown/core',
        type: 'WYSIWYG Markdown Editor',
        approach: 'ProseMirror + remark pipeline',
        features: [
            { name: 'Svelte 5 Compatibility', us: true, them: 'Via community integration' },
            { name: 'TypeScript Support', us: true, them: true },
            { name: 'Markdown Rendering', us: true, them: true },
            { name: 'WYSIWYG Editing', us: false, them: true },
            {
                name: 'Dependency Surface',
                us: 'Focused renderer',
                them: 'ProseMirror + remark + selected plugins'
            },
            { name: 'Custom Renderers', us: true, them: 'Via ProseMirror nodes' },
            { name: 'Token Caching', us: true, them: false },
            {
                name: 'LLM Streaming Mode',
                us: 'writeChunk() / resetStream()',
                them: false,
                note: 'Milkdown updates live as an editor, but it does not document a dedicated markdown streaming renderer mode.'
            },
            {
                name: 'Streaming HTML Output',
                us: 'Partial blocks reconcile when </tag> arrives',
                them: false,
                note: 'Milkdown is a ProseMirror-based editor — not designed to render agent-streamed HTML where blocks resolve mid-stream.'
            },
            {
                name: 'HTML Tag Control',
                us: 'HTML tags with allow/deny',
                them: 'Via ProseMirror schema'
            },
            {
                name: 'Math (KaTeX)',
                us: 'Built-in extension (markedKatex)',
                them: 'Via @milkdown/plugin-math'
            },
            {
                name: 'Diagrams (Mermaid)',
                us: 'Built-in extension (markedMermaid)',
                them: 'Via @milkdown/plugin-diagram'
            },
            { name: 'Collaborative Editing', us: false, them: 'Via Y.js plugin' },
            { name: 'Slash Commands', us: false, them: true },
            { name: 'Setup Complexity', us: 'One component', them: 'Plugin assembly required' },
            { name: 'Theming', us: 'Via Svelte components', them: 'Headless (bring your own CSS)' }
        ],
        prosUs: [
            ...shared.prosUs,
            'Dramatically smaller bundle size',
            'Zero configuration for rendering',
            'Pure rendering — no editor overhead'
        ],
        prosThem: [
            'Full WYSIWYG markdown editing experience',
            'Plugin-driven architecture (~11,800 GitHub stars)',
            'Collaborative editing via Y.js',
            'Slash commands, toolbar, and more',
            'Headless — fully customizable appearance'
        ],
        consUs: [...shared.consUs, 'No editing capabilities', 'No collaborative features'],
        consThem: [
            'Heavy bundle for display-only use cases',
            'No first-party Svelte package; integration is community-led',
            'Requires significant configuration and plugin wiring',
            'ProseMirror learning curve'
        ],
        verdict:
            'Choose Milkdown when you need a headless, plugin-driven markdown editor with collaborative features. Choose @humanspeak/svelte-markdown when you only need to render markdown and want a smaller API surface without ProseMirror or editor-state overhead.',
        keywords: ['milkdown', 'milkdown svelte', 'svelte markdown editor', 'milkdown vs tiptap']
    },
    {
        slug: 'vs-svelte-exmarkdown',
        name: 'svelte-exmarkdown',
        seoTitle: 'svelte-exmarkdown vs Svelte Markdown: unified or marked?',
        tagline: 'Two Runtime Renderers, Different Engines',
        description:
            'Compare svelte-exmarkdown and @humanspeak/svelte-markdown: unified-based runtime rendering versus marked-powered Svelte 5 renderers and streaming support.',
        seoDescription:
            'svelte-exmarkdown uses remark/rehype plugins; Svelte Markdown uses marked with Svelte 5 snippet renderers, LLM streaming, and safe HTML defaults.',
        github: 'https://github.com/ssssota/svelte-exmarkdown',
        npm: 'svelte-exmarkdown',
        type: 'Runtime Renderer',
        approach: 'unified/remark/rehype pipeline',
        features: [
            { name: 'Svelte 5 Compatibility', us: true, them: true },
            { name: 'TypeScript Support', us: true, them: true },
            { name: 'Parsing Engine', us: 'marked', them: 'unified/remark/rehype' },
            { name: 'Custom Renderers', us: true, them: true },
            { name: 'Token Caching', us: 'Built-in LRU cache', them: false },
            {
                name: 'HTML Tag Control',
                us: 'HTML tags with allow/deny',
                them: 'Via rehype plugins'
            },
            {
                name: 'LLM Streaming Mode',
                us: 'writeChunk() / resetStream()',
                them: false,
                note: 'svelte-exmarkdown is a runtime renderer, but its upstream docs do not describe a streaming-specific incremental mode.'
            },
            {
                name: 'Streaming HTML Output',
                us: 'Partial blocks reconcile when </tag> arrives',
                them: false,
                note: 'No documented streaming pipeline; partial HTML blocks during streaming aren’t reconciled into nested structures.'
            },
            { name: 'Plugin System', us: 'Marked extensions', them: 'Remark/rehype plugins' },
            { name: 'Snippet Overrides', us: true, them: false },
            {
                name: 'HTML Renderers',
                us: 'Dedicated HTML components',
                them: 'Generic element handling'
            },
            {
                name: 'Math (KaTeX)',
                us: 'Built-in extension (markedKatex)',
                them: 'Via remark-math + rehype-katex'
            },
            {
                name: 'Diagrams (Mermaid)',
                us: 'Built-in extension (markedMermaid)',
                them: 'Via rehype-mermaid'
            },
            {
                name: 'Dependency Surface',
                us: 'marked-based renderer',
                them: 'unified + remark + rehype pipeline'
            },
            { name: 'Marked Extensions', us: true, them: false }
        ],
        prosUs: [
            ...shared.prosUs,
            'Svelte 5 snippet overrides — customize rendering inline',
            'Dedicated HTML tag renderers',
            'Smaller bundle — marked is lighter than unified stack'
        ],
        prosThem: [
            'Built on unified ecosystem — access to hundreds of remark/rehype plugins',
            'AST-level transformation capabilities',
            'Plugin architecture designed for extensibility',
            'Active maintenance and Svelte 5 support'
        ],
        consUs: [...shared.consUs, 'No direct access to remark/rehype plugin ecosystem'],
        consThem: [
            'No built-in token caching',
            'Larger bundle (unified + remark + rehype)',
            'No snippet override support',
            'Fewer dedicated HTML tag renderers'
        ],
        verdict:
            'Choose svelte-exmarkdown if you are invested in the unified/remark/rehype ecosystem and need specific plugins from that world. Choose @humanspeak/svelte-markdown for a lighter, faster option with built-in caching, snippet overrides, and comprehensive HTML tag handling.',
        keywords: [
            'svelte exmarkdown',
            'svelte markdown component',
            'svelte-exmarkdown vs svelte-markdown',
            'svelte-exmarkdown'
        ]
    },
    {
        slug: 'vs-carta',
        name: 'Carta',
        seoTitle: 'Carta vs Svelte Markdown: Editor or Renderer?',
        tagline: 'Editor + Viewer vs Pure Renderer',
        description:
            'Compare Carta and @humanspeak/svelte-markdown: a Svelte markdown editor and viewer versus a focused Svelte 5 renderer with caching and HTML filtering.',
        website: 'https://beartocode.github.io/carta',
        github: 'https://github.com/BearToCode/carta',
        npm: 'carta-md',
        type: 'Markdown Editor + Viewer',
        approach: 'Split-pane editor with live preview',
        features: [
            { name: 'Svelte 5 Compatibility', us: true, them: true },
            { name: 'TypeScript Support', us: true, them: true },
            { name: 'Markdown Rendering', us: true, them: true },
            { name: 'Markdown Editing', us: false, them: true },
            { name: 'Custom Renderers', us: 'Svelte components', them: 'Via plugins' },
            { name: 'Token Caching', us: true, them: false },
            {
                name: 'HTML Safety',
                us: 'URL + attribute sanitization enabled by default',
                them: 'Consumer-supplied sanitizer',
                note: 'Carta explicitly does not sanitize user input by default and recommends configuring DOMPurify or sanitize-html.'
            },
            {
                name: 'LLM Streaming Mode',
                us: 'writeChunk() / resetStream()',
                them: false,
                note: 'Carta offers live preview for editing, but its docs do not describe a dedicated markdown streaming renderer mode.'
            },
            {
                name: 'Streaming HTML Output',
                us: 'Partial blocks reconcile when </tag> arrives',
                them: false,
                note: 'Carta is an authoring editor with live preview, not a renderer for streaming agent output with nested HTML.'
            },
            {
                name: 'Reactive Viewer',
                us: true,
                them: 'Manual render() or keyed remount',
                note: 'Carta documents that its standalone Markdown component is not reactive.'
            },
            {
                name: 'Syntax Highlighting',
                us: 'Opt-in, engine-agnostic: Shiki or TanStack Highlight',
                them: 'Built-in plugin'
            },
            {
                name: 'Math (KaTeX)',
                us: 'Built-in extension (markedKatex)',
                them: 'Built-in plugin'
            },
            {
                name: 'Diagrams (Mermaid)',
                us: 'Built-in extension (markedMermaid)',
                them: 'Via unified/community plugin'
            },
            { name: 'Split-Pane UI', us: false, them: true },
            { name: 'Keyboard Shortcuts', us: false, them: true }
        ],
        prosUs: [
            ...shared.prosUs,
            'Simpler API — one component, one prop',
            'More granular HTML control (individual tag renderers)',
            'Snippet overrides for inline customization'
        ],
        prosThem: [
            'Full markdown editing experience with live preview',
            'Svelte-native (not a wrapper around another framework)',
            'Lightweight compared to ProseMirror-based editors',
            'Plugin system for syntax highlighting, math, etc.',
            'Keyboard shortcuts, toolbar, 150+ remark plugins, and component embeds'
        ],
        consUs: [...shared.consUs, 'No editing capabilities', 'No split-pane UI'],
        consThem: [
            'Bundled editor code even if you only need rendering',
            'Smaller community than established editors',
            'No sanitization by default',
            'Standalone Markdown viewer is not reactive without manual handling',
            'No token caching'
        ],
        verdict:
            'Choose Carta when you need a Svelte-native markdown editor and viewer with live preview, authoring controls, and access to remark plugins. Choose @humanspeak/svelte-markdown for reactive or streaming display, built-in caching, granular HTML rendering, and safer defaults.',
        keywords: ['carta-md', 'carta svelte', 'svelte markdown editor', 'carta vs svelte-markdown']
    },
    {
        slug: 'vs-bytemd',
        name: 'ByteMD',
        seoTitle: 'ByteMD vs Svelte Markdown: Editor or Renderer?',
        tagline: 'Full Editor vs Pure Renderer',
        description:
            'Compare ByteMD and @humanspeak/svelte-markdown: a hackable markdown editor from ByteDance versus a focused Svelte 5 renderer for app content.',
        github: 'https://github.com/bytedance/bytemd',
        npm: 'bytemd',
        type: 'Markdown Editor',
        approach: 'Split-pane editor + preview',
        features: [
            { name: 'Svelte 5 Compatibility', us: true, them: 'Compiled Svelte component' },
            { name: 'TypeScript Support', us: true, them: true },
            { name: 'Markdown Rendering', us: true, them: true },
            { name: 'Markdown Editing', us: false, them: true },
            { name: 'Custom Renderers', us: true, them: 'Via plugins' },
            { name: 'Token Caching', us: true, them: false },
            {
                name: 'HTML Tag Control',
                us: 'HTML tags with allow/deny',
                them: 'Via sanitize schema'
            },
            {
                name: 'LLM Streaming Mode',
                us: 'writeChunk() / resetStream()',
                them: false,
                note: 'ByteMD is an editor with live preview, but its upstream docs do not describe a dedicated markdown streaming renderer mode.'
            },
            {
                name: 'Streaming HTML Output',
                us: 'Partial blocks reconcile when </tag> arrives',
                them: false,
                note: 'ByteMD targets the editor + live-preview workflow; agent-streamed HTML output where nested blocks resolve mid-stream is not the use case.'
            },
            {
                name: 'Plugin Ecosystem',
                us: 'Marked extensions',
                them: 'Official plugins (math, mermaid, etc.)'
            },
            {
                name: 'Math (KaTeX)',
                us: 'Built-in extension (markedKatex)',
                them: 'Via @bytemd/plugin-math'
            },
            {
                name: 'Diagrams (Mermaid)',
                us: 'Built-in extension (markedMermaid)',
                them: 'Via @bytemd/plugin-mermaid'
            },
            { name: 'XSS Protection', us: 'Built-in', them: 'Built-in (sanitize-html)' },
            {
                name: 'Framework Support',
                us: 'Svelte 5',
                them: 'Svelte/vanilla, React, Vue, Angular'
            },
            {
                name: 'Maintenance',
                us: 'Active',
                them: 'Dormant since February 2025 (~1.4k stars)'
            }
        ],
        prosUs: [
            ...shared.prosUs,
            'Uses current Svelte 5 APIs and runes directly',
            'Actively maintained for latest Svelte',
            'Lighter bundle for rendering use cases'
        ],
        prosThem: [
            'Full markdown editor with split-pane preview',
            'Framework-agnostic — works in React, Vue, vanilla JS',
            'Official plugins for math, mermaid, syntax highlighting',
            'XSS-safe by default',
            'Established community (~1,400 GitHub stars)'
        ],
        consUs: [...shared.consUs, 'No editing capabilities'],
        consThem: [
            'Compiled from an older Svelte codebase rather than designed around Svelte 5 runes',
            'No release or repository activity since February 2025',
            'Overkill for display-only use cases',
            'Larger bundle size'
        ],
        verdict:
            'Choose ByteMD when you need an established cross-framework markdown editor/viewer with official plugins and secure defaults. Choose @humanspeak/svelte-markdown when you want an actively maintained, Svelte 5-native renderer with streaming, caching, and component-level HTML control.',
        keywords: ['bytemd', 'bytemd svelte', 'markdown editor svelte', 'bytemd vs svelte-markdown']
    },
    {
        slug: 'vs-unified-remark',
        name: 'unified / remark',
        seoTitle: 'unified/remark vs Svelte Markdown: Pipeline or Component?',
        tagline: 'AST Pipeline vs Component Renderer',
        description:
            'Compare unified/remark and @humanspeak/svelte-markdown: AST content pipelines versus a direct marked-based Svelte 5 renderer with practical defaults.',
        website: 'https://unifiedjs.com',
        github: 'https://github.com/remarkjs/remark',
        npm: 'unified',
        type: 'Content Processing Pipeline',
        approach: 'AST transformation pipeline',
        features: [
            { name: 'Svelte 5 Compatibility', us: true, them: 'Framework-agnostic' },
            { name: 'TypeScript Support', us: true, them: true },
            {
                name: 'Output',
                us: 'Svelte components',
                them: 'Syntax tree or configured compiler output',
                note: 'unified itself is a processor; plugins decide whether the result is HTML, another tree, lint messages, or something else.'
            },
            { name: 'Custom Renderers', us: 'Svelte components', them: 'AST transformers' },
            { name: 'Token Caching', us: true, them: 'Manual' },
            {
                name: 'Plugin Ecosystem',
                us: 'Marked extensions',
                them: '200+ remark/rehype plugins'
            },
            {
                name: 'LLM Streaming Mode',
                us: 'writeChunk() / resetStream()',
                them: 'Via unified-stream',
                note: 'The unified ecosystem has a separate unified-stream package, but not a built-in Svelte markdown streaming mode.'
            },
            {
                name: 'Streaming HTML Output',
                us: 'Partial blocks reconcile when </tag> arrives',
                them: false,
                note: 'unified-stream chunks string-mode markdown but does not reconcile partial nested HTML blocks across chunks — that piece is left to the application.'
            },
            {
                name: 'Math (KaTeX)',
                us: 'Built-in extension (markedKatex)',
                them: 'Via remark-math + rehype-katex'
            },
            { name: 'AST Access', us: false, them: true },
            { name: 'Learning Curve', us: 'Minimal', them: 'Steep (AST concepts)' },
            {
                name: 'Dependency Surface',
                us: 'One renderer package',
                them: 'Pipeline assembled from multiple packages'
            },
            { name: 'Setup', us: 'One component', them: 'Pipeline assembly required' }
        ],
        prosUs: [
            ...shared.prosUs,
            'Dead simple API — no pipeline assembly',
            'Lighter bundle — no AST infrastructure',
            'Renders directly to Svelte components'
        ],
        prosThem: [
            'Massive plugin ecosystem (200+ remark/rehype plugins)',
            'Full AST access for deep content transformation',
            'Powers MDsveX, Gatsby, Next.js, and many others',
            'Framework-agnostic content pipeline',
            'Content linting, validation, and transformation'
        ],
        consUs: [
            ...shared.consUs,
            'No AST access for deep transformations',
            'Smaller plugin ecosystem than unified'
        ],
        consThem: [
            'Not a component — Svelte output requires application glue or another integration',
            'Steep learning curve (AST, visitors, transformers)',
            'Requires pipeline assembly with multiple packages',
            'Larger bundle footprint',
            'No Svelte-specific features'
        ],
        verdict:
            'Choose unified/remark when you need deep AST transformations, content linting, or access to the massive plugin ecosystem. Choose @humanspeak/svelte-markdown for a simple, Svelte-native rendering experience that just works.',
        keywords: [
            'remark markdown',
            'unified svelte',
            'remark vs marked',
            'svelte markdown parser'
        ]
    },
    {
        slug: 'vs-prosemirror',
        name: 'ProseMirror',
        seoTitle: 'ProseMirror vs Svelte Markdown: Editor or Renderer?',
        tagline: 'Editor Toolkit vs Ready-Made Renderer',
        description:
            'Compare ProseMirror and @humanspeak/svelte-markdown: low-level editor framework assembly versus a ready-to-use Svelte 5 markdown renderer for apps.',
        website: 'https://prosemirror.net',
        github: 'https://github.com/ProseMirror',
        npm: 'prosemirror-model',
        type: 'Editor Framework',
        approach: 'Low-level editor toolkit',
        features: [
            {
                name: 'Svelte 5 Compatibility',
                us: true,
                them: 'Via adapter (@prosemirror-adapter/svelte)'
            },
            { name: 'TypeScript Support', us: true, them: true },
            { name: 'Markdown Rendering', us: true, them: 'Via prosemirror-markdown' },
            { name: 'WYSIWYG Editing', us: false, them: true },
            { name: 'Custom Renderers', us: 'Svelte components', them: 'Node views (complex)' },
            { name: 'Token Caching', us: true, them: false },
            {
                name: 'LLM Streaming Mode',
                us: 'writeChunk() / resetStream()',
                them: false,
                note: 'ProseMirror updates editor state live, but it does not document a dedicated markdown streaming renderer mode.'
            },
            {
                name: 'Streaming HTML Output',
                us: 'Partial blocks reconcile when </tag> arrives',
                them: false,
                note: 'ProseMirror is an editor toolkit, not a markdown renderer — rendering agent-streamed HTML where nested blocks resolve mid-stream is outside its scope.'
            },
            {
                name: 'Dependency Surface',
                us: 'Focused renderer',
                them: 'Model + state + view + markdown modules'
            },
            { name: 'Learning Curve', us: 'Minimal', them: 'Very steep' },
            { name: 'Collaborative Editing', us: false, them: true },
            { name: 'Setup Time', us: 'Minutes', them: 'Days to weeks' },
            { name: 'Flexibility', us: 'Rendering focused', them: 'Unlimited (build anything)' }
        ],
        prosUs: [
            ...shared.prosUs,
            'Ready to use in minutes, not days',
            'No ProseMirror expertise required',
            'Dramatically simpler mental model'
        ],
        prosThem: [
            'Build any kind of editor imaginable',
            'Industry-standard rich text toolkit with independently maintained modules',
            'Powers Google Docs-like editing experiences',
            'Collaborative editing support',
            'Maximum control over every aspect'
        ],
        consUs: [
            ...shared.consUs,
            'No editing capabilities',
            'Less flexible than a full editor framework'
        ],
        consThem: [
            'Extremely steep learning curve',
            'Massive effort to build a basic markdown editor',
            'Svelte support is via a community adapter',
            'Overkill for rendering — like using a CNC machine to cut paper',
            'Core functionality is assembled from several independently versioned modules',
            'Large dependency surface for display-only use cases'
        ],
        verdict:
            'Choose ProseMirror when you need to build a custom, production-grade editor with specific behaviors that no existing editor provides. Choose @humanspeak/svelte-markdown when you need to render markdown — it does in one component what would take weeks of ProseMirror development.',
        keywords: ['prosemirror', 'prosemirror svelte', 'svelte editor', 'prosemirror vs tiptap']
    }
]

/**
 * The example each comparison links to from its masthead, with a
 * descriptive anchor instead of a generic "examples" link: the example that
 * best shows where we differ from that competitor.
 */
export const exampleLinks: Record<string, { href: string; label: string }> = {
    'vs-svelte-streamdown': { href: '/examples/llm-streaming', label: 'llm streaming example' },
    'vs-mdsvex': { href: '/examples/playground', label: 'live playground example' },
    'vs-tiptap': { href: '/examples/playground', label: 'live markdown playground' },
    'vs-markdown-it': { href: '/examples/custom-renderers', label: 'custom renderers example' },
    'vs-marked': { href: '/examples/marked-extensions', label: 'marked extensions example' },
    'vs-milkdown': { href: '/examples/playground', label: 'live markdown playground' },
    'vs-svelte-exmarkdown': {
        href: '/examples/snippet-overrides',
        label: 'snippet overrides example'
    },
    'vs-carta': { href: '/examples/html-filtering', label: 'html filtering example' },
    'vs-bytemd': { href: '/examples/agent-output', label: 'agent output example' },
    'vs-unified-remark': {
        href: '/examples/caching-performance',
        label: 'token caching example'
    },
    'vs-prosemirror': { href: '/examples/playground', label: 'live markdown playground' }
}

export function getCompetitor(slug: string): Competitor | undefined {
    return competitors.find((c) => c.slug === slug)
}
