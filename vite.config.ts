import adapter from '@sveltejs/adapter-auto'
import { sveltekit } from '@sveltejs/kit/vite'
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte'
import { svelteTesting } from '@testing-library/svelte/vite'
import { configDefaults, defineConfig } from 'vitest/config'
import { markdown } from './src/lib/preprocess/index.js'

export default defineConfig({
    plugins: [
        sveltekit({
            // PROTOTYPE (issue #372): treat `.md` as a Svelte component extension so
            // both the compiler and SvelteKit's router pick up `+page.md`.
            extensions: ['.svelte', '.md', '.mdproof'],
            // Consult https://svelte.dev/docs/kit/integrations
            // for more information about preprocessors
            // The markdown preprocessor must run first — it replaces the whole file.
            preprocess: [
                markdown({
                    extensions: ['.mdproof'],
                    preparse: true,
                    document: '#lib/preprocess/MarkdownDocument.svelte'
                }),
                markdown({ document: '#lib/preprocess/MarkdownDocument.svelte' }),
                vitePreprocess()
            ],

            // adapter-auto only supports some environments, see https://svelte.dev/docs/kit/adapter-auto for a list.
            // If your environment is not supported, or you settled on a specific environment, switch out the adapter.
            // See https://svelte.dev/docs/kit/adapters for more information about adapters.
            adapter: adapter(),

            paths: {
                // SvelteKit 2 defaults to `relative: true`, which renders asset
                // URLs as `../_app/...`. The playwright e2e suite navigates to
                // `/test/<route>` pages — relative resolution becomes
                // `/test/_app/...`, which 404s on the preview server. Force
                // absolute paths so assets are served from `/_app/...`.
                relative: false
            }
        }),
        svelteTesting()
    ],
    resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined,
    test: {
        include: ['src/lib/**/*.test.ts'],
        globals: true,
        environment: 'jsdom',
        setupFiles: ['vitest.setup.ts'],
        coverage: {
            reporter: ['lcov', 'text-summary'],
            thresholds: {
                statements: 95,
                branches: 89,
                functions: 95,
                lines: 96
            },
            exclude: [
                'docs/**',
                '.trunk/**',
                '.svelte-kit/**',
                'tests/**',
                'src/routes/**',
                'src/lib/test/**'
            ]
        },
        exclude: [
            ...configDefaults.exclude,
            'node_modules/**',
            'dist/**',
            'docs/**',
            'src/routes/**',
            'coverage/**',
            'tests/**',
            'src/lib/test/**',
            'playwright.config.ts',
            'tests-results/**',
            '**/docs/**/*'
        ],
        // junit feeds the trunk analytics uploader in CI (junit-vitest.xml
        // matches the workflow's junit-paths)
        reporters: ['verbose', ['junit', { outputFile: './junit-vitest.xml' }]]
    },
    server: {
        port: 8233
    },
    build: {
        sourcemap: false
    }
})
