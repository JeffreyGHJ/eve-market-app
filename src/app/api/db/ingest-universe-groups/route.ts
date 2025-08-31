import { NextResponse } from "next/server";
import * as yaml from "js-yaml";
import * as fs from "fs";
import * as path from "path";
import { getItemGroupsCollection } from "@/lib/mongodb";

export async function POST() {
  try {
    console.log("🚀 Starting universe groups YAML ingestion...");

    // Read the YAML file
    const yamlPath = path.join(process.cwd(), "EVE SDE", "fsd", "groups.yaml");
    console.log(`📖 Reading YAML file from: ${yamlPath}`);

    if (!fs.existsSync(yamlPath)) {
      throw new Error(`YAML file not found at: ${yamlPath}`);
    }

    const yamlContent = fs.readFileSync(yamlPath, "utf8");
    const groups = yaml.load(yamlContent) as Record<string, any>;

    console.log(
      `📊 Loaded ${Object.keys(groups).length} universe groups from YAML`
    );

    // Prepare documents for MongoDB
    const documents = [];
    for (const [groupId, groupData] of Object.entries(groups)) {
      const document = {
        groupId: parseInt(groupId, 10),
        name: groupData.name || {},
        categoryId:
          groupData.categoryID !== undefined ? groupData.categoryID : null,
        anchorable: groupData.anchorable || false,
        anchored: groupData.anchored || false,
        fittableNonSingleton: groupData.fittableNonSingleton || false,
        published: groupData.published || false,
        useBasePrice: groupData.useBasePrice || false,
      };
      documents.push(document);
    }

    console.log(`📝 Prepared ${documents.length} documents for insertion`);

    // Save backup to temp file
    const backupPath = "temp_universe_groups_yaml_backup.json";
    fs.writeFileSync(backupPath, JSON.stringify(documents, null, 2));
    console.log(`💾 Backup saved to: ${backupPath}`);

    // Connect to MongoDB and insert documents
    console.log("🔌 Connecting to MongoDB...");
    const collection = await getItemGroupsCollection();

    // Clear existing data
    console.log("🗑️ Clearing existing universe groups data...");
    await collection.deleteMany({});

    // Insert new data
    console.log("📥 Inserting universe groups into MongoDB...");
    const result = await collection.insertMany(documents);

    console.log(
      `✅ Successfully inserted ${result.insertedCount} universe groups`
    );

    // Get some sample data for response
    const sampleGroups = documents.slice(0, 3).map((doc) => ({
      groupId: doc.groupId,
      name: doc.name.en || "Unknown",
      categoryId: doc.categoryId,
      published: doc.published,
    }));

    // Count published groups
    const publishedGroups = documents.filter((doc) => doc.published === true);
    console.log(`📖 Found ${publishedGroups.length} published universe groups`);

    // Group by category
    const categoryStats = documents.reduce((acc, doc) => {
      const catId = doc.categoryId || "unknown";
      acc[catId] = (acc[catId] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return NextResponse.json({
      success: true,
      message: "Universe groups ingested successfully",
      stats: {
        totalGroups: documents.length,
        publishedGroups: publishedGroups.length,
        insertedCount: result.insertedCount,
        categoryCounts: Object.keys(categoryStats).length,
      },
      sampleGroups,
      categoryStats: Object.entries(categoryStats)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 10)
        .map(([catId, count]) => ({ categoryId: catId, groupCount: count })),
    });
  } catch (error) {
    console.error("❌ Error ingesting universe groups:", error);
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
