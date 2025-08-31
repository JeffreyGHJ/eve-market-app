#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Build-time script to process EVE SDE YAML files
 * Generates optimized JSON files for critical datasets
 */

const fs = require("fs");
const path = require("path");
const yaml = require("js-yaml");

const SDE_PATH = "./EVE SDE/";
const OUTPUT_PATH = "./public/data/";

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_PATH)) {
  fs.mkdirSync(OUTPUT_PATH, { recursive: true });
}

/**
 * Process stations data - create lookup maps
 */
function processStations() {
  console.log("🏗️  Processing stations...");

  const stationsPath = path.join(SDE_PATH, "bsd/staStations.yaml");
  const stationsData = yaml.load(fs.readFileSync(stationsPath, "utf8"));

  // Create optimized lookup structures
  const stationLookup = {};
  const regionStations = {};
  const systemStations = {};

  stationsData.forEach((station) => {
    // Station ID lookup
    stationLookup[station.stationID] = {
      id: station.stationID,
      name: station.stationName,
      system: station.solarSystemID,
      region: station.regionID,
      security: station.security,
      coords: { x: station.x, y: station.y, z: station.z },
    };

    // Group by region
    if (!regionStations[station.regionID]) {
      regionStations[station.regionID] = [];
    }
    regionStations[station.regionID].push(station.stationID);

    // Group by system
    if (!systemStations[station.solarSystemID]) {
      systemStations[station.solarSystemID] = [];
    }
    systemStations[station.solarSystemID].push(station.stationID);
  });

  // Write optimized files
  fs.writeFileSync(
    path.join(OUTPUT_PATH, "stations.json"),
    JSON.stringify(stationLookup, null, 2)
  );

  fs.writeFileSync(
    path.join(OUTPUT_PATH, "stations-by-region.json"),
    JSON.stringify(regionStations, null, 2)
  );

  fs.writeFileSync(
    path.join(OUTPUT_PATH, "stations-by-system.json"),
    JSON.stringify(systemStations, null, 2)
  );

  console.log(`✅ Processed ${Object.keys(stationLookup).length} stations`);
}

/**
 * Process type IDs for fast lookups
 */
function processTypes() {
  console.log("🎯 Processing types...");

  const typesPath = path.join(SDE_PATH, "fsd/types.yaml");
  const typesData = yaml.load(fs.readFileSync(typesPath, "utf8"));

  const typeNames = {};
  const marketableTypes = {};
  const typesByMarketGroup = {};

  Object.entries(typesData).forEach(([typeId, typeData]) => {
    typeNames[typeId] = typeData.name?.en || `Type ${typeId}`;

    if (typeData.marketGroupID) {
      const marketGroupId = typeData.marketGroupID;

      marketableTypes[typeId] = {
        name: typeData.name?.en,
        marketGroup: marketGroupId,
        published: typeData.published,
      };

      // Group types by market group ID
      if (!typesByMarketGroup[marketGroupId]) {
        typesByMarketGroup[marketGroupId] = [];
      }

      typesByMarketGroup[marketGroupId].push({
        typeId: parseInt(typeId),
        name: typeData.name?.en || `Type ${typeId}`,
        published: typeData.published || false,
        volume: typeData.volume || null,
        mass: typeData.mass || null,
        capacity: typeData.capacity || null,
        description: typeData.description || null,
      });
    }
  });

  // Sort types within each market group by name
  Object.keys(typesByMarketGroup).forEach((groupId) => {
    typesByMarketGroup[groupId].sort((a, b) => a.name.localeCompare(b.name));
  });

  fs.writeFileSync(
    path.join(OUTPUT_PATH, "type-names.json"),
    JSON.stringify(typeNames, null, 2)
  );

  fs.writeFileSync(
    path.join(OUTPUT_PATH, "marketable-types.json"),
    JSON.stringify(marketableTypes, null, 2)
  );

  fs.writeFileSync(
    path.join(OUTPUT_PATH, "types-by-market-group.json"),
    JSON.stringify(typesByMarketGroup, null, 2)
  );

  console.log(`✅ Processed ${Object.keys(typeNames).length} types`);
  console.log(
    `✅ Created ${
      Object.keys(typesByMarketGroup).length
    } market group type collections`
  );
}

/**
 * Process market groups for hierarchical browsing
 */
