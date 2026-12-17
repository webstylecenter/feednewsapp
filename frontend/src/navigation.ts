export function openFeed(source: string): void {
    const path = `/feed/${encodeURIComponent(source)}`;

    if (window.location.pathname !== path) {
        window.history.pushState({}, '', path);
    }

    window.dispatchEvent(new PopStateEvent('popstate'));
}
