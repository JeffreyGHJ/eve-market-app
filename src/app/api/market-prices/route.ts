import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    console.log("🚀 Fetching EVE market prices from ESI...");

    const response = await fetch("https://esi.evetech.net/markets/prices", {
      method: "GET",
      headers: {
        "X-Compatibility-Date": "2020-01-01",
        "Accept-Language": "en",
        "X-Tenant": "tranquility",
        Accept: "application/json",
        "User-Agent": "eve-market-app/1.0.0",
      },
      // Add cache control
      next: { revalidate: 3600 }, // Cache for 1 hour (matching ESI cache)
    });

    if (!response.ok) {
      console.error(
        "❌ ESI API request failed:",
        response.status,
        response.statusText
      );
      return NextResponse.json(
        { error: "Failed to fetch market prices", status: response.status },
        { status: response.status }
      );
    }

    const data = await response.json();

    // Log detailed information to console
    console.log("✅ Successfully fetched market prices!");
    console.log("📊 Response Status:", response.status);
    console.log("🔄 Cache-Control:", response.headers.get("Cache-Control"));
    console.log("🏷️  ETag:", response.headers.get("ETag"));
    console.log("📅 Last-Modified:", response.headers.get("Last-Modified"));
    console.log("📈 Total items:", data.length);

    // Log first few items as sample
    console.log("📋 Sample data (first 5 items):");
    console.log(JSON.stringify(data.slice(0, 5), null, 2));

    // Log some statistics
    if (data.length > 0) {
      const withAdjustedPrice = data.filter(
        (item: any) => item.adjusted_price != null
      );
      const withAveragePrice = data.filter(
        (item: any) => item.average_price != null
      );

      console.log("📊 Data Statistics:");
      console.log(`  - Items with adjusted_price: ${withAdjustedPrice.length}`);
      console.log(`  - Items with average_price: ${withAveragePrice.length}`);

      if (withAdjustedPrice.length > 0) {
        const avgAdjustedPrice =
          withAdjustedPrice.reduce(
            (sum: number, item: any) => sum + item.adjusted_price,
            0
          ) / withAdjustedPrice.length;
        console.log(
          `  - Average adjusted_price: ${avgAdjustedPrice.toLocaleString()} ISK`
        );
      }

      if (withAveragePrice.length > 0) {
        const avgPrice =
          withAveragePrice.reduce(
            (sum: number, item: any) => sum + item.average_price,
            0
          ) / withAveragePrice.length;
        console.log(
          `  - Average market price: ${avgPrice.toLocaleString()} ISK`
        );
      }
    }

    return NextResponse.json({
      success: true,
      total_items: data.length,
      data: data,
      fetched_at: new Date().toISOString(),
    });
  } catch (error) {
    console.error("💥 Error fetching market prices:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
