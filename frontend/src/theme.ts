export type Theme = 'light' | 'dark';

const storageKey = 'feednews.theme';

function storedTheme(): Theme | null {
    const theme = window.localStorage.getItem(storageKey);

    return theme === 'light' || theme === 'dark' ? theme : null;
}

export function applyTheme(): void {
    const theme = storedTheme();
    if (theme !== null) {
        document.documentElement.dataset.theme = theme;
        return;
    }

    delete document.documentElement.dataset.theme;
}

export function getTheme(): Theme {
    const theme = storedTheme();
    if (theme !== null) {
        return theme;
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function toggleTheme(): Theme {
    const theme = getTheme() === 'dark' ? 'light' : 'dark';
    window.localStorage.setItem(storageKey, theme);
    document.documentElement.dataset.theme = theme;

    return theme;
}
