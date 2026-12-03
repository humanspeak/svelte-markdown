<script lang="ts">
    const { href, children }: { href: string; children?: import('svelte').Snippet } = $props()
</script>

<a data-testid="custom-link" {href} rel="external">{@render children?.()}</a>
