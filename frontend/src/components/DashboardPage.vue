<script setup lang="ts">
import Dashboard from './Dashboard.vue';

const emit = defineEmits<{ navigate: [path: string] }>();

function selectFeed(source: string): void {
    emit('navigate', `/feed/${source}`);
}
</script>

<template>
    <section class="utility-page dashboard-page">
        <header class="page-header">
            <button class="back-button light" @click="emit('navigate', '/')">← FeedNews</button>
            <h1>Dashboard</h1>
            <span></span>
        </header>
        <Dashboard @select-feed="selectFeed" />
    </section>
</template>
