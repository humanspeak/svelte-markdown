/**
 * Parse and Cache Utility
 *
 * Handles markdown parsing with intelligent caching.
 * Separates parsing logic from component code for better testability.
 *
 * @module parse-and-cache
 */

import type { SvelteMarkdownOptions } from '#lib/types.js'
import type { Token, TokensList } from '#lib/utils/markdown-parser.js'
import {
    clampNestingDepth,
    isStackOverflow,
    plainTextTokens,
    resolveMaxNestingDepth
} from '#lib/utils/nesting-depth.js'
import { tokenCache } from '#lib/utils/token-cache.js'
import { shrinkHtmlTokens } from '#lib/utils/token-cleanup.js'
import { Lexer, Marked } from 'marked'
import type { ProvenanceCollector } from './streaming-provenance.js'
import { traceLexer } from './streaming-provenance/tracer.js'

/**
 * Lexes markdown source and cleans the resulting tokens. Shared by sync and async paths.
 *
 * @param source - Raw markdown string to lex
 * @param options - Parser options forwarded to the Marked lexer
 * @param isInline - When true, uses inline tokenization (no block elements)
 * @param links - Optional reference-definition map (marked's `tokens.links`,
 *   keyed by normalized label) to seed the lexer with before lexing, so a
 *   fragment of a larger document resolves reference-style links against
 *   definitions that live elsewhere. The map is copied, never mutated.
 * @returns Cleaned token array with HTML tokens properly nested
 *
 * @example
 * ```typescript
 * import { lexAndClean } from './parse-and-cache.js'
 *
 * const tokens = lexAndClean('# Hello **world**', { gfm: true }, false)
 * const cited = lexAndClean('See [ref].', { gfm: true }, false, {
 *     ref: { href: '/x', title: null }
 * })
 * ```
 *
 * @internal
 */
export const lexAndClean = (
    source: string,
    options: SvelteMarkdownOptions,
    isInline: boolean,
    links?: TokensList['links'],
    provenance?: ProvenanceCollector,
    baseOffset = 0
): Token[] => {
    // Shallow-copy: marked's Lexer writes its default tokenizer back onto the
    // options object it receives. Passing the caller's object directly would
    // pollute component-held options, and IncrementalParser reads
    // `options.tokenizer` to decide whether the tail window is safe — a
    // polluted object silently disables it on every parser rebuild
    // (resetStream, streamId change).
    const lexer = new Lexer({ ...options })
    if (links) {
        // Null-prototype copy, like marked's own map: labels such as
        // `constructor` must not resolve through Object.prototype.
        lexer.tokens.links = Object.assign(Object.create(null), links)
    }
    const trace = provenance
        ? traceLexer(lexer, source, isInline, provenance, baseOffset, !!options.tokenizer)
        : undefined
    let cleaned: Token[]
    try {
        let parsedTokens: Token[]
        try {
            parsedTokens = isInline ? lexer.inlineTokens(source) : lexer.lex(source)
        } finally {
            trace?.release()
        }
        trace?.resolve()
        // Cap nesting before the tokens reach the recursive renderer: input
        // nested a few dozen levels deep would overflow the stack on mount.
        cleaned = clampNestingDepth(
            shrinkHtmlTokens(parsedTokens, provenance),
            resolveMaxNestingDepth(options.maxNestingDepth),
            isInline,
            provenance
        )
    } catch (error) {
        // Thousands of nesting levels overflow the stack inside marked's own
        // recursive lexer, before any cap can apply. Show the source as plain
        // text rather than throwing out of the component. Every other error
        // still propagates.
        if (!isStackOverflow(error)) throw error
        cleaned = plainTextTokens(source, isInline)
    }
    if (provenance) provenance.capture(cleaned)
    return cleaned
}

/**
 * Parses markdown source with caching (synchronous path).
 * Checks cache first, parses on miss, stores result, and returns tokens.
 *
 * @param source - Raw markdown string to parse
 * @param options - Svelte markdown parser options
 * @param isInline - Whether to parse as inline markdown (no block elements)
 * @returns Cleaned and cached token array
 *
 * @example
 * ```typescript
 * import { parseAndCacheTokens } from './parse-and-cache.js'
 *
 * // Parse markdown with caching
 * const tokens = parseAndCacheTokens('# Hello World', { gfm: true }, false)
 *
 * // Second call with same input returns cached result (<1ms)
 * const cachedTokens = parseAndCacheTokens('# Hello World', { gfm: true }, false)
 * ```
 */
export const parseAndCacheTokens = (
    source: string,
    options: SvelteMarkdownOptions,
    isInline: boolean
): Token[] | TokensList => {
    // Check cache first - avoids expensive parsing
    const cached = tokenCache.getTokens(source, options)
    if (cached) {
        return cached
    }

    // Cache miss - parse and store
    const cleanedTokens = lexAndClean(source, options, isInline)

    if (typeof options.walkTokens === 'function') {
        for (const token of cleanedTokens) {
            // Sync parsing cannot await walkTokens; async callbacks use parseAndCacheTokensAsync.
            void options.walkTokens(token)
        }
    }

    // Cache the cleaned tokens for next time
    tokenCache.setTokens(source, options, cleanedTokens)

    return cleanedTokens
}

/**
 * Parses markdown source with caching (async path).
 * Uses Marked's recursive walkTokens with Promise.all to properly
 * handle async walkTokens callbacks (e.g. marked-code-format).
 *
 * @param source - Raw markdown string to parse
 * @param options - Svelte markdown parser options
 * @param isInline - Whether to parse as inline markdown (no block elements)
 * @returns Promise resolving to cleaned and cached token array
 *
 * @example
 * ```typescript
 * import { parseAndCacheTokensAsync } from './parse-and-cache.js'
 *
 * const tokens = await parseAndCacheTokensAsync('# Hello', opts, false)
 * ```
 */
export const parseAndCacheTokensAsync = async (
    source: string,
    options: SvelteMarkdownOptions,
    isInline: boolean
): Promise<Token[] | TokensList> => {
    // Check cache first - avoids expensive parsing
    const cached = tokenCache.getTokens(source, options)
    if (cached) {
        return cached
    }

    // Cache miss - parse and store
    const cleanedTokens = lexAndClean(source, options, isInline)

    if (typeof options.walkTokens === 'function') {
        // Use Marked's recursive walkTokens which handles tables, lists,
        // nested tokens, and extension childTokens. Await all returned
        // promises so async walkTokens callbacks complete before caching.
        const marked = new Marked()
        marked.defaults = { ...marked.defaults, ...options }
        const results = marked.walkTokens(cleanedTokens, options.walkTokens)
        // trunk-ignore(eslint/@typescript-eslint/await-thenable): Marked types hide async walkTokens returns.
        await Promise.all(results)
    }

    // Cache the cleaned tokens for next time
    tokenCache.setTokens(source, options, cleanedTokens)

    return cleanedTokens
}
