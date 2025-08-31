import { TabsContent } from "@radix-ui/react-tabs";
import { ArrowLeft, Home, ChevronRight } from "lucide-react";

import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import EveIcon from "./EveIcon";
import PriceDisplay from "./PriceDisplay";
import type { MarketCategoriesTabProps, MarketGroup, EVEType } from "@/types";

const MarketCategoriesTab = ({
  navigationStack,
  leftPanelContent,
  rightPanelContent,
  selectedItem,
  loading,
  onItemSelect,
  onNavigateBack,
  onNavigateHome,
  onBreadcrumbClick,
}: MarketCategoriesTabProps) => {
  const canGoBack = navigationStack.length > 0;
  const isAtRoot = navigationStack.length === 0;

  // Helper function to check if an item is selected
  const isItemSelected = (item: MarketGroup | EVEType) => {
    if (!selectedItem) return false;

    if ("groupId" in item && "groupId" in selectedItem) {
      return item.groupId === selectedItem.groupId;
    }
    if ("typeId" in item && "typeId" in selectedItem) {
      return item.typeId === selectedItem.typeId;
    }
    return false;
  };

  // Render a list item (group or type)
  const renderListItem = (
    item: MarketGroup | EVEType,
    isClickable: boolean = true,
    fromPanel: "left" | "right" = "left"
  ) => {
    const isGroup = "groupId" in item;
    const isSelected = isItemSelected(item);

    return (
      <div
        key={isGroup ? `group-${item.groupId}` : `type-${item.typeId}`}
        onClick={isClickable ? () => onItemSelect(item, fromPanel) : undefined}
        className={`p-4 border-b transition-colors ${
          isClickable ? "cursor-pointer hover:bg-muted/50" : "cursor-default"
        } ${isSelected ? "bg-primary/10 border-l-4 border-l-primary" : ""}`}
      >
        <div className="flex justify-between items-start">
          <div className="flex items-start gap-3 flex-1">
            {/* EVE Icon */}
            <EveIcon
              typeId={isGroup ? undefined : item.typeId}
              groupId={isGroup ? item.groupId : undefined}
              iconId={isGroup ? item.iconId : undefined}
              size={32}
              className="flex-shrink-0 mt-0.5 self-center"
            />

            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-sm leading-tight">
                {isGroup ? item.name : item.name}
              </h3>
              {isGroup ? (
                <>
                  {item.description && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {item.description}
                    </p>
                  )}
                  {/* <div className="flex gap-2 text-xs text-muted-foreground mt-1">
                    <span>ID: {item.groupId}</span>
                  </div> */}
                </>
              ) : (
                <>
                  {item.description?.en && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {item.description.en}
                    </p>
                  )}
                  {/* <div className="flex gap-2 text-xs text-muted-foreground mt-1">
                    <span>ID: {item.typeId}</span>
                    {item.volume && (
                      <span>Vol: {item.volume.toLocaleString()} m³</span>
                    )}
                    {item.mass && (
                      <span>Mass: {item.mass.toLocaleString()} kg</span>
                    )}
                  </div> */}
                  {/* Show price for items/types */}
                  <div className="mt-2">
                    <PriceDisplay typeId={item.typeId} />
                  </div>
                </>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 self-center">
            {isGroup ? (
              <>
                {/* <Badge variant="outline" className="text-xs">
                  {item.hasTypes ? "Items" : "Groups"}
                </Badge> */}
                {isClickable && (
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                )}
              </>
            ) : (
              item.published && (
                <Badge variant="default" className="text-xs invisible ">
                  Published
                </Badge>
              )
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <TabsContent id="tabs-content" value="market" className="min-h-0">
      <div className="flex gap-4 min-h-[600px] h-full">
        {/* Left Panel */}
        <div className="w-1/2 h-full">
          <Card className="h-full pb-0 overflow-hidden">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  {/* Navigation Buttons */}
                  <div className="flex gap-1">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onNavigateHome}
                      disabled={isAtRoot}
                    >
                      <Home className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onNavigateBack}
                      disabled={!canGoBack}
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </Button>
                  </div>
                  <span>
                    {isAtRoot
                      ? "Market Categories"
                      : navigationStack.length === 1
                      ? navigationStack[0].name
                      : navigationStack[navigationStack.length - 2]?.name ||
                        "Categories"}
                  </span>
                </CardTitle>
                <Badge variant="secondary">
                  {leftPanelContent.groups.length +
                    leftPanelContent.types.length}
                </Badge>
              </div>

              {/* Breadcrumb Trail */}
              {navigationStack.length > 0 && (
                <div className="flex items-center gap-1 text-sm text-muted-foreground mt-2">
                  <button
                    onClick={onNavigateHome}
                    className="hover:text-foreground hover:underline transition-colors cursor-pointer"
                  >
                    Home
                  </button>
                  {navigationStack.slice(0, -1).map((breadcrumb, index) => (
                    <div
                      key={breadcrumb.groupId}
                      className="flex items-center gap-1"
                    >
                      <ChevronRight className="h-3 w-3" />
                      <button
                        onClick={() => onBreadcrumbClick(index)}
                        className="hover:text-foreground hover:underline transition-colors cursor-pointer"
                      >
                        {breadcrumb.name}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardHeader>
            <CardContent className="p-0 h-full overflow-hidden">
              {loading ? (
                <div className="p-4 text-center text-muted-foreground">
                  Loading...
                </div>
              ) : (
                <div className="overflow-y-auto mt-[1px] h-full">
                  {/* Groups */}
                  {leftPanelContent.groups.length > 0 && (
                    <div className="first:border-t">
                      {leftPanelContent.groups.map((group) =>
                        renderListItem(group, true, "left")
                      )}
                    </div>
                  )}

                  {/* Types */}
                  {leftPanelContent.types.length > 0 && (
                    <div className="first:border-t">
                      {leftPanelContent.types.map((type) =>
                        renderListItem(type, false, "left")
                      )}
                    </div>
                  )}

                  {/* Empty State */}
                  {leftPanelContent.groups.length === 0 &&
                    leftPanelContent.types.length === 0 && (
                      <div className="p-8 text-center text-muted-foreground">
                        <div className="text-4xl mb-4">📂</div>
                        <p>No content available</p>
                      </div>
                    )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Panel */}
        <div className="w-1/2 h-full">
          <Card className="h-full pb-0 overflow-hidden">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                {navigationStack.length > 0 ? (
                  <>
                    {navigationStack[navigationStack.length - 1].name}
                    <Badge variant="secondary">
                      {rightPanelContent.groups.length +
                        rightPanelContent.types.length}
                    </Badge>
                  </>
                ) : (
                  "Select a category"
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 h-full overflow-hidden">
              {navigationStack.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <div className="text-4xl mb-4">🏪</div>
                  <p>Select a category from the left panel to explore</p>
                </div>
              ) : loading ? (
                <div className="p-4 text-center text-muted-foreground">
                  Loading...
                </div>
              ) : (
                <div className="overflow-y-auto mt-[1px] h-full">
                  {/* Groups */}
                  {rightPanelContent.groups.length > 0 && (
                    <div className="first:border-t">
                      {rightPanelContent.groups.map((group) =>
                        renderListItem(group, true, "right")
                      )}
                    </div>
                  )}

                  {/* Types */}
                  {rightPanelContent.types.length > 0 && (
                    <div className="first:border-t">
                      {rightPanelContent.types.map((type) =>
                        renderListItem(type, true, "right")
                      )}
                    </div>
                  )}

                  {/* Empty State */}
                  {rightPanelContent.groups.length === 0 &&
                    rightPanelContent.types.length === 0 && (
                      <div className="p-8 text-center text-muted-foreground">
                        <div className="text-4xl mb-4">📦</div>
                        <p>No items found in this group</p>
                      </div>
                    )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </TabsContent>
  );
};

export default MarketCategoriesTab;
