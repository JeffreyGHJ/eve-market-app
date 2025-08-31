/**
 * Centralized type definitions for EVE Market Browser
 * All interfaces and types used across the application
 */

// Universe category and group interfaces
export interface Category {
  categoryId: number;
  name: string;
  published: boolean;
}

export interface Group {
  groupId: number;
  name: string;
  categoryId: number;
  published: boolean;
}

// Market group interfaces
export interface MarketGroup {
  groupId: number;
  name: string;
  description: string | null;
  parentGroupId: number | null;
  hasTypes: boolean;
  iconId: number | null;
}

// EVE item/type interfaces
export interface EVEItem {
  typeId: number;
  name: string;
  marketGroup?: number;
  published?: boolean;
}

export interface EVEType {
  typeId: number;
  name: string;
  published: boolean;
  volume: number | null;
  mass: number | null;
  capacity: number | null;
  description: {
    en?: string;
    de?: string;
    fr?: string;
    ja?: string;
    ru?: string;
    zh?: string;
    ko?: string;
    es?: string;
  } | null;
}

export interface EVEStation {
  id: number;
  name: string;
  system: number;
  region: number;
  security: number;
  coords: {
    x: number;
    y: number;
    z: number;
  };
}

// API response interfaces
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface CategoriesApiResponse extends ApiResponse<Category[]> {
  categories: Category[];
  total: number;
}

export interface GroupsApiResponse extends ApiResponse<Group[]> {
  groups: Group[];
  categoryName: string;
  total: number;
}

export interface MarketGroupsApiResponse extends ApiResponse<MarketGroup[]> {
  rootGroups: MarketGroup[];
  total: number;
}

export interface ChildMarketGroupsApiResponse
  extends ApiResponse<MarketGroup[]> {
  groups: MarketGroup[];
  parentName: string;
  total: number;
}

// Navigation and hierarchy interfaces
export interface NavigationBreadcrumb {
  groupId: number;
  name: string;
  level: number;
}

export interface GroupContent {
  groups: MarketGroup[];
  types: EVEType[];
  hasChildren: boolean;
  hasTypes: boolean;
}

// Component prop interfaces
export interface MarketCategoriesTabProps {
  navigationStack: NavigationBreadcrumb[];
  leftPanelContent: GroupContent;
  rightPanelContent: GroupContent;
  selectedItem: MarketGroup | EVEType | null;
  loading: boolean;
  onItemSelect: (
    item: MarketGroup | EVEType,
    fromPanel: "left" | "right"
  ) => void;
  onNavigateBack: () => void;
  onNavigateHome: () => void;
  onBreadcrumbClick: (targetLevel: number) => void;
}

export interface UniverseCategoriesTabProps {
  categories: Category[];
  loading: boolean;
  handleCategorySelect: (category: Category) => void;
  selectedCategory: Category | null;
  groups: Group[];
  groupsLoading: boolean;
}

// Market price interfaces
export interface MarketPrice {
  adjusted_price: number;
  average_price: number;
  type_id: number;
}

export interface MarketPricesResponse {
  prices: MarketPrice[];
  lastUpdated: number; // timestamp
  etag?: string;
}

// Search and utility interfaces
export interface SearchResult {
  id: number;
  name: string;
  type: "station" | "item" | "group" | "category";
  data: any;
}

export interface SearchOptions {
  limit?: number;
  includeUnpublished?: boolean;
  marketableOnly?: boolean;
}
