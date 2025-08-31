import { NextResponse } from "next/server";
import { getMarketItemGroupsCollection } from "@/lib/mongodb";

export async function GET(
  request: Request,
  { params }: { params: { parentId: string } }
) {
  try {
    const parentId = parseInt(params.parentId, 10);

    if (isNaN(parentId)) {
      return NextResponse.json(
        { success: false, error: "Invalid parent group ID" },
        { status: 400 }
      );
    }

    console.log(`📋 Fetching child market groups for parent ${parentId}...`);

    const collection = await getMarketItemGroupsCollection();

    // Get the parent group info
    const parentGroup = await collection.findOne({
      groupId: parentId,
    } as any);

    if (!parentGroup) {
      return NextResponse.json(
        { success: false, error: "Parent group not found" },
        { status: 404 }
      );
    }

    // Get child groups
    const childGroups = await collection
      .find({ parentGroupId: parentId })
      .sort({ "name.en": 1 })
      .toArray();

    console.log(
      `✅ Found ${childGroups.length} child groups for parent ${parentId}`
    );

    // Format for frontend consumption
    const formattedGroups = childGroups.map((group) => ({
      groupId: group.groupId,
      name: group.name.en || "Unknown Market Group",
      description: group.description ? group.description.en : null,
      parentGroupId: group.parentGroupId,
      hasTypes: group.hasTypes,
      iconId: group.iconId,
      isRoot: false,
    }));

    return NextResponse.json({
      success: true,
      parentId,
      parentName: parentGroup.name.en || "Unknown Parent",
      groups: formattedGroups,
      total: formattedGroups.length,
    });
  } catch (error) {
    console.error("❌ Error fetching child market groups:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
