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
