class ContentTypeService {
  private static instance: ContentTypeService;
  private contentTypes: Array<{
    id: number;
    name: string;
    api_id: string;
    singular_name: string;
    plural_name: string;
    kind: string;
    icon?: string;
    order: number;
    is_api_enabled: boolean;
    supports_categories: boolean;
    supports_tags: boolean;
  }> = [];

  private constructor() {}

  public static getInstance(): ContentTypeService {
    if (!ContentTypeService.instance) {
      ContentTypeService.instance = new ContentTypeService();
    }
    return ContentTypeService.instance;
  }

  public async loadContentTypes(): Promise<void> {
    try {
      const url = route('admin.content-types.navigation');
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
        credentials: 'same-origin',
      });

      if (response.ok) {
        const result = await response.json();
        if (result.data && Array.isArray(result.data)) {
          // Sort by order first, then by name for consistent ordering
          this.contentTypes = result.data.sort((a: any, b: any) => {
            const orderA = a.order || 0;
            const orderB = b.order || 0;
            if (orderA !== orderB) {
              return orderA - orderB;
            }
            return (a.name || '').localeCompare(b.name || '');
          });
        }
      } else {
        console.warn('Failed to load content types:', response.status, response.statusText);
      }
    } catch (error) {
      console.error('Failed to load content types:', error);
    }
  }

  public getContentTypes(): Array<{
    id: number;
    name: string;
    api_id: string;
    singular_name: string;
    plural_name: string;
    kind: string;
    icon?: string;
    order: number;
    is_api_enabled: boolean;
    supports_categories: boolean;
    supports_tags: boolean;
  }> {
    return this.contentTypes;
  }
}

// Utility to refresh content type navigation and notify listeners
export async function refreshContentTypeNavigation() {
  await ContentTypeService.getInstance().loadContentTypes();
  window.dispatchEvent(new Event('contentTypeNavigationRefresh'));
}

export default ContentTypeService.getInstance();
