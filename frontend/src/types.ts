export interface User {
    uuid: string;
    name: string;
    isAdmin: boolean;
    avatar?: string | null;
}

export interface Session {
    user: User | null;
    oauth: {
        google?: boolean;
        facebook?: boolean;
    };
    firstVisit: boolean;
    csrfToken: string;
}

export interface Feed {
    uuid: string;
    name: string;
    url: string;
    color: string;
    source?: string;
    category?: string | null;
    categoryUuid?: string | null;
    httpErrorStatus?: number | null;
    httpErrorMessage?: string | null;
    lastItemAt?: string | null;
}

export interface Category {
    uuid: string;
    name: string;
}

export interface FeedItem {
    uuid: string;
    url: string;
    title: string;
    description?: string | null;
    feedName?: string | null;
}

export interface FeedPreview {
    items: FeedItem[];
}

export interface ChecklistItem {
    uuid: string;
    item: string;
    checked: boolean;
}

export interface WeatherForecast {
    location: string;
    currentTemp: number;
    currentWeather: string;
    days: Array<{
        dayOffset: number;
        weather: string;
        tempMax: number;
        tempMin: number;
    }>;
}

export interface Subscription {
    uuid: string;
    feed: Feed;
    color: string;
    autoPin: boolean;
}

export interface SettingsResponse {
    subscriptions: Subscription[];
    availableFeeds: Feed[];
    categories: Category[];
    preferences: {
        weather_location?: string;
        google_calendar?: string;
    };
}

export interface AdminUser extends User {
    email: string;
    lastLogin: string | null;
}

export interface AdminResponse {
    users: AdminUser[];
    errors: Array<{
        type: string;
        updatedAt: string;
        message: string;
        occurrences: number;
        feed: string | null;
    }>;
}

export interface Note {
    uuid: string | null;
    name: string;
    content: string;
    position: number;
}

export interface DashboardFeed extends Feed {
    source: string;
    itemCount: number;
}

export interface DashboardResponse {
    notes: Note[];
    todos: ChecklistItem[];
    feeds: DashboardFeed[];
    weather: WeatherForecast | null;
}

export interface DashboardStatistics {
    totals: {
        items: number;
        unread: number;
        opened: number;
        pinned: number;
    };
    categories: Array<{ name: string; count: number }>;
    daily: Array<{ date: string; count: number }>;
    topFeeds: Array<{ name: string; count: number }>;
    topFeeds7Days: Array<{ name: string; count: number }>;
}

export interface ReaderFeedItem extends FeedItem {
    color: string;
    createdAt: string;
    pinned: boolean;
    tagUuid?: string | null;
}

export interface ReaderTag {
    uuid: string;
    name: string;
    color: string;
    count: number;
}

export interface FeedItemsPage {
    items: ReaderFeedItem[];
    pinnedItems?: ReaderFeedItem[];
    pinnedCount?: number;
    nextPage: number | null;
}

export interface ArticleSource {
    html: string;
    url: string;
    mainImage?: string | null;
    siteName?: string | null;
}
