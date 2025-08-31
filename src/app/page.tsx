"use client";

import { useState, useEffect } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MarketCategoriesTab from "@/components/MarketCategoriesTab";
import UniverseCategoriesTab from "@/components/UniverseCategoriesTab";
import {
  getGroupContent,
  getUniverseCategories,
  getUniverseGroupsForCategory,
} from "@/lib/sde-client";
import { getMarketPrices } from "@/lib/market-prices";
import type {
  Category,
  Group,
  MarketGroup,
  NavigationBreadcrumb,
  GroupContent,
} from "@/types";

export default function Home() {
  // Universe browser state
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(
    null
  );
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [groupsLoading, setGroupsLoading] = useState(false);

  // Market browser state
  const [navigationStack, setNavigationStack] = useState<
    NavigationBreadcrumb[]
  >([]);
  const [leftPanelContent, setLeftPanelContent] = useState<GroupContent>({
    groups: [],
    types: [],
    hasChildren: false,
    hasTypes: false,
  });
  const [rightPanelContent, setRightPanelContent] = useState<GroupContent>({
    groups: [],
    types: [],
    hasChildren: false,
    hasTypes: false,
  });
  const [selectedItem, setSelectedItem] = useState<MarketGroup | null>(null);
  const [marketLoading, setMarketLoading] = useState(true);

  // Load data on component mount
  useEffect(() => {
    fetchCategories();
    loadMarketGroups();

    // Preload market prices in background
    getMarketPrices()
      .then(() => {
        console.log("Market prices preloaded");
      })
      .catch((error) => {
        console.warn("Failed to preload market prices:", error);
      });
  }, []);

  // Universe browser functions
  const fetchCategories = async () => {
    try {
      setLoading(true);
      const categories = await getUniverseCategories();
      setCategories(categories);
    } catch (error) {
      console.error("Error fetching categories:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchGroups = async (categoryId: number) => {
    try {
      setGroupsLoading(true);
      const groups = await getUniverseGroupsForCategory(categoryId);
      setGroups(groups);
    } catch (error) {
      console.error("Error fetching groups:", error);
      setGroups([]);
    } finally {
      setGroupsLoading(false);
    }
  };

  const handleCategorySelect = (category: Category) => {
    setSelectedCategory(category);
    setGroups([]); // Clear previous groups
    fetchGroups(category.categoryId);
  };

  // Market browser functions
  const loadMarketGroups = async () => {
    try {
      // setMarketLoading(true);
      // Start with root groups in left panel, empty right panel
      const rootContent = await getGroupContent(null);
      setLeftPanelContent(rootContent);
      setRightPanelContent({
        groups: [],
        types: [],
        hasChildren: false,
        hasTypes: false,
      });
      setSelectedItem(null);
    } catch (error) {
      console.error("Error loading market groups:", error);
    } finally {
      // setMarketLoading(false);
    }
  };

  const handleItemSelect = async (
    item: MarketGroup | any,
    fromPanel: "left" | "right"
  ) => {
    try {
      // setMarketLoading(true);

      if (item === selectedItem) return;

      // Check if item is a group (has groupId) or a type (has typeId)
      const isGroup = "groupId" in item;

      if (isGroup) {
        const group = item as MarketGroup;

        if (fromPanel === "left") {
          // Left panel click: Only replace right panel content, don't shift or add to navigation
          const newContent = await getGroupContent(group.groupId);
          setRightPanelContent(newContent);
          setSelectedItem(group);

          // Update navigation stack to reflect current selection
          if (navigationStack.length === 0) {
            // First selection from root
            const newBreadcrumb: NavigationBreadcrumb = {
              groupId: group.groupId,
              name: group.name,
              level: 0,
            };
            setNavigationStack([newBreadcrumb]);
          } else {
            // Replace the last breadcrumb with new selection
            const newBreadcrumb: NavigationBreadcrumb = {
              groupId: group.groupId,
              name: group.name,
              level: navigationStack.length - 1,
            };
            setNavigationStack((prev) => [...prev.slice(0, -1), newBreadcrumb]);
          }
        } else {
          // Right panel click: Shift panels and add to navigation
          const newContent = await getGroupContent(group.groupId);

          // Add to navigation stack
          const newBreadcrumb: NavigationBreadcrumb = {
            groupId: group.groupId,
            name: group.name,
            level: navigationStack.length,
          };
          setNavigationStack((prev) => [...prev, newBreadcrumb]);
          setSelectedItem(group);

          // Shift panels: right content moves to left, new content goes to right
          setLeftPanelContent(rightPanelContent);
          setRightPanelContent(newContent);
        }
      } else {
        // Handle type selection (EVEType) - just update selection for now
        setSelectedItem(item);
      }
    } catch (error) {
      console.error("Error selecting item:", error);
    } finally {
      // setMarketLoading(false);
    }
  };

  const handleNavigateBack = async () => {
    if (navigationStack.length === 0) return;

    try {
      // setMarketLoading(true);

      // Remove last breadcrumb
      const newStack = navigationStack.slice(0, -1);
      setNavigationStack(newStack);

      if (newStack.length === 0) {
        // Back to root - left panel gets root groups, right panel empty
        const rootContent = await getGroupContent(null);
        setLeftPanelContent(rootContent);
        setRightPanelContent({
          groups: [],
          types: [],
          hasChildren: false,
          hasTypes: false,
        });
        setSelectedItem(null);
      } else {
        // Back one level - reconstruct the previous state
        const previousGroup = newStack[newStack.length - 1];
        const parentGroupId =
          newStack.length > 1 ? newStack[newStack.length - 2].groupId : null;

        // Get content for parent level (goes to left panel)
        const leftContent = await getGroupContent(parentGroupId);
        // Get content for current level (goes to right panel)
        const rightContent = await getGroupContent(previousGroup.groupId);

        setLeftPanelContent(leftContent);
        setRightPanelContent(rightContent);
        setSelectedItem({
          groupId: previousGroup.groupId,
          name: previousGroup.name,
        } as MarketGroup);
      }
    } catch (error) {
      console.error("Error navigating back:", error);
    } finally {
      // setMarketLoading(false);
    }
  };

  const handleNavigateHome = async () => {
    try {
      // setMarketLoading(true);
      setNavigationStack([]);
      setSelectedItem(null);

      const rootContent = await getGroupContent(null);
      setLeftPanelContent(rootContent);
      setRightPanelContent({
        groups: [],
        types: [],
        hasChildren: false,
        hasTypes: false,
      });
    } catch (error) {
      console.error("Error navigating home:", error);
    } finally {
      // setMarketLoading(false);
    }
  };

  const handleBreadcrumbClick = async (targetLevel: number) => {
    if (targetLevel < 0 || targetLevel >= navigationStack.length) return;

    try {
      // setMarketLoading(true);

      // Trim navigation stack to target level + 1 (to include the clicked level)
      const newStack = navigationStack.slice(0, targetLevel + 1);
      setNavigationStack(newStack);

      if (targetLevel === 0) {
        // Clicked on first breadcrumb - left panel shows root, right panel shows first level
        const rootContent = await getGroupContent(null);
        const firstLevelContent = await getGroupContent(newStack[0].groupId);

        setLeftPanelContent(rootContent);
        setRightPanelContent(firstLevelContent);
        setSelectedItem({
          groupId: newStack[0].groupId,
          name: newStack[0].name,
        } as MarketGroup);
      } else {
        // Clicked on intermediate breadcrumb - reconstruct the state at that level
        const targetBreadcrumb = newStack[targetLevel];
        const parentBreadcrumb = newStack[targetLevel - 1];

        // Left panel shows parent level content
        const leftContent = await getGroupContent(parentBreadcrumb.groupId);
        // Right panel shows target level content
        const rightContent = await getGroupContent(targetBreadcrumb.groupId);

        setLeftPanelContent(leftContent);
        setRightPanelContent(rightContent);
        setSelectedItem({
          groupId: targetBreadcrumb.groupId,
          name: targetBreadcrumb.name,
        } as MarketGroup);
      }
    } catch (error) {
      console.error("Error navigating to breadcrumb:", error);
    } finally {
      // setMarketLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted h-1">
      <div className="container mx-auto px-4 py-8 h-[80%] flex flex-col relative">
        {/* Header */}
        <div className="text-center pb-8">
          <h1 className="text-4xl font-bold pb-4 bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
            EVE Market Browser
          </h1>
          <p className="text-lg text-muted-foreground">
            Browse EVE Online items by category and group
          </p>
        </div>

        {/* Tabbed Interface */}
        <Tabs
          id="tabs"
          defaultValue="market"
          className="max-h-full h-full  gap-0 min-h-0"
        >
          {/* Market Browser Tab */}

          <TabsList className="w-full max-w-md mx-auto mb-6 ">
            <TabsTrigger value="market" className="cursor-pointer">
              Market Categories
            </TabsTrigger>
            <TabsTrigger value="universe" className="cursor-pointer">
              Universe Categories
            </TabsTrigger>
          </TabsList>

          <MarketCategoriesTab
            navigationStack={navigationStack}
            leftPanelContent={leftPanelContent}
            rightPanelContent={rightPanelContent}
            selectedItem={selectedItem}
            loading={false}
            onItemSelect={handleItemSelect}
            onNavigateBack={handleNavigateBack}
            onNavigateHome={handleNavigateHome}
            onBreadcrumbClick={handleBreadcrumbClick}
          />

          <UniverseCategoriesTab
            categories={categories}
            loading={loading}
            handleCategorySelect={handleCategorySelect}
            selectedCategory={selectedCategory}
            groups={groups}
            groupsLoading={groupsLoading}
          />
        </Tabs>
      </div>
    </div>
  );
}
