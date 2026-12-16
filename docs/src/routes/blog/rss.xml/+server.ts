import { docsConfig } from '#lib/docs-config.js'
import { loadBlogPostsMdsvex } from '@humanspeak/docs-kit/blog'
import { createRssResponse } from '@humanspeak/docs-kit/server'
import type { RequestHandler } from '@sveltejs/kit'

const modules = import.meta.glob('/src/routes/blog/*/+page.svx', { eager: true })
const posts = loadBlogPostsMdsvex(modules as Record<string, { metadata?: Record<string, unknown> }>)

export const GET: RequestHandler = () => createRssResponse({ posts, config: docsConfig })
