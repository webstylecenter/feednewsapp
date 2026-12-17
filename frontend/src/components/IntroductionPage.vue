<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { api } from '../api';
import type { Category, Feed, User } from '../types';

defineProps<{ user: User }>();
const emit = defineEmits<{ finish: []; navigate: [path: string] }>();
const step = ref(0);
const settings = ref<{ availableFeeds: Feed[]; categories: Category[] }>({ availableFeeds: [], categories: [] });
const followed = ref<Set<string>>(new Set());

async function load(): Promise<void> {
    settings.value = await api<{ availableFeeds: Feed[]; categories: Category[] }>('/api/settings');
}

async function follow(feed: Feed): Promise<void> {
    if (followed.value.has(feed.uuid)) return;
    await api(`/api/settings/feeds/${feed.uuid}/follow`, { method: 'POST', body: { color: feed.color } });
    followed.value = new Set([...followed.value, feed.uuid]);
}

onMounted(() => { void load(); });
</script>

<template>
    <section class="intro-page">
        <div class="intro-card card">
            <template v-if="step === 0">
                <img src="/images/FeedNews-Logo.png" alt="FeedNews" class="intro-logo">
                <h1>Welcome, {{ user.name }}</h1>
                <p>FeedNews combines your news feeds, saved links, notes and todos in a focused reader.</p>
                <button class="primary" @click="step = 1">Choose feeds</button>
            </template>
            <template v-else-if="step === 1">
                <h1>Pick a starting set</h1>
                <p>You can add, remove and customise feeds later in settings.</p>
                <div class="intro-feeds">
                    <button v-for="feed in settings.availableFeeds" :key="feed.uuid" :class="{ selected: followed.has(feed.uuid) }" @click="follow(feed)">
                        <span class="feed-dot" :style="{ '--feed-color': feed.color }"></span>
                        <span><strong>{{ feed.name }}</strong><small>{{ feed.category || 'Feed' }}</small></span>
                        <span>{{ followed.has(feed.uuid) ? '✓' : '+' }}</span>
                    </button>
                </div>
                <div class="dialog-actions"><button class="secondary" @click="step = 0">Back</button><button class="primary" @click="step = 2">Continue</button></div>
            </template>
            <template v-else>
                <h1>Good to know</h1>
                <ul class="feature-list">
                    <li>Swipe an item right to pin it; swipe left to tag it.</li>
                    <li>Articles open in the built-in reader; YouTube links use the video player.</li>
                    <li>The dashboard contains notes, todos, weather and your feed overview.</li>
                    <li>Use the + button to save any page manually.</li>
                </ul>
                <div class="dialog-actions intro-final-actions">
                    <button class="primary" @click="emit('finish')">Start using FeedNews</button>
                </div>
            </template>
        </div>
    </section>
</template>
