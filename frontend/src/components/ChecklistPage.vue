<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { api, errorMessage } from '../api';
import type { ChecklistItem } from '../types';

const emit = defineEmits<{ navigate: [path: string] }>();
const items = ref<ChecklistItem[]>([]);
const todo = ref('');
const loading = ref(true);
const saving = ref(false);
const error = ref('');

async function load(): Promise<void> {
    loading.value = true;
    error.value = '';

    try {
        const response = await api<{ items: ChecklistItem[] }>('/api/checklist');
        items.value = response.items;
    } catch (exception: unknown) {
        error.value = errorMessage(exception);
    } finally {
        loading.value = false;
    }
}

async function addTodo(): Promise<void> {
    if (todo.value.trim().length < 3 || saving.value) return;

    saving.value = true;
    error.value = '';

    try {
        const result = await api<{ item: ChecklistItem }>('/api/checklist', {
            method: 'POST',
            body: { item: todo.value.trim() },
        });
        items.value.unshift(result.item);
        todo.value = '';
    } catch (exception: unknown) {
        error.value = errorMessage(exception);
    } finally {
        saving.value = false;
    }
}

async function toggleTodo(item: ChecklistItem): Promise<void> {
    try {
        const result = await api<{ item: ChecklistItem }>(`/api/checklist/${item.uuid}`, { method: 'PATCH' });
        Object.assign(item, result.item);
    } catch (exception: unknown) {
        error.value = errorMessage(exception);
    }
}

onMounted(() => { void load(); });
</script>

<template>
    <section class="utility-page">
        <header class="page-header">
            <button class="back-button light" @click="emit('navigate', '/')">← Back</button>
            <h1>Todo</h1>
            <span></span>
        </header>

        <div class="utility-content card">
            <form class="utility-add-form" @submit.prevent="addTodo">
                <label>
                    New todo
                    <input v-model="todo" minlength="3" maxlength="255" placeholder="What do you need to remember?" autofocus>
                </label>
                <button class="primary" :disabled="saving || todo.trim().length < 3">Add</button>
            </form>

            <p v-if="error" class="alert error" role="alert">{{ error }}</p>
            <p v-if="loading" class="muted">Loading…</p>

            <div v-else class="checklist-page-list">
                <label v-for="item in items" :key="item.uuid" class="checklist-page-row">
                    <input :checked="item.checked" type="checkbox" @change="toggleTodo(item)">
                    <span :class="{ done: item.checked }">{{ item.item }}</span>
                </label>
                <p v-if="items.length === 0" class="muted">No todos yet.</p>
            </div>
        </div>
    </section>
</template>
