import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    console.log("🚀 Fetching EVE item categories from ESI...");

    const response = await fetch(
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
        // Cache for daily expiration (ESI expires daily at 11:05)
        // Using 24 hours cache
        next: { revalidate: 86400 }, // 24 hours in seconds
      }
    );

    if (!response.ok) {
      console.error(
        "❌ ESI API request failed:",
        response.status,
        response.statusText
      );
      return NextResponse.json(
        { error: "Failed to fetch categories", status: response.status },
        { status: response.status }
      );
    }

    const data = await response.json();

    // Get response headers
    const cacheControl = response.headers.get("Cache-Control");
    const etag = response.headers.get("ETag");
    const lastModified = response.headers.get("Last-Modified");

    // Log detailed information to console
    console.log("✅ Successfully fetched item categories!");
    console.log("📊 Response Status:", response.status);
    console.log("🔄 Cache-Control:", cacheControl);
    console.log("🏷️  ETag:", etag);
    console.log("📅 Last-Modified:", lastModified);
    console.log("📈 Total categories:", data.length);

    // Log all category IDs (should be a small list)
    console.log("📋 All category IDs:");
    console.log(data);

    // Log some statistics
    if (data.length > 0) {
      const sortedData = [...data].sort((a, b) => a - b);
      console.log("📊 Category ID Statistics:");
      console.log(`  - Total categories: ${data.length}`);
      console.log(`  - Smallest category ID: ${Math.min(...data)}`);
      console.log(`  - Largest category ID: ${Math.max(...data)}`);
      console.log(
        `  - First few categories: ${sortedData.slice(0, 10).join(", ")}`
      );

      if (data.length > 10) {
        console.log(
          `  - Last few categories: ${sortedData.slice(-5).join(", ")}`
        );
      }

      // Check for any gaps in the category IDs
      const gaps = [];
      for (let i = 1; i < sortedData.length; i++) {
        const current = sortedData[i];
        const previous = sortedData[i - 1];
        if (current - previous > 1) {
          gaps.push(`${previous + 1}-${current - 1}`);
        }
      }

      if (gaps.length > 0) {
        console.log(`  - ID gaps found: ${gaps.join(", ")}`);
      } else {
        console.log("  - No gaps in category IDs");
      }
    }

    return NextResponse.json({
      success: true,
      total_categories: data.length,
      data: data,
      fetched_at: new Date().toISOString(),
      statistics:
        data.length > 0
          ? {
              total_count: data.length,
              min_category_id: Math.min(...data),
              max_category_id: Math.max(...data),
              sorted_list: [...data].sort((a, b) => a - b),
            }
          : null,
      cache_info: {
        cache_control: cacheControl,
        etag: etag,
        last_modified: lastModified,
      },
    });
  } catch (error) {
    console.error("💥 Error fetching categories:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