function processMarketGroups() {
  console.log("🏪 Processing market groups...");

  const marketGroupsPath = path.join(SDE_PATH, "fsd/marketGroups.yaml");
  const marketGroupsData = yaml.load(fs.readFileSync(marketGroupsPath, "utf8"));

  const marketGroups = {};
  const rootGroups = [];
  const groupsByParent = {};

  Object.entries(marketGroupsData).forEach(([groupId, groupData]) => {
    const processedGroup = {
      groupId: parseInt(groupId),
      name:
        groupData.nameID?.en ||
        groupData.descriptionID?.en ||
        `Group ${groupId}`,
      description: groupData.descriptionID?.en || null,
      parentGroupId: groupData.parentGroupID || null,
      iconId: groupData.iconID || null,
      hasTypes: Boolean(groupData.types && groupData.types.length > 0),
    };

    marketGroups[groupId] = processedGroup;

    // Track root groups (no parent)
    if (!processedGroup.parentGroupId) {
      rootGroups.push(processedGroup);
    }

    // Build parent-to-children mapping
    const parentId = processedGroup.parentGroupId || "root";
    if (!groupsByParent[parentId]) {
      groupsByParent[parentId] = [];
    }
    groupsByParent[parentId].push(processedGroup);
  });

  // Sort root groups by name
  rootGroups.sort((a, b) => a.name.localeCompare(b.name));

  // Sort children for each parent
  Object.keys(groupsByParent).forEach((parentId) => {
    groupsByParent[parentId].sort((a, b) => a.name.localeCompare(b.name));
  });

  fs.writeFileSync(
    path.join(OUTPUT_PATH, "market-groups-by-parent.json"),
    JSON.stringify(groupsByParent, null, 2)
  );

  console.log(`✅ Processed ${Object.keys(marketGroups).length} market groups`);
  console.log(`✅ Found ${rootGroups.length} root market groups`);
}

/**
 * Process universe categories for hierarchical browsing
 */
function processUniverseCategories() {
  console.log("🌌 Processing universe categories...");

  const categoriesPath = path.join(SDE_PATH, "fsd/categories.yaml");
  const categoriesData = yaml.load(fs.readFileSync(categoriesPath, "utf8"));

  const categories = [];

  Object.entries(categoriesData).forEach(([categoryId, categoryData]) => {
    categories.push({
      categoryId: parseInt(categoryId),
      name: categoryData.name?.en || `Category ${categoryId}`,
      published: categoryData.published || false,
    });
  });

  // Sort categories by name
  categories.sort((a, b) => a.name.localeCompare(b.name));

  fs.writeFileSync(
    path.join(OUTPUT_PATH, "universe-categories.json"),
    JSON.stringify(categories, null, 2)
  );

  console.log(`✅ Processed ${categories.length} universe categories`);
}

/**
 * Process universe groups for hierarchical browsing
 */
function processUniverseGroups() {
  console.log("🔭 Processing universe groups...");

  const groupsPath = path.join(SDE_PATH, "fsd/groups.yaml");
  const groupsData = yaml.load(fs.readFileSync(groupsPath, "utf8"));

  const groups = [];
  const groupsByCategory = {};

  Object.entries(groupsData).forEach(([groupId, groupData]) => {
    const group = {
      groupId: parseInt(groupId),
      name: groupData.name?.en || `Group ${groupId}`,
      categoryId: groupData.categoryID || null,
      published: groupData.published || false,
    };

    groups.push(group);

    // Group by category
    const categoryId = group.categoryId;
    if (categoryId !== null) {
      if (!groupsByCategory[categoryId]) {
        groupsByCategory[categoryId] = [];
      }
      groupsByCategory[categoryId].push(group);
    }
  });

  // Sort groups within each category by name
  Object.keys(groupsByCategory).forEach((categoryId) => {
    groupsByCategory[categoryId].sort((a, b) => a.name.localeCompare(b.name));
  });

  fs.writeFileSync(
    path.join(OUTPUT_PATH, "universe-groups.json"),
    JSON.stringify(groups, null, 2)
  );

  fs.writeFileSync(
    path.join(OUTPUT_PATH, "universe-groups-by-category.json"),
    JSON.stringify(groupsByCategory, null, 2)
  );

  console.log(`✅ Processed ${groups.length} universe groups`);
  console.log(
    `✅ Created groups for ${Object.keys(groupsByCategory).length} categories`
  );
}

// Run processors
try {
  processStations();
  processTypes();
  processMarketGroups();
  processUniverseCategories();
  processUniverseGroups();
  console.log("🎉 SDE processing complete!");
} catch (error) {
  console.error("❌ Error processing SDE:", error);
  process.exit(1);
}
