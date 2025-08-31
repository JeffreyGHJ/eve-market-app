import { NextResponse } from "next/server";
import { writeFile } from "fs/promises";
import { join } from "path";
import { getItemGroupDetailsCollection, testConnection } from "@/lib/mongodb";

export async function POST() {
  try {
    console.log("🚀 Starting Ship category group details sync...");

    // Step 1: Test database connection
    console.log("🔌 Testing MongoDB connection...");
    const isConnected = await testConnection();
    if (!isConnected) {
      return NextResponse.json(
        { error: "Failed to connect to MongoDB" },
        { status: 500 }
      );
    }

    // Step 2: Ship category group IDs (from category 6 "Ship")
    const shipGroupIds = [
      25, 26, 27, 28, 29, 30, 31, 237, 324, 358, 380, 381, 419, 420, 463, 485,
      513, 540, 541, 543, 547, 659, 830, 831, 832, 833, 834, 883, 893, 894, 898,
      900, 902, 906, 941, 963, 1022, 1201, 1202, 1283, 1305, 1527, 1534, 1538,
      1972, 2001, 4594,
    ];

    console.log(
      `📊 Processing ${shipGroupIds.length} ship groups in batches of 5`
    );
    console.log(
      `⏱️  Estimated time: ${Math.ceil(
        (shipGroupIds.length / 5) * 0.5
      )} seconds`
    );

    const groupDetails = [];
    const errors = [];
    const timestamp = new Date().toISOString();
    const batchSize = 5;

    // Step 3: Process groups in batches of 5 with 500ms delays
    for (let i = 0; i < shipGroupIds.length; i += batchSize) {
      const batch = shipGroupIds.slice(i, i + batchSize);
      const batchNum = Math.floor(i / batchSize) + 1;
      const totalBatches = Math.ceil(shipGroupIds.length / batchSize);

      console.log(
        `🔄 Processing batch ${batchNum}/${totalBatches}: groups [${batch.join(
          ", "
        )}]`
      );

      // Process each group in the current batch
      for (const groupId of batch) {
        try {
          console.log(`  📥 Fetching group ${groupId}...`);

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

          // Check ESI error limit headers
          const errorLimitRemain = response.headers.get(
            "X-ESI-Error-Limit-Remain"
          );
          const errorLimitReset = response.headers.get(
            "X-ESI-Error-Limit-Reset"
          );

          if (errorLimitRemain && parseInt(errorLimitRemain) < 10) {
            console.log(
              `⚠️  ESI Error limit warning: ${errorLimitRemain} errors remaining`
            );
            if (errorLimitReset) {
              console.log(`   Reset in ${errorLimitReset} seconds`);
            }
          }

          if (response.ok) {
            const data = await response.json();
            groupDetails.push({
              _id: data.group_id,
              name: data.name,
              group_id: data.group_id,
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
                content_language: response.headers.get("Content-Language"),
                expires: response.headers.get("Expires"),
              },
              esi_headers: {
                error_limit_remain: errorLimitRemain,
                error_limit_reset: errorLimitReset,
              },
            });

            console.log(
              `    ✅ ${data.name} (${
                data.types?.length || 0
              } items, published: ${data.published})`
            );
          } else {
            // Handle specific error codes according to ESI rules
            if (response.status === 520) {
              console.log(
                `    ⚠️  Rate limit (520) hit for group ${groupId} - extending delay`
              );
              await new Promise((resolve) => setTimeout(resolve, 5000)); // 5 second delay for 520 errors
            } else if (response.status === 429) {
              console.log(
                `    ⚠️  Too Many Requests (429) for group ${groupId} - extending delay`
              );
              await new Promise((resolve) => setTimeout(resolve, 3000)); // 3 second delay for 429
            }

            errors.push({
              group_id: groupId,
              status: response.status,
              error: response.statusText,
              error_limit_remain: errorLimitRemain,
              error_limit_reset: errorLimitReset,
            });
            console.log(
              `    ❌ Group ${groupId}: ${response.status} ${
                response.statusText
              } (Errors remaining: ${errorLimitRemain || "unknown"})`
            );

            // If we're getting close to error limit, slow down significantly
            if (errorLimitRemain && parseInt(errorLimitRemain) < 5) {
              console.log(
                `    🛑 ESI error limit critical - extending delay to 2 seconds`
              );
              await new Promise((resolve) => setTimeout(resolve, 2000));
            }
          }

          // 500ms delay between each request
          await new Promise((resolve) => setTimeout(resolve, 500));
        } catch (error) {
          errors.push({
            group_id: groupId,
            error: error instanceof Error ? error.message : "Unknown error",
          });
          console.log(`    💥 Group ${groupId}: ${error}`);
        }
      }

      // Extra delay between batches
      if (i + batchSize < shipGroupIds.length) {
        console.log(
          `    😴 Batch ${batchNum} complete, waiting before next batch...`
        );
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }

    console.log(`📊 Ship groups sync completed!`);
    console.log(`  ✅ Successfully fetched: ${groupDetails.length} groups`);
    console.log(`  ❌ Errors: ${errors.length} groups`);

    // Step 4: Save to temporary file (backup)
    console.log("💾 Saving ship group details to temporary file...");
    const backupData = {
      fetched_at: timestamp,
      category: "Ship",
      category_id: 6,
      total_groups_attempted: shipGroupIds.length,
      successful_fetches: groupDetails.length,
      errors_count: errors.length,
      group_details: groupDetails,
      errors: errors,
    };
    const tempFilePath = join(
      process.cwd(),
      "temp_ship_group_details_backup.json"
    );
    await writeFile(tempFilePath, JSON.stringify(backupData, null, 2));
    console.log(`✅ Backup saved to: ${tempFilePath}`);

    // Step 5: Insert into MongoDB
    if (groupDetails.length > 0) {
      console.log("🗃️  Inserting ship group details into MongoDB...");
      const collection = await getItemGroupDetailsCollection();

      const result = await collection.insertMany(groupDetails);
      console.log(`✨ Inserted ${result.insertedCount} ship group details`);

      // Step 6: Verify the data
      console.log("🔍 Verifying inserted data...");
      const verifyCount = await collection.countDocuments({ category_id: 6 });
      console.log(`✅ Verification: Found ${verifyCount} ship group documents`);

      // Check for published vs unpublished groups
      const publishedCount = await collection.countDocuments({
        category_id: 6,
        published: true,
      });
      console.log(`📖 Published ship groups: ${publishedCount}/${verifyCount}`);

      // Log some interesting statistics
      const totalShipTypes = groupDetails.reduce(
        (sum, g) => sum + (g.types_count || 0),
        0
      );
      const largestShipGroup = groupDetails.reduce(
        (max, g) => ((g.types_count || 0) > (max.types_count || 0) ? g : max),
        groupDetails[0]
      );

      console.log("📊 Ship Category Statistics:");
      console.log(`  - Ship groups processed: ${groupDetails.length}`);
      console.log(`  - Total ship types: ${totalShipTypes.toLocaleString()}`);
      console.log(
        `  - Largest ship group: ${largestShipGroup?.name} (${largestShipGroup?.types_count} ships)`
      );
      console.log(
        `  - Average ships per group: ${Math.round(
          totalShipTypes / groupDetails.length
        )}`
      );

      // Show some sample ship groups
      console.log("🚢 Sample Ship Groups:");
      groupDetails.slice(0, 5).forEach((group) => {
        console.log(`  - ${group.name}: ${group.types_count} ships`);
      });
    }

    // Log final summary
    console.log("📊 Final Ship Sync Summary:");
    console.log(`  - Ship groups attempted: ${shipGroupIds.length}`);
    console.log(`  - Successful fetches: ${groupDetails.length}`);
    console.log(`  - Failed fetches: ${errors.length}`);
    console.log(
      `  - Success rate: ${(
        (groupDetails.length / shipGroupIds.length) *
        100
      ).toFixed(1)}%`
    );
    console.log(`  - Database documents: ${groupDetails.length}`);
    console.log(`  - Backup file: ${tempFilePath}`);
    console.log(`  - Category: Ship (ID: 6)`);

    return NextResponse.json({
      success: true,
      category: "Ship",
      category_id: 6,
      total_attempted: shipGroupIds.length,
      successful_fetches: groupDetails.length,
      errors_count: errors.length,
      success_rate:
        ((groupDetails.length / shipGroupIds.length) * 100).toFixed(1) + "%",
      database_inserted: groupDetails.length,
      backup_file: tempFilePath,
      timestamp: timestamp,
      statistics: {
        total_ship_types: groupDetails.reduce(
          (sum, g) => sum + (g.types_count || 0),
          0
        ),
        average_ships_per_group: Math.round(
          groupDetails.reduce((sum, g) => sum + (g.types_count || 0), 0) /
            groupDetails.length
        ),
        largest_group:
          groupDetails.length > 0
            ? {
                name: groupDetails.reduce(
                  (max, g) =>
                    (g.types_count || 0) > (max.types_count || 0) ? g : max,
                  groupDetails[0]
                ).name,
                ship_count: groupDetails.reduce(
                  (max, g) =>
                    (g.types_count || 0) > (max.types_count || 0) ? g : max,
                  groupDetails[0]
                ).types_count,
              }
            : null,
      },
      sample_groups: groupDetails.slice(0, 5).map((g) => ({
        id: g._id,
        name: g.name,
        group_id: g.group_id,
        category_id: g.category_id,
        ship_count: g.types_count,
        published: g.published,
      })),
      errors: errors.slice(0, 10), // Only return first 10 errors
    });
  } catch (error) {
    console.error("💥 Error during ship group details sync:", error);
    return NextResponse.json(
      {
        error: "Internal server error during ship group details sync",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
