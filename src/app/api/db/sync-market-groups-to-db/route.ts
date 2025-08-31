import { NextResponse } from "next/server";
import { readFile } from "fs/promises";
import { join } from "path";
import { getItemGroupsCollection, testConnection } from "@/lib/mongodb";

export async function POST() {
  try {
    console.log("🚀 Starting market groups sync to MongoDB...");

    // Step 1: Test database connection
    console.log("🔌 Testing MongoDB connection...");
    const isConnected = await testConnection();
    if (!isConnected) {
      return NextResponse.json(
        { error: "Failed to connect to MongoDB" },
        { status: 500 }
      );
    }

    // Step 2: Read market groups data from temp file
    console.log("📂 Reading market groups from temp file...");
    const tempFilePath = join(
      process.cwd(),
      "temp_market_groups_comparison.json"
    );

    let marketData;
    try {
      const fileContent = await readFile(tempFilePath, "utf8");
      marketData = JSON.parse(fileContent);
    } catch (error) {
      console.error("❌ Failed to read temp file:", error);
      return NextResponse.json(
        {
          error:
            "Failed to read market groups temp file. Please run save-market-groups first.",
        },
        { status: 400 }
      );
    }

    const marketGroupIds = marketData.market_group_ids;
    const timestamp = new Date().toISOString();

    console.log(`📊 Found ${marketGroupIds.length} market groups in temp file`);

    // Step 3: Prepare data for MongoDB
    const dbDocument = {
      fetched_at: timestamp,
      source: "esi.evetech.net/markets/groups",
      data_source: "market_groups",
      total_groups: marketGroupIds.length,
      group_ids: marketGroupIds,
      sorted_group_ids: [...marketGroupIds].sort((a, b) => a - b),
      statistics: {
        min_group_id: Math.min(...marketGroupIds),
        max_group_id: Math.max(...marketGroupIds),
        total_count: marketGroupIds.length,
      },
      original_fetch_time: marketData.fetched_at,
    };

    // Step 4: Insert into MongoDB
    console.log("🗃️  Inserting market groups into MongoDB...");
    const collection = await getItemGroupsCollection();

    // Since user confirmed collection is already dropped, we can insert directly
    const result = await collection.insertOne(dbDocument);
    console.log(`✨ Inserted new document with ID: ${result.insertedId}`);

    // Step 5: Verify the data
    console.log("🔍 Verifying inserted data...");
    const verifyDoc = await collection.findOne({});
    console.log(
      `✅ Verification: Found document with ${verifyDoc?.total_groups} groups`
    );

    // Log statistics
    const sortedGroups = dbDocument.sorted_group_ids;
    console.log("📊 Market Groups Sync Summary:");
    console.log(`  - Groups inserted: ${marketGroupIds.length}`);
    console.log(`  - Data source: Markets endpoint (marketable items only)`);
    console.log(`  - Smallest group ID: ${dbDocument.statistics.min_group_id}`);
    console.log(`  - Largest group ID: ${dbDocument.statistics.max_group_id}`);
    console.log(`  - First 10 groups: ${sortedGroups.slice(0, 10).join(", ")}`);
    console.log(`  - Last 10 groups: ${sortedGroups.slice(-10).join(", ")}`);
    console.log(`  - Database operation: INSERT`);
    console.log(`  - MongoDB document ID: ${result.insertedId}`);
    console.log(`  - Timestamp: ${timestamp}`);

    return NextResponse.json({
      success: true,
      operation: "insert",
      data_source: "market_groups",
      total_groups: marketGroupIds.length,
      database_result: {
        acknowledged: result.acknowledged,
        insertedId: result.insertedId,
      },
      timestamp: timestamp,
      verification: {
        document_exists: !!verifyDoc,
        groups_count: verifyDoc?.total_groups || 0,
      },
      statistics: dbDocument.statistics,
      sample_data: {
        first_10: sortedGroups.slice(0, 10),
        last_10: sortedGroups.slice(-10),
      },
    });
  } catch (error) {
    console.error("💥 Error during market groups sync:", error);
    return NextResponse.json(
      {
        error: "Internal server error during market groups sync",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
