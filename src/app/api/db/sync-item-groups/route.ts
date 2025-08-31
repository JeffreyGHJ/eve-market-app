import { NextResponse } from "next/server";
import { writeFile } from "fs/promises";
import { join } from "path";
import { getItemGroupsCollection, testConnection } from "@/lib/mongodb";

export async function POST() {
  try {
    console.log("🚀 Starting item groups sync process...");

    // Step 1: Test database connection
    console.log("🔌 Testing MongoDB connection...");
    const isConnected = await testConnection();
    if (!isConnected) {
      return NextResponse.json(
        { error: "Failed to connect to MongoDB" },
        { status: 500 }
      );
    }

    // Step 2: Fetch both pages of group IDs from ESI
    console.log("📡 Fetching item groups from ESI...");
    const allGroupIds = [];
    let totalPages = 0;
    const timestamp = new Date().toISOString();

    // Fetch page 1
    console.log("  📥 Fetching page 1...");
    const page1Response = await fetch(
      "https://esi.evetech.net/universe/groups?page=1",
      {
        method: "GET",
        headers: {
          "X-Compatibility-Date": "2020-01-01",
          "Accept-Language": "en",
          "X-Tenant": "tranquility",
          Accept: "application/json",
          "User-Agent": "eve-market-app/1.0.0",
        },
      }
    );

    if (!page1Response.ok) {
      console.error(
        "❌ Failed to fetch page 1:",
        page1Response.status,
        page1Response.statusText
      );
      return NextResponse.json(
        {
          error: "Failed to fetch page 1 of groups",
          status: page1Response.status,
        },
        { status: page1Response.status }
      );
    }

    const page1Data = await page1Response.json();
    totalPages = parseInt(page1Response.headers.get("X-Pages") || "1", 10);
    allGroupIds.push(...page1Data);
    console.log(
      `    ✅ Page 1: ${page1Data.length} groups, Total pages: ${totalPages}`
    );

    // Fetch page 2 if it exists
    if (totalPages > 1) {
      console.log("  📥 Fetching page 2...");
      const page2Response = await fetch(
        "https://esi.evetech.net/universe/groups?page=2",
        {
          method: "GET",
          headers: {
            "X-Compatibility-Date": "2020-01-01",
            "Accept-Language": "en",
            "X-Tenant": "tranquility",
            Accept: "application/json",
            "User-Agent": "eve-market-app/1.0.0",
          },
        }
      );

      if (page2Response.ok) {
        const page2Data = await page2Response.json();
        allGroupIds.push(...page2Data);
        console.log(`    ✅ Page 2: ${page2Data.length} groups`);
      } else {
        console.error(
          "❌ Failed to fetch page 2:",
          page2Response.status,
          page2Response.statusText
        );
      }
    }

    console.log(`📊 Total groups fetched: ${allGroupIds.length}`);

    // Step 3: Prepare data for MongoDB
    const dbDocument = {
      fetched_at: timestamp,
      source: "esi.evetech.net/universe/groups",
      total_pages: totalPages,
      total_groups: allGroupIds.length,
      group_ids: allGroupIds,
      cache_info: {
        etag: page1Response.headers.get("ETag"),
        last_modified: page1Response.headers.get("Last-Modified"),
        cache_control: page1Response.headers.get("Cache-Control"),
      },
    };

    // Step 4: Save to temporary file (backup)
    console.log("💾 Saving data to temporary file...");
    const tempFilePath = join(process.cwd(), "temp_item_groups_backup.json");
    await writeFile(tempFilePath, JSON.stringify(dbDocument, null, 2));
    console.log(`✅ Backup saved to: ${tempFilePath}`);

    // Step 5: Insert/Update in MongoDB
    console.log("🗃️  Inserting item groups into MongoDB...");
    const collection = await getItemGroupsCollection();

    // Check if we already have groups data
    const existingDoc = await collection.findOne({});

    let result;
    if (existingDoc) {
      // Update existing document
      result = await collection.replaceOne(
        { _id: existingDoc._id },
        dbDocument
      );
      console.log(
        `🔄 Updated existing document. Modified: ${result.modifiedCount}`
      );
    } else {
      // Insert new document
      result = await collection.insertOne(dbDocument);
      console.log(`✨ Inserted new document with ID: ${result.insertedId}`);
    }

    // Step 6: Verify the data
    console.log("🔍 Verifying inserted data...");
    const verifyDoc = await collection.findOne({});
    console.log(
      `✅ Verification: Found document with ${verifyDoc?.total_groups} groups`
    );

    // Log statistics
    const sortedGroups = [...allGroupIds].sort((a, b) => a - b);
    console.log("📊 Sync Summary:");
    console.log(`  - Total pages fetched: ${totalPages}`);
    console.log(`  - Groups fetched: ${allGroupIds.length}`);
    console.log(`  - Smallest group ID: ${Math.min(...allGroupIds)}`);
    console.log(`  - Largest group ID: ${Math.max(...allGroupIds)}`);
    console.log(`  - First 10 groups: ${sortedGroups.slice(0, 10).join(", ")}`);
    console.log(`  - Database operation: ${existingDoc ? "UPDATE" : "INSERT"}`);
    console.log(`  - Backup file: ${tempFilePath}`);
    console.log(`  - Timestamp: ${timestamp}`);

    return NextResponse.json({
      success: true,
      operation: existingDoc ? "update" : "insert",
      total_pages: totalPages,
      total_groups: allGroupIds.length,
      database_result: result,
      backup_file: tempFilePath,
      timestamp: timestamp,
      verification: {
        document_exists: !!verifyDoc,
        groups_count: verifyDoc?.total_groups || 0,
      },
      statistics: {
        min_group_id: Math.min(...allGroupIds),
        max_group_id: Math.max(...allGroupIds),
        sample_ids: sortedGroups.slice(0, 10),
      },
    });
  } catch (error) {
    console.error("💥 Error during item groups sync:", error);
    return NextResponse.json(
      {
        error: "Internal server error during sync",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
