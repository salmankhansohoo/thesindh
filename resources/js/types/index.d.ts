import { LucideIcon } from 'lucide-react';
import type { Config } from 'ziggy-js';

export interface Auth {
    user: User;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    href: string;
    icon?: LucideIcon | null;
    isActive?: boolean;
    isVisible?: boolean;
    children?: NavItem[];
    badge?: number | string; // Badge count or text
}

export interface PageSeoProps {
  title?: string;
  description?: string;
  keywords?: string;
  image?: string;
  type?: string;
  url?: string;
  author?: string;
  published_at?: string;
  modified_at?: string;
  schema?: string;
  robots?: string;
  breadcrumbs?: { name: string; url: string }[];
}

export interface FrontendSettings {
  fonts: {
    default_font_family: string;
    body_font_family: string;
    heading_font_family: string;
    language?: {
      default_font_family: string;
      body_font_family: string;
      heading_font_family: string;
    };
  };
  appearance: {
    site_name: string;
    site_description: string;
    site_logo: string;
    site_favicon: string;
    primary_color: string;
    secondary_color: string;
    accent_color: string;
    dark_mode_enabled: boolean;
    auto_dark_mode: boolean;
  };
  seo: {
    default_meta_title: string;
    default_meta_description: string;
    default_meta_keywords: string;
    google_analytics_id: string;
    facebook_pixel_id: string;
  };
  social: {
    facebook_url: string;
    twitter_url: string;
    instagram_url: string;
    linkedin_url: string;
    youtube_url: string;
  };
  contact: {
    contact_email: string;
    contact_phone: string;
    contact_address: string;
  };
  urls: {
    blog_url_pattern: string;
    page_url_structure: string;
    post_url_structure: string;
  };
}

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    ziggy: Config & { location: string };
    sidebarOpen: boolean;
    languages: Language[];
    currentLanguage?: Language;
    translations?: Record<string, any>;
    frontendSettings?: FrontendSettings;
    unreadChatCount?: number;
    [key: string]: unknown;
}

export interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown; // This allows for additional properties...
}

export interface MediaFolder {
    id: number;
    name: string;
    parent_id: number | null;
    user_id: number;
    path: string | null;
    created_at: string;
    updated_at: string;
    children?: MediaFolder[]; // Optional: for nested structures
    // Add any other relevant fields from your MediaFolder model
}

export interface Language {
    id: number;
    name: string;
    native_name: string;
    code: string;
    locale: string;
    flag_emoji?: string;
    flag_icon?: string;
    flag?: string; // For the emoji flag display
    display_mode?: 'flag' | 'code' | 'title' | 'flag_code' | 'flag_title';
    is_rtl: boolean;
    is_active: boolean;
    is_default: boolean;
    is_admin_active: boolean;
    is_frontend_active: boolean;
    is_admin_default: boolean;
    is_frontend_default: boolean;
    sort_order: number;
    direction: 'ltr' | 'rtl';
    css_class: string;
    flag_display: string;
    frontend_font_family?: string;
    frontend_body_font_family?: string;
    frontend_heading_font_family?: string;
    frontend_links_font_family?: string;
    created_at: string;
    updated_at: string;
    meta?: Record<string, unknown>;
    metadata?: {
        native_name?: string;
        [key: string]: unknown;
    };
}

export interface TranslatableContent {
    id: number;
    translatable_type: string;
    translatable_id: number;
    language_id: number;
    field: string;
    value: string;
    created_at: string;
    updated_at: string;
    language?: Language;
}

export interface TranslationProgress {
    total_items: number;
    translated_items: number;
    completion_percentage: number;
    missing_translations: string[];
}

export interface ModelTranslation {
    model_type: string;
    model_id: number;
    languages: {
        [languageCode: string]: {
            fields: {
                [fieldName: string]: string | null;
            };
            completion_percentage: number;
        };
    };
}

export interface PageBuilderBlock {
    id: string;
    type: string;
    content: any;
    settings?: any;
    children?: PageBuilderBlock[];
}

export interface PageBuilderData {
    id: number;
    content_type: string;
    content_id: number;
    title: string;
    slug: string;
    content: PageBuilderBlock[];
    settings: any;
    status: string;
    created_at: string;
    updated_at: string;
    created_by?: number;
    updated_by?: number;
}
