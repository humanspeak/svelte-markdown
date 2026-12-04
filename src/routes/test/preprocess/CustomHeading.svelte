<script lang="ts">
    const {
        depth,
        raw,
        children
    }: {
        depth: number
        raw: string
        children?: import('svelte').Snippet
    } = $props()
</script>

<div data-testid="custom-heading" data-depth={depth} data-raw={raw}>
    {@render children?.()}
</div>
