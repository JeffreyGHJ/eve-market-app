import { NextResponse } from "next/server";
import { writeFile } from "fs/promises";
import { join } from "path";

export async function POST() {
  try {
    console.log("🔍 Fetching market groups for comparison...");

    const response = await fetch("https://esi.evetech.net/markets/groups", {
      method: "GET",
      headers: {
        "X-Compatibility-Date": "2020-01-01",
        "Accept-Language": "en",
        "X-Tenant": "tranquility",
        Accept: "application/json",
        "User-Agent": "eve-market-app/1.0.0",
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to fetch market groups" },
        { status: response.status }
      );
    }

    const marketGroups = await response.json();
    const timestamp = new Date().toISOString();

    // Save market groups to temp file
    const marketData = {
      fetched_at: timestamp,
      source: "esi.evetech.net/markets/groups",
      total_market_groups: marketGroups.length,
      market_group_ids: marketGroups,
      sorted_market_groups: [...marketGroups].sort((a, b) => a - b),
    };

    const marketTempFile = join(
      process.cwd(),
      "temp_market_groups_comparison.json"
    );
    await writeFile(marketTempFile, JSON.stringify(marketData, null, 2));

    console.log(`✅ Market groups saved to: ${marketTempFile}`);
    console.log(`📊 Market groups count: ${marketGroups.length}`);
    console.log(
      `📋 First 20 market groups: ${marketGroups.slice(0, 20).join(", ")}`
    );

    return NextResponse.json({
      success: true,
      market_groups_count: marketGroups.length,
      universe_groups_count: 1556, // from our previous sync
      difference: marketGroups.length - 1556,
      market_file: marketTempFile,
      sample_market_groups: marketGroups.slice(0, 20),
    });
  } catch (error) {
    console.error("💥 Error saving market groups:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
