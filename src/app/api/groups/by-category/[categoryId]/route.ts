import { NextResponse } from "next/server";
import {
  getCategoryDetailsCollection,
  getItemGroupsCollection,
} from "@/lib/mongodb";

export async function GET(
  request: Request,
  { params }: { params: { categoryId: string } }
) {
  try {
    const categoryId = parseInt(params.categoryId, 10);

    if (isNaN(categoryId)) {
      return NextResponse.json(
        { success: false, error: "Invalid category ID" },
        { status: 400 }
      );
    }

    console.log(`📋 Fetching groups for category ${categoryId}...`);

    // Get the category details to find group IDs
    const categoryCollection = await getCategoryDetailsCollection();
    const category = await categoryCollection.findOne({
      _id: categoryId,
    } as any);

    if (!category) {
      return NextResponse.json(
        { success: false, error: "Category not found" },
        { status: 404 }
      );
    }

    const groupIds = category.groups || [];
    console.log(
      `🔍 Found ${groupIds.length} group IDs for category ${categoryId}`
    );

    if (groupIds.length === 0) {
      return NextResponse.json({
        success: true,
        categoryName: category.name || "Unknown Category",
        groups: [],
        total: 0,
      });
    }

    // Get the group details
    const groupsCollection = await getItemGroupsCollection();
    const groups = await groupsCollection
      .find({ groupId: { $in: groupIds } })
      .sort({ "name.en": 1 })
      .toArray();

    console.log(`✅ Found ${groups.length} groups with details`);

    // Format for frontend consumption
    const formattedGroups = groups.map((group) => ({
      groupId: group.groupId,
      name: group.name.en || "Unknown Group",
      categoryId: group.categoryId,
      published: group.published,
    }));

    return NextResponse.json({
      success: true,
      categoryId,
      categoryName: category.name || "Unknown Category",
      groups: formattedGroups,
      total: groups.length,
    });
  } catch (error) {
    console.error("❌ Error fetching groups for category:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
