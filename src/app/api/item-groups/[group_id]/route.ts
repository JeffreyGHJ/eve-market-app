import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: { group_id: string } }
) {
  try {
    const groupId = params.group_id;
    const groupIdNum = parseInt(groupId, 10);

    // Validate group_id parameter
    if (isNaN(groupIdNum) || groupIdNum < 0) {
      console.error("❌ Invalid group_id parameter:", groupId);
      return NextResponse.json(
        { error: "Group ID must be a positive integer" },
        { status: 400 }
      );
    }

    console.log(
      `🚀 Fetching EVE item group information for ID ${groupIdNum}...`
    );

    const response = await fetch(
      `https://esi.evetech.net/universe/groups/${groupIdNum}`,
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
        console.error(`❌ Group ID ${groupIdNum} not found`);
        return NextResponse.json(
          { error: `Group ID ${groupIdNum} not found` },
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
          error: "Failed to fetch item group information",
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
    console.log("✅ Successfully fetched item group information!");
    console.log("📊 Response Status:", response.status);
    console.log("🆔 Group ID:", data.group_id);
    console.log("📛 Group Name:", data.name);
    console.log("📂 Category ID:", data.category_id);
    console.log("📖 Published:", data.published);
    console.log("🔢 Number of Types:", data.types?.length || 0);
    console.log("🌐 Content-Language:", contentLanguage);
    console.log("🔄 Cache-Control:", cacheControl);
    console.log("🏷️  ETag:", etag);
    console.log("📅 Last-Modified:", lastModified);

    // Log sample types if available
    if (data.types && data.types.length > 0) {
      console.log("📋 Sample type IDs (first 10):");
      console.log(data.types.slice(0, 10));

      if (data.types.length > 10) {
        console.log(`   ... and ${data.types.length - 10} more types`);
      }
    }

    // Log additional statistics
    console.log("📊 Group Statistics:");
    console.log(`  - Group is published: ${data.published ? "Yes" : "No"}`);
    console.log(`  - Total types in group: ${data.types?.length || 0}`);

    if (data.types && data.types.length > 0) {
      console.log(`  - Smallest type ID: ${Math.min(...data.types)}`);
      console.log(`  - Largest type ID: ${Math.max(...data.types)}`);
    }

    return NextResponse.json({
      success: true,
      group_id: data.group_id,
      data: data,
      fetched_at: new Date().toISOString(),
      summary: {
        group_id: data.group_id,
        name: data.name,
        category_id: data.category_id,
        published: data.published,
        total_types: data.types?.length || 0,
        language: contentLanguage || "en",
      },
    });
  } catch (error) {
    console.error("💥 Error fetching item group information:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
