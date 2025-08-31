import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: { category_id: string } }
) {
  try {
    const categoryId = params.category_id;
    const categoryIdNum = parseInt(categoryId, 10);

    // Validate category_id parameter
    if (isNaN(categoryIdNum) || categoryIdNum < 0) {
      console.error("❌ Invalid category_id parameter:", categoryId);
      return NextResponse.json(
        { error: "Category ID must be a positive integer" },
        { status: 400 }
      );
    }

    console.log(
      `🚀 Fetching EVE category information for ID ${categoryIdNum}...`
    );

    const response = await fetch(
      `https://esi.evetech.net/universe/categories/${categoryIdNum}`,
      {
        method: "GET",
        headers: {
          "X-Compatibility-Date": "2020-01-01",
          "Accept-Language": "en",
          "X-Tenant": "tranquility",
          Accept: "application/json",
          "User-Agent": "eve-market-app/1.0.0",
        },
        // Cache for daily expiration (ESI expires daily at 11:05)
        // Using 24 hours cache
        next: { revalidate: 86400 }, // 24 hours in seconds
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        console.error(`❌ Category ID ${categoryIdNum} not found`);
        return NextResponse.json(
          { error: `Category ID ${categoryIdNum} not found` },
          { status: 404 }
        );
      }

      console.error(
        "❌ ESI API request failed:",
        response.status,
        response.statusText
      );
      return NextResponse.json(
        {
          error: "Failed to fetch category information",
          status: response.status,
        },
        { status: response.status }
      );
    }

    const data = await response.json();

    // Get response headers
    const cacheControl = response.headers.get("Cache-Control");
    const contentLanguage = response.headers.get("Content-Language");
    const etag = response.headers.get("ETag");
    const lastModified = response.headers.get("Last-Modified");

    // Log detailed information to console
    console.log("✅ Successfully fetched category information!");
    console.log("📊 Response Status:", response.status);
    console.log("🆔 Category ID:", data.category_id);
    console.log("📛 Category Name:", data.name);
    console.log("📖 Published:", data.published);
    console.log("👥 Number of Groups:", data.groups?.length || 0);
    console.log("🌐 Content-Language:", contentLanguage);
    console.log("🔄 Cache-Control:", cacheControl);
    console.log("🏷️  ETag:", etag);
    console.log("📅 Last-Modified:", lastModified);

    // Log sample groups if available
    if (data.groups && data.groups.length > 0) {
      console.log("📋 Sample group IDs (first 10):");
      console.log(data.groups.slice(0, 10));

      if (data.groups.length > 10) {
        console.log(`   ... and ${data.groups.length - 10} more groups`);
      }
    }

    // Log additional statistics
    console.log("📊 Category Statistics:");
    console.log(`  - Category is published: ${data.published ? "Yes" : "No"}`);
    console.log(`  - Total groups in category: ${data.groups?.length || 0}`);

    if (data.groups && data.groups.length > 0) {
      console.log(`  - Smallest group ID: ${Math.min(...data.groups)}`);
      console.log(`  - Largest group ID: ${Math.max(...data.groups)}`);
    }

    return NextResponse.json({
      success: true,
      category_id: data.category_id,
      data: data,
      fetched_at: new Date().toISOString(),
      summary: {
        category_id: data.category_id,
        name: data.name,
        published: data.published,
        total_groups: data.groups?.length || 0,
        language: contentLanguage || "en",
      },
    });
  } catch (error) {
    console.error("💥 Error fetching category information:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
