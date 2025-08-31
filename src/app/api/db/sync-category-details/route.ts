import { NextResponse } from "next/server";
import { writeFile } from "fs/promises";
import { join } from "path";
import { getCategoryDetailsCollection, testConnection } from "@/lib/mongodb";

export async function POST() {
  try {
    console.log("🚀 Starting category details bulk sync process...");

    // Step 1: Test database connection
    console.log("🔌 Testing MongoDB connection...");
    const isConnected = await testConnection();
    if (!isConnected) {
      return NextResponse.json(
        { error: "Failed to connect to MongoDB" },
        { status: 500 }
      );
    }

    // Step 2: Get the list of category IDs from our existing categories collection
    console.log("📋 Getting category IDs from existing data...");
    // We'll use the known category IDs from our previous sync
    const categoryIds = [
      0, 24, 1, 25, 49, 2, 26, 3, 4, 5, 29, 53, 6, 30, 54, 2118, 7, 2143, 8, 32,
      9, 350001, 10, 34, 11, 35, 59, 2100, 14, 39, 63, 87, 16, 40, 17, 41, 65,
      18, 42, 66, 43, 91, 2107, 20, 22, 46, 23,
    ];

    console.log(
      `📊 Found ${categoryIds.length} categories to fetch details for`
    );

    // Step 3: Fetch details for each category
    console.log("📡 Fetching category details from ESI...");
    const categoryDetails = [];
    const errors = [];
    const timestamp = new Date().toISOString();

    for (const categoryId of categoryIds) {
      try {
        console.log(`  📥 Fetching category ${categoryId}...`);

        const response = await fetch(
          `https://esi.evetech.net/universe/categories/${categoryId}`,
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
          categoryDetails.push({
            _id: data.category_id,
            name: data.name,
            published: data.published,
            groups: data.groups,
            fetched_at: timestamp,
            source: `esi.evetech.net/universe/categories/${categoryId}`,
            cache_info: {
              etag: response.headers.get("ETag"),
              last_modified: response.headers.get("Last-Modified"),
              cache_control: response.headers.get("Cache-Control"),
            },
          });
          console.log(
            `    ✅ ${data.name} (${data.groups?.length || 0} groups)`
          );
        } else {
          errors.push({
            category_id: categoryId,
            status: response.status,
            error: response.statusText,
          });
          console.log(
            `    ❌ Category ${categoryId}: ${response.status} ${response.statusText}`
          );
        }

        // Small delay to be respectful to ESI
        await new Promise((resolve) => setTimeout(resolve, 100));
      } catch (error) {
        errors.push({
          category_id: categoryId,
          error: error instanceof Error ? error.message : "Unknown error",
        });
        console.log(`    💥 Category ${categoryId}: ${error}`);
      }
    }

    console.log(
      `📊 Successfully fetched ${categoryDetails.length} category details`
    );
    if (errors.length > 0) {
      console.log(`⚠️  ${errors.length} errors occurred`);
    }

    // Step 4: Save to temporary file (backup)
    console.log("💾 Saving data to temporary file...");
    const backupData = {
      fetched_at: timestamp,
      total_categories: categoryDetails.length,
      category_details: categoryDetails,
      errors: errors,
    };
    const tempFilePath = join(
      process.cwd(),
      "temp_category_details_backup.json"
    );
    await writeFile(tempFilePath, JSON.stringify(backupData, null, 2));
    console.log(`✅ Backup saved to: ${tempFilePath}`);

    // Step 5: Insert/Update in MongoDB
    console.log("🗃️  Inserting category details into MongoDB...");
    const collection = await getCategoryDetailsCollection();

    // Clear existing data and insert new data
    await collection.deleteMany({});
    console.log("🧹 Cleared existing category details");

    if (categoryDetails.length > 0) {
      const result = await collection.insertMany(categoryDetails);
      console.log(`✨ Inserted ${result.insertedCount} category details`);

      // Step 6: Verify the data
      console.log("🔍 Verifying inserted data...");
      const verifyCount = await collection.countDocuments();
      console.log(`✅ Verification: Found ${verifyCount} category documents`);

      // Log some sample data
      const sampleCategories = await collection.find({}).limit(5).toArray();
      console.log("📋 Sample categories:");
      sampleCategories.forEach((cat) => {
        console.log(
          `  - ${cat.name} (ID: ${cat._id}, Groups: ${cat.groups?.length || 0})`
        );
      });
    }

    // Log final statistics
    console.log("📊 Sync Summary:");
    console.log(`  - Categories processed: ${categoryIds.length}`);
    console.log(`  - Successful fetches: ${categoryDetails.length}`);
    console.log(`  - Errors: ${errors.length}`);
    console.log(`  - Database documents: ${categoryDetails.length}`);
    console.log(`  - Backup file: ${tempFilePath}`);
    console.log(`  - Timestamp: ${timestamp}`);

    return NextResponse.json({
      success: true,
      total_processed: categoryIds.length,
      successful_fetches: categoryDetails.length,
      errors_count: errors.length,
      database_inserted: categoryDetails.length,
      backup_file: tempFilePath,
      timestamp: timestamp,
      errors: errors,
      sample_categories: categoryDetails.slice(0, 5).map((cat) => ({
        id: cat._id,
        name: cat.name,
        groups_count: cat.groups?.length || 0,
      })),
    });
  } catch (error) {
    console.error("💥 Error during category details sync:", error);
    return NextResponse.json(
      {
        error: "Internal server error during category details sync",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
