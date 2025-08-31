import { NextResponse } from "next/server";
import { writeFile } from "fs/promises";
import { join } from "path";
import { getCategoriesCollection, testConnection } from "@/lib/mongodb";

export async function POST() {
  try {
    console.log("🚀 Starting categories sync process...");

    // Step 1: Test database connection
    console.log("🔌 Testing MongoDB connection...");
    const isConnected = await testConnection();
    if (!isConnected) {
      return NextResponse.json(
        { error: "Failed to connect to MongoDB" },
        { status: 500 }
      );
    }

    // Step 2: Fetch categories from ESI
    console.log("📡 Fetching categories from ESI...");
    const esiResponse = await fetch(
      "https://esi.evetech.net/universe/categories",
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

    if (!esiResponse.ok) {
      console.error(
        "❌ ESI API request failed:",
        esiResponse.status,
        esiResponse.statusText
      );
      return NextResponse.json(
        {
          error: "Failed to fetch categories from ESI",
          status: esiResponse.status,
        },
        { status: esiResponse.status }
      );
    }

    const categoriesData = await esiResponse.json();
    const timestamp = new Date().toISOString();

    // Prepare the data structure for MongoDB
    const dbDocument = {
      fetched_at: timestamp,
      source: "esi.evetech.net/universe/categories",
      total_categories: categoriesData.length,
      categories: categoriesData,
      cache_info: {
        etag: esiResponse.headers.get("ETag"),
        last_modified: esiResponse.headers.get("Last-Modified"),
        cache_control: esiResponse.headers.get("Cache-Control"),
      },
    };

    // Step 3: Save to temporary file (backup)
    console.log("💾 Saving data to temporary file...");
    const tempFilePath = join(process.cwd(), "temp_categories_backup.json");
    await writeFile(tempFilePath, JSON.stringify(dbDocument, null, 2));
    console.log(`✅ Backup saved to: ${tempFilePath}`);

    // Step 4: Insert/Update in MongoDB
    console.log("🗃️  Inserting data into MongoDB...");
    const collection = await getCategoriesCollection();

    // Check if we already have categories data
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

    // Step 5: Verify the data
    console.log("🔍 Verifying inserted data...");
    const verifyDoc = await collection.findOne({});
    console.log(
      `✅ Verification: Found document with ${verifyDoc?.total_categories} categories`
    );

    // Log statistics
    console.log("📊 Sync Summary:");
    console.log(`  - Categories fetched: ${categoriesData.length}`);
    console.log(`  - Database operation: ${existingDoc ? "UPDATE" : "INSERT"}`);
    console.log(`  - Backup file: ${tempFilePath}`);
    console.log(`  - Timestamp: ${timestamp}`);

    return NextResponse.json({
      success: true,
      operation: existingDoc ? "update" : "insert",
      total_categories: categoriesData.length,
      database_result: result,
      backup_file: tempFilePath,
      timestamp: timestamp,
      verification: {
        document_exists: !!verifyDoc,
        categories_count: verifyDoc?.total_categories || 0,
      },
    });
  } catch (error) {
    console.error("💥 Error during categories sync:", error);
    return NextResponse.json(
      {
        error: "Internal server error during sync",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
