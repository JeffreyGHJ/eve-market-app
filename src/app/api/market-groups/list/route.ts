import { NextResponse } from "next/server";
import { getMarketItemGroupsCollection } from "@/lib/mongodb";

export async function GET() {
  try {
    console.log("📋 Fetching all market groups from database...");

    const collection = await getMarketItemGroupsCollection();

    // Get all market groups, sorted by name
    const marketGroups = await collection
      .find({})
      .sort({ "name.en": 1 })
      .toArray();

    console.log(`✅ Found ${marketGroups.length} market groups`);

    // Format for frontend consumption - filter out groups without valid IDs
    const formattedGroups = marketGroups
      .filter((group) => group.groupId !== null && group.groupId !== undefined)
      .map((group) => ({
        groupId: group.groupId,
        name: group.name.en || "Unknown Market Group",
        description: group.description ? group.description.en : null,
        parentGroupId: group.parentGroupId,
        hasTypes: group.hasTypes,
        iconId: group.iconId,
        isRoot:
          group.parentGroupId === null || group.parentGroupId === undefined,
      }));

    // Get root market groups (main categories)
    const rootGroups = formattedGroups.filter((group) => group.isRoot);

    return NextResponse.json({
      success: true,
      groups: formattedGroups,
      rootGroups: rootGroups,
      total: formattedGroups.length,
      rootCount: rootGroups.length,
    });
  } catch (error) {
    console.error("❌ Error fetching market groups:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
