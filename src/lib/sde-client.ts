/**
 * Client-side utilities for working with EVE SDE data
 * Uses lazy loading and caching for optimal performance
 */

// All data loaded on-demand from public/data/
// No build-time imports to keep main bundle small

// Cached datasets for performance
let stationsData: any = null;
let typeNamesData: any = null;
let marketGroupsByParentData: any = null;
// eslint-disable-next-line @typescript-eslint/no-unused-vars, prefer-const
let regionsData: any = null; // Will be used for future region functionality
let universeCategoriesData: any = null;
let universeGroupsByCategoryData: any = null;

/**
 * Get type name by ID (with lazy loading)
 */
export async function getTypeName(typeId: number): Promise<string> {
  if (!typeNamesData) {
    const response = await fetch("/data/type-names.json");
    typeNamesData = await response.json();
  }
  return typeNamesData[typeId] || `Unknown Type ${typeId}`;
}

/**
 * Get all type names (for search/autocomplete)
 */
export async function getAllTypeNames() {
  if (!typeNamesData) {
    const response = await fetch("/data/type-names.json");
    typeNamesData = await response.json();
  }
  return typeNamesData;
}

/**
 * Lazy load stations data
 */
export async function getStationsData() {
  if (!stationsData) {
    const response = await fetch("/data/stations.json");
    stationsData = await response.json();
  }
  return stationsData;
}

/**
 * Search stations by name (client-side for instant results)
 */
export async function searchStations(query: string, limit = 20) {
  const stations = await getStationsData();
  const normalizedQuery = query.toLowerCase();

  return Object.values(stations)
    .filter((station: any) =>
      station.name.toLowerCase().includes(normalizedQuery)
    )
    .slice(0, limit);
}

/**
 * Get stations by region (uses pre-built index)
 */
export async function getStationsByRegion(regionId: number) {
  const response = await fetch("/data/stations-by-region.json");
  const regionMap = await response.json();
  const stationIds = regionMap[regionId] || [];

  const stations = await getStationsData();
  return stationIds.map((id: number) => stations[id]).filter(Boolean);
}

/**
 * Search EVE items by name (client-side)
 */
export async function searchItems(query: string, limit = 20) {
  const typeNames = await getAllTypeNames();
  const marketableTypes = await getMarketableTypes();
  const normalizedQuery = query.toLowerCase();

  return Object.entries(typeNames)
    .filter(([typeId, name]) => {
      // Only include marketable items
      if (!marketableTypes[typeId]) return false;
      return (name as string).toLowerCase().includes(normalizedQuery);
    })
    .slice(0, limit)
    .map(([typeId, name]) => ({
      typeId: parseInt(typeId),
      name: name as string,
      marketGroup: marketableTypes[typeId].marketGroup,
    }));
}

/**
 * Get marketable types data
 */
export async function getMarketableTypes() {
  const response = await fetch("/data/marketable-types.json");
  return response.json();
}

/**
 * Get all market groups data organized by parent (lazy loaded)
 */
export async function getMarketGroupsByParent() {
  if (!marketGroupsByParentData) {
    const response = await fetch("/data/market-groups-by-parent.json");
    marketGroupsByParentData = await response.json();
  }
  return marketGroupsByParentData;
}

/**
 * Get root market groups (no parent)
 */
export async function getRootMarketGroups() {
  const groupsByParent = await getMarketGroupsByParent();
  return groupsByParent.root || [];
}

/**
 * Get child market groups for a given parent ID
 */
export async function getChildMarketGroups(parentId: number) {
  const groupsByParent = await getMarketGroupsByParent();
  return groupsByParent[parentId] || [];
}

/**
 * Get market group by ID (searches through all groups in hierarchy)
 */
export async function getMarketGroupById(groupId: number) {
  const groupsByParent = await getMarketGroupsByParent();

  // Search through all parent groups to find the one with matching ID
  for (const parentKey in groupsByParent) {
    const groups = groupsByParent[parentKey];
    const foundGroup = groups.find((group: any) => group.groupId === groupId);
    if (foundGroup) {
      return foundGroup;
    }
  }
  return null;
}

/**
 * Search market groups by name
 */
export async function searchMarketGroups(query: string, limit = 20) {
  const groupsByParent = await getMarketGroupsByParent();
  const normalizedQuery = query.toLowerCase();
  const results: any[] = [];

  // Search through all groups in all parent categories
  for (const parentKey in groupsByParent) {
    const groups = groupsByParent[parentKey];
    const matchingGroups = groups.filter((group: any) =>
      group.name.toLowerCase().includes(normalizedQuery)
    );
    results.push(...matchingGroups);
  }

  return results.slice(0, limit);
}

/**
 * Get types for a specific market group
 */
export async function getTypesByMarketGroup(marketGroupId: number) {
  try {
    const response = await fetch("/data/types-by-market-group.json");
    const typesByGroup = await response.json();
    return typesByGroup[marketGroupId] || [];
  } catch (error) {
    console.error("Error fetching types by market group:", error);
    return [];
  }
}

/**
 * Get complete content for a market group (both children and types)
 */
export async function getGroupContent(groupId: number | null) {
  try {
    const [childGroups, types] = await Promise.all([
      groupId ? getChildMarketGroups(groupId) : getRootMarketGroups(),
      groupId ? getTypesByMarketGroup(groupId) : [],
    ]);

    return {
      groups: childGroups,
      types: types,
      hasChildren: childGroups.length > 0,
      hasTypes: types.length > 0,
    };
  } catch (error) {
    console.error("Error fetching group content:", error);
    return {
      groups: [],
      types: [],
      hasChildren: false,
      hasTypes: false,
    };
  }
}

/**
 * Check if a group has child groups
 */
export async function hasChildGroups(groupId: number) {
  const children = await getChildMarketGroups(groupId);
  return children.length > 0;
}

/**
 * Check if a group has types (items)
 */
export async function hasTypes(groupId: number) {
  const types = await getTypesByMarketGroup(groupId);
  return types.length > 0;
}

/**
 * Get all universe categories (lazy loaded)
 */
export async function getUniverseCategories() {
  if (!universeCategoriesData) {
    const response = await fetch("/data/universe-categories.json");
    universeCategoriesData = await response.json();
  }
  return universeCategoriesData;
}

/**
 * Get universe groups organized by category (lazy loaded)
 */
export async function getUniverseGroupsByCategory() {
  if (!universeGroupsByCategoryData) {
    const response = await fetch("/data/universe-groups-by-category.json");
    universeGroupsByCategoryData = await response.json();
  }
  return universeGroupsByCategoryData;
}

/**
 * Get universe groups for a specific category
 */
export async function getUniverseGroupsForCategory(categoryId: number) {
  const groupsByCategory = await getUniverseGroupsByCategory();
  return groupsByCategory[categoryId] || [];
}
