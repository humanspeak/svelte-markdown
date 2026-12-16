import { docsConfig } from '#lib/docs-config.js'
import { createRobotsResponse } from '@humanspeak/docs-kit/server'
import type { RequestHandler } from '@sveltejs/kit'

export const GET: RequestHandler = () =>
    createRobotsResponse({
        siteUrl: docsConfig.url
    })
