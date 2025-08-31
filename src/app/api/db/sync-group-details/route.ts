import { NextResponse } from "next/server";
import { writeFile } from "fs/promises";
import { join } from "path";
import {
  getItemGroupsCollection,
  getItemGroupDetailsCollection,
  testConnection,
} from "@/lib/mongodb";

/**
 * BULK GROUP DETAILS SYNC SCRIPT
 *
 * ⚠️  WARNING: This script will make ~2000+ API calls to ESI
 *
 * Strategy:
 * - Fetches group IDs from our existing item_groups collection
 * - Makes one API call per group to get detailed information
 * - Uses safe delays (200ms between requests) to avoid IP bans
 * - Processes in batches with progress logging
 * - Estimated runtime: 6-8 minutes for ~2000 groups
 *
 * DO NOT RUN THIS WITHOUT CAREFUL CONSIDERATION!
 * ESI has rate limits and could temporarily ban your IP.
 */

export async function POST() {
  try {
    console.log("🚀 Starting GROUP DETAILS bulk sync process...");
    console.log("⚠️  WARNING: This will make ~2000+ API calls!");

    // Step 1: Test database connection
    console.log("🔌 Testing MongoDB connection...");
    const isConnected = await testConnection();
    if (!isConnected) {
      return NextResponse.json(
        { error: "Failed to connect to MongoDB" },
        { status: 500 }
      );
    }

    // Step 2: Get group IDs from our existing collection
    console.log("📋 Getting group IDs from database...");
    const groupsCollection = await getItemGroupsCollection();
    const groupsDoc = await groupsCollection.findOne({});

    if (!groupsDoc || !groupsDoc.group_ids) {
      return NextResponse.json(
        { error: "No group IDs found. Please run sync-item-groups first." },
        { status: 400 }
      );
    }

    const groupIds = groupsDoc.group_ids;
    console.log(`📊 Found ${groupIds.length} groups to fetch details for`);

    // Step 3: Fetch details for each group with safe delays
    console.log("📡 Starting group details fetching...");
    console.log(
      `⏱️  Estimated time: ${Math.ceil((groupIds.length * 0.2) / 60)} minutes`
    );

    const groupDetails = [];
    const errors = [];
    const timestamp = new Date().toISOString();
    const batchSize = 50; // Log progress every 50 groups

    for (let i = 0; i < groupIds.length; i++) {
      const groupId = groupIds[i];

      try {
        // Progress logging
        if (i % batchSize === 0) {
          const progress = ((i / groupIds.length) * 100).toFixed(1);
          console.log(
            `  📊 Progress: ${i}/${groupIds.length} (${progress}%) - Fetching group ${groupId}...`
          );
        }

        const response = await fetch(
          `https://esi.evetech.net/universe/groups/${groupId}`,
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

        if (response.ok) {
          const data = await response.json();
          groupDetails.push({
            _id: data.group_id,
            name: data.name,
            category_id: data.category_id,
            published: data.published,
            types: data.types,
            types_count: data.types ? data.types.length : 0,
            fetched_at: timestamp,
            source: `esi.evetech.net/universe/groups/${groupId}`,
            cache_info: {
              etag: response.headers.get("ETag"),
              last_modified: response.headers.get("Last-Modified"),
              cache_control: response.headers.get("Cache-Control"),
            },
          });

          // Log interesting groups
          if (data.name && data.types && data.types.length > 100) {
            console.log(
              `    🌟 Large group: ${data.name} (${data.types.length} items)`
            );
          }
        } else {
          errors.push({
            group_id: groupId,
            status: response.status,
            error: response.statusText,
          });

          if (response.status === 429) {
            console.log("    ⚠️  Rate limit hit! Extending delay...");
            await new Promise((resolve) => setTimeout(resolve, 2000)); // 2 second delay for rate limits
          } else {
            console.log(
              `    ❌ Group ${groupId}: ${response.status} ${response.statusText}`
            );
          }
        }

        // CRITICAL: Delay between requests to avoid IP ban
        // 200ms = 5 requests per second (very conservative)
        await new Promise((resolve) => setTimeout(resolve, 200));

        // Extra delay every 100 requests to be extra safe
        if ((i + 1) % 100 === 0) {
          console.log(`    😴 Extra cooldown after 100 requests...`);
          await new Promise((resolve) => setTimeout(resolve, 2000));
        }
      } catch (error) {
        errors.push({
          group_id: groupId,
          error: error instanceof Error ? error.message : "Unknown error",
        });
        console.log(`    💥 Group ${groupId}: ${error}`);
      }
    }

    console.log(`📊 Sync completed!`);
    console.log(`  ✅ Successfully fetched: ${groupDetails.length} groups`);
    console.log(`  ❌ Errors: ${errors.length} groups`);

    // Step 4: Save to temporary file (backup)
    console.log("💾 Saving data to temporary file...");
    const backupData = {
      fetched_at: timestamp,
      total_groups_attempted: groupIds.length,
      successful_fetches: groupDetails.length,
      errors_count: errors.length,
      group_details: groupDetails,
      errors: errors,
    };
    const tempFilePath = join(process.cwd(), "temp_group_details_backup.json");
    await writeFile(tempFilePath, JSON.stringify(backupData, null, 2));
    console.log(`✅ Backup saved to: ${tempFilePath}`);

    // Step 5: Insert into MongoDB
    console.log("🗃️  Inserting group details into MongoDB...");
    const detailsCollection = await getItemGroupDetailsCollection();

    // Clear existing data and insert new data
    await detailsCollection.deleteMany({});
    console.log("🧹 Cleared existing group details");

    if (groupDetails.length > 0) {
      const result = await detailsCollection.insertMany(groupDetails);
      console.log(`✨ Inserted ${result.insertedCount} group details`);

      // Step 6: Verify the data
      console.log("🔍 Verifying inserted data...");
      const verifyCount = await detailsCollection.countDocuments();
      console.log(`✅ Verification: Found ${verifyCount} group documents`);

      // Log some interesting statistics
      const publishedGroups = groupDetails.filter((g) => g.published);
      const totalItems = groupDetails.reduce(
        (sum, g) => sum + (g.types_count || 0),
        0
      );
      const largestGroup = groupDetails.reduce(
        (max, g) => ((g.types_count || 0) > (max.types_count || 0) ? g : max),
        groupDetails[0]
      );

      console.log("📊 Data Statistics:");
      console.log(`  - Published groups: ${publishedGroups.length}`);
      console.log(
        `  - Total items across all groups: ${totalItems.toLocaleString()}`
      );
      console.log(
        `  - Largest group: ${largestGroup?.name} (${largestGroup?.types_count} items)`
      );
      console.log(
        `  - Average items per group: ${Math.round(
          totalItems / groupDetails.length
        )}`
      );
    }

    // Log final summary
    console.log("📊 Final Sync Summary:");
    console.log(`  - Groups attempted: ${groupIds.length}`);
    console.log(`  - Successful fetches: ${groupDetails.length}`);
    console.log(`  - Failed fetches: ${errors.length}`);
    console.log(
      `  - Success rate: ${(
        (groupDetails.length / groupIds.length) *
        100
      ).toFixed(1)}%`
    );
    console.log(`  - Database documents: ${groupDetails.length}`);
    console.log(`  - Backup file: ${tempFilePath}`);
    console.log(
      `  - Total runtime: ${(
        (Date.now() - new Date(timestamp).getTime()) /
        1000 /
        60
      ).toFixed(1)} minutes`
    );

    return NextResponse.json({
      success: true,
      total_attempted: groupIds.length,
      successful_fetches: groupDetails.length,
      errors_count: errors.length,
      success_rate:
        ((groupDetails.length / groupIds.length) * 100).toFixed(1) + "%",
      database_inserted: groupDetails.length,
      backup_file: tempFilePath,
      timestamp: timestamp,
      statistics: {
        published_groups: groupDetails.filter((g) => g.published).length,
        total_items: groupDetails.reduce(
          (sum, g) => sum + (g.types_count || 0),
          0
        ),
        average_items_per_group: Math.round(
          groupDetails.reduce((sum, g) => sum + (g.types_count || 0), 0) /
            groupDetails.length
        ),
      },
      sample_groups: groupDetails.slice(0, 5).map((g) => ({
        id: g._id,
        name: g.name,
        category_id: g.category_id,
        items_count: g.types_count,
      })),
      errors: errors.slice(0, 10), // Only return first 10 errors to avoid huge responses
    });
  } catch (error) {
    console.error("💥 Error during group details sync:", error);
    return NextResponse.json(
      {
        error: "Internal server error during group details sync",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
