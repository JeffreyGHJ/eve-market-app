import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const page = searchParams.get("page") || "1";
    const pageNum = parseInt(page, 10);

    // Validate page parameter
    if (pageNum < 1 || isNaN(pageNum)) {
      console.error("❌ Invalid page parameter:", page);
      return NextResponse.json(
        { error: "Page parameter must be a positive integer" },
        { status: 400 }
      );
    }

    console.log(`🚀 Fetching EVE item groups from ESI (page ${pageNum})...`);

    const response = await fetch(
      `https://esi.evetech.net/universe/groups?page=${pageNum}`,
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
        { error: "Failed to fetch item groups", status: response.status },
        { status: response.status }
      );
    }

    const data = await response.json();

    // Get pagination info from headers
    const totalPages = response.headers.get("X-Pages");
    const cacheControl = response.headers.get("Cache-Control");
    const etag = response.headers.get("ETag");
    const lastModified = response.headers.get("Last-Modified");

    // Log detailed information to console
    console.log("✅ Successfully fetched item groups!");
    console.log("📊 Response Status:", response.status);
    console.log("📄 Current Page:", pageNum);
    console.log("📚 Total Pages:", totalPages || "Unknown");
    console.log("🔄 Cache-Control:", cacheControl);
    console.log("🏷️  ETag:", etag);
    console.log("📅 Last-Modified:", lastModified);
    console.log("📈 Groups on this page:", data.length);

    // Log first few group IDs as sample
    console.log("📋 Sample group IDs (first 10):");
    console.log(data.slice(0, 10));

    // Log some statistics
    if (data.length > 0) {
      console.log("📊 Group ID Statistics:");
      console.log(`  - Smallest group ID: ${Math.min(...data)}`);
      console.log(`  - Largest group ID: ${Math.max(...data)}`);
      console.log(`  - Total groups on page: ${data.length}`);

      if (totalPages) {
        const estimatedTotal = parseInt(totalPages, 10) * data.length;
        console.log(`  - Estimated total groups: ~${estimatedTotal}`);
      }
    }

    return NextResponse.json({
      success: true,
      current_page: pageNum,
      total_pages: totalPages ? parseInt(totalPages, 10) : null,
      groups_on_page: data.length,
      data: data,
      fetched_at: new Date().toISOString(),
      pagination: {
        current_page: pageNum,
        total_pages: totalPages ? parseInt(totalPages, 10) : null,
        has_next_page: totalPages ? pageNum < parseInt(totalPages, 10) : false,
        has_previous_page: pageNum > 1,
        next_page_url:
          totalPages && pageNum < parseInt(totalPages, 10)
            ? `/api/item-groups?page=${pageNum + 1}`
            : null,
        previous_page_url:
          pageNum > 1 ? `/api/item-groups?page=${pageNum - 1}` : null,
      },
    });
  } catch (error) {
    console.error("💥 Error fetching item groups:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
