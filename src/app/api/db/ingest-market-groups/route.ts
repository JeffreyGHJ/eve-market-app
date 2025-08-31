import { NextResponse } from "next/server";
import * as yaml from "js-yaml";
import * as fs from "fs";
import * as path from "path";
import { getMarketItemGroupsCollection } from "@/lib/mongodb";

export async function POST() {
  try {
    console.log("🚀 Starting market groups YAML ingestion...");

    // Read the YAML file
    const yamlPath = path.join(
      process.cwd(),
      "EVE SDE",
      "fsd",
      "marketGroups.yaml"
    );
    console.log(`📖 Reading YAML file from: ${yamlPath}`);

    if (!fs.existsSync(yamlPath)) {
      throw new Error(`YAML file not found at: ${yamlPath}`);
    }

    const yamlContent = fs.readFileSync(yamlPath, "utf8");
    const marketGroups = yaml.load(yamlContent) as Record<string, any>;

    console.log(
      `📊 Loaded ${Object.keys(marketGroups).length} market groups from YAML`
    );

    // Prepare documents for MongoDB
    const documents = [];
    for (const [groupId, groupData] of Object.entries(marketGroups)) {
      const document = {
        groupId: parseInt(groupId, 10),
        name: groupData.nameID || {},
        description: groupData.descriptionID || {},
        iconId: groupData.iconID !== undefined ? groupData.iconID : null,
        hasTypes: groupData.hasTypes || false,
        parentGroupId:
          groupData.parentGroupID !== undefined
            ? groupData.parentGroupID
            : null,
      };
      documents.push(document);
    }

    console.log(`📝 Prepared ${documents.length} documents for insertion`);

    // Save backup to temp file
    const backupPath = "temp_market_groups_yaml_backup.json";
    fs.writeFileSync(backupPath, JSON.stringify(documents, null, 2));
    console.log(`💾 Backup saved to: ${backupPath}`);

    // Connect to MongoDB and insert documents
    console.log("🔌 Connecting to MongoDB...");
    const collection = await getMarketItemGroupsCollection();

    // Clear existing data
    console.log("🗑️ Clearing existing market groups data...");
    await collection.deleteMany({});

    // Insert new data
    console.log("📥 Inserting market groups into MongoDB...");
    const result = await collection.insertMany(documents);

    console.log(
      `✅ Successfully inserted ${result.insertedCount} market groups`
    );

    // Get some sample data for response
    const sampleGroups = documents.slice(0, 3).map((doc) => ({
      groupId: doc.groupId,
      name: doc.name.en || "Unknown",
      parentGroupId: doc.parentGroupId,
      hasTypes: doc.hasTypes,
    }));

    // Count root groups (no parent)
    const rootGroups = documents.filter((doc) => doc.parentGroupId === null);
    console.log(`🌳 Found ${rootGroups.length} root market groups`);

    return NextResponse.json({
      success: true,
      message: "Market groups ingested successfully",
      stats: {
        totalGroups: documents.length,
        rootGroups: rootGroups.length,
        insertedCount: result.insertedCount,
      },
      sampleGroups,
      rootGroupSample: rootGroups.slice(0, 5).map((doc) => ({
        groupId: doc.groupId,
        name: doc.name.en || "Unknown",
      })),
    });
  } catch (error) {
    console.error("❌ Error ingesting market groups:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        details: error instanceof Error ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}
