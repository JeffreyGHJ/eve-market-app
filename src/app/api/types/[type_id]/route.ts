import { NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: { type_id: string } }
) {
  try {
    const typeId = params.type_id;
    const typeIdNum = parseInt(typeId, 10);

    // Validate type_id parameter
    if (isNaN(typeIdNum) || typeIdNum < 0) {
      console.error("❌ Invalid type_id parameter:", typeId);
      return NextResponse.json(
        { error: "Type ID must be a positive integer" },
        { status: 400 }
      );
    }

    console.log(`🚀 Fetching EVE type information for ID ${typeIdNum}...`);

    const response = await fetch(
      `https://esi.evetech.net/universe/types/${typeIdNum}`,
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
        console.error(`❌ Type ID ${typeIdNum} not found`);
        return NextResponse.json(
          { error: `Type ID ${typeIdNum} not found` },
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
          error: "Failed to fetch type information",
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
    console.log("✅ Successfully fetched type information!");
    console.log("📊 Response Status:", response.status);
    console.log("🆔 Type ID:", data.type_id);
    console.log("📛 Type Name:", data.name);
    console.log("📂 Group ID:", data.group_id);
    console.log("📖 Published:", data.published);
    console.log(
      "💰 Market Group ID:",
      data.market_group_id || "Not marketable"
    );
    console.log("📏 Mass:", data.mass ? `${data.mass} kg` : "Unknown");
    console.log("📦 Volume:", data.volume ? `${data.volume} m³` : "Unknown");
    console.log(
      "📦 Packaged Volume:",
      data.packaged_volume ? `${data.packaged_volume} m³` : "Unknown"
    );
    console.log(
      "⚡ Capacity:",
      data.capacity ? `${data.capacity} m³` : "No capacity"
    );
    console.log("🌐 Content-Language:", contentLanguage);
    console.log("🔄 Cache-Control:", cacheControl);
    console.log("🏷️  ETag:", etag);
    console.log("📅 Last-Modified:", lastModified);

    // Log dogma attributes if available
    if (data.dogma_attributes && data.dogma_attributes.length > 0) {
      console.log("⚙️  Dogma Attributes:", data.dogma_attributes.length);
      console.log("📋 Sample attributes (first 5):");
      data.dogma_attributes.slice(0, 5).forEach((attr: any) => {
        console.log(`   - Attribute ${attr.attribute_id}: ${attr.value}`);
      });
      if (data.dogma_attributes.length > 5) {
        console.log(
          `   ... and ${data.dogma_attributes.length - 5} more attributes`
        );
      }
    }

    // Log dogma effects if available
    if (data.dogma_effects && data.dogma_effects.length > 0) {
      console.log("🔥 Dogma Effects:", data.dogma_effects.length);
      const defaultEffects = data.dogma_effects.filter(
        (effect: any) => effect.is_default
      );
      console.log(`   - Default effects: ${defaultEffects.length}`);
      console.log(
        `   - Non-default effects: ${
          data.dogma_effects.length - defaultEffects.length
        }`
      );
    }

    // Log additional metadata
    console.log("📊 Type Statistics:");
    console.log(`  - Type is published: ${data.published ? "Yes" : "No"}`);
    console.log(`  - Is marketable: ${data.market_group_id ? "Yes" : "No"}`);
    console.log(`  - Has icon: ${data.icon_id ? "Yes" : "No"}`);
    console.log(`  - Has graphic: ${data.graphic_id ? "Yes" : "No"}`);
    console.log(`  - Portion size: ${data.portion_size || "N/A"}`);
    console.log(`  - Radius: ${data.radius ? `${data.radius} m` : "N/A"}`);

    // Calculate some derived statistics
    const stats = {
      has_description: !!data.description,
      description_length: data.description ? data.description.length : 0,
      total_dogma_attributes: data.dogma_attributes
        ? data.dogma_attributes.length
        : 0,
      total_dogma_effects: data.dogma_effects ? data.dogma_effects.length : 0,
      default_effects: data.dogma_effects
        ? data.dogma_effects.filter((e: any) => e.is_default).length
        : 0,
    };

    return NextResponse.json({
      success: true,
      type_id: data.type_id,
      data: data,
      fetched_at: new Date().toISOString(),
      summary: {
        type_id: data.type_id,
        name: data.name,
        group_id: data.group_id,
        published: data.published,
        is_marketable: !!data.market_group_id,
        language: contentLanguage || "en",
        mass: data.mass,
        volume: data.volume,
        packaged_volume: data.packaged_volume,
        capacity: data.capacity,
      },
      statistics: stats,
    });
  } catch (error) {
    console.error("💥 Error fetching type information:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
