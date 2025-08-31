import { NextResponse } from "next/server";
import { getCategoryDetailsCollection } from "@/lib/mongodb";

export async function GET() {
  try {
    console.log("📋 Fetching all categories from database...");

    const collection = await getCategoryDetailsCollection();

    // Get all categories, sorted by name
    const categories = await collection.find({}).sort({ name: 1 }).toArray();

    console.log(`✅ Found ${categories.length} categories`);

    // Format for frontend consumption - filter out categories without valid IDs
    const formattedCategories = categories
      .filter(
        (cat) => (cat._id !== null && cat._id !== undefined) || cat.categoryId
      )
      .map((cat) => ({
        categoryId:
          cat._id !== null && cat._id !== undefined ? cat._id : cat.categoryId,
        name: cat.name || "Unknown Category",
        groupIds: cat.groups || [],
        groupCount: (cat.groups || []).length,
      }));

    return NextResponse.json({
      success: true,
      categories: formattedCategories,
      total: formattedCategories.length,
    });
  } catch (error) {
    console.error("❌ Error fetching categories:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
