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

    console.log(`🚀 Fetching EVE types from ESI (page ${pageNum})...`);

    const response = await fetch(
      `https://esi.evetech.net/universe/types?page=${pageNum}`,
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
        { error: "Failed to fetch types", status: response.status },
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
    console.log("✅ Successfully fetched types!");
    console.log("📊 Response Status:", response.status);
    console.log("📄 Current Page:", pageNum);
    console.log("📚 Total Pages:", totalPages || "Unknown");
    console.log("🔄 Cache-Control:", cacheControl);
    console.log("🏷️  ETag:", etag);
    console.log("📅 Last-Modified:", lastModified);
    console.log("📈 Types on this page:", data.length);

    // Log first and last few type IDs as sample
    console.log("📋 Sample type IDs (first 10):");
    console.log(data.slice(0, 10));

    if (data.length > 20) {
      console.log("📋 Sample type IDs (last 10):");
      console.log(data.slice(-10));
    }

    // Log some statistics
    if (data.length > 0) {
      console.log("📊 Type ID Statistics:");
      console.log(`  - Smallest type ID: ${Math.min(...data)}`);
      console.log(`  - Largest type ID: ${Math.max(...data)}`);
      console.log(`  - Total types on page: ${data.length}`);

      if (totalPages) {
        const estimatedTotal = parseInt(totalPages, 10) * data.length;
        console.log(
          `  - Estimated total types: ~${estimatedTotal.toLocaleString()}`
        );
      }

      // Check for any gaps in the type IDs (just for fun statistics)
      const sortedData = [...data].sort((a, b) => a - b);
      let gaps = 0;
      for (let i = 1; i < sortedData.length; i++) {
        if (sortedData[i] - sortedData[i - 1] > 1) {
          gaps++;
        }
      }
      console.log(`  - ID gaps on this page: ${gaps}`);
    }

    return NextResponse.json({
      success: true,
      current_page: pageNum,
      total_pages: totalPages ? parseInt(totalPages, 10) : null,
      types_on_page: data.length,
      data: data,
      fetched_at: new Date().toISOString(),
      pagination: {
        current_page: pageNum,
        total_pages: totalPages ? parseInt(totalPages, 10) : null,
        has_next_page: totalPages ? pageNum < parseInt(totalPages, 10) : false,
        has_previous_page: pageNum > 1,
        next_page_url:
          totalPages && pageNum < parseInt(totalPages, 10)
            ? `/api/types?page=${pageNum + 1}`
            : null,
        previous_page_url:
          pageNum > 1 ? `/api/types?page=${pageNum - 1}` : null,
      },
      statistics:
        data.length > 0
          ? {
              min_type_id: Math.min(...data),
              max_type_id: Math.max(...data),
              total_on_page: data.length,
              estimated_total: totalPages
                ? parseInt(totalPages, 10) * data.length
                : null,
            }
          : null,
    });
  } catch (error) {
    console.error("💥 Error fetching types:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
