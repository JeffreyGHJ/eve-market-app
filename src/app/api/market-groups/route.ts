import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    console.log("🚀 Fetching EVE market groups from ESI...");

    const response = await fetch("https://esi.evetech.net/markets/groups", {
      method: "GET",
      headers: {
        "X-Compatibility-Date": "2020-01-01",
        "Accept-Language": "en",
        "X-Tenant": "tranquility",
        Accept: "application/json",
        "User-Agent": "eve-market-app/1.0.0",
      },
      next: { revalidate: 86400 }, // 24 hours cache
    });

    if (!response.ok) {
      console.error(
        "❌ ESI API request failed:",
        response.status,
        response.statusText
      );
      return NextResponse.json(
        { error: "Failed to fetch market groups", status: response.status },
        { status: response.status }
      );
    }

    const data = await response.json();

    console.log("✅ Successfully fetched market groups!");
    console.log("📊 Response Status:", response.status);
    console.log("📈 Total market groups:", data.length);
    console.log("📋 Sample market group IDs (first 10):");
    console.log(data.slice(0, 10));

    return NextResponse.json({
      success: true,
      total_market_groups: data.length,
      data: data,
      fetched_at: new Date().toISOString(),
      source: "esi.evetech.net/markets/groups",
    });
  } catch (error) {
    console.error("💥 Error fetching market groups:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
