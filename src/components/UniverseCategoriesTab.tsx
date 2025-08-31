/* eslint-disable react/no-unescaped-entities */
import { TabsContent } from "@radix-ui/react-tabs";
import { Card, CardHeader, CardTitle, CardContent } from "./ui/card";
import { Badge } from "./ui/badge";
import type { UniverseCategoriesTabProps } from "@/types";

const UniverseCategoriesTab = ({
  categories,
  loading,
  handleCategorySelect,
  selectedCategory,
  groups,
  groupsLoading,
}: UniverseCategoriesTabProps) => {
  return (
    <TabsContent value="universe" className="flex-1 min-h-0">
      <div className="flex gap-6 min-h-[600px] h-full">
        {/* Categories Panel */}
        <div className="w-1/3 h-full">
          <Card className="h-full pb-0 overflow-hidden">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Categories
                <Badge variant="secondary">{categories.length}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 h-full overflow-hidden">
              {loading ? (
                <div className="p-4 text-center text-muted-foreground">
                  Loading categories...
                </div>
              ) : (
                <div className="overflow-y-auto h-full border-t-1">
                  {categories
                    .filter(
                      (category) =>
                        category.categoryId !== null &&
                        category.categoryId !== undefined
                    )
                    .map((category) => (
                      <div
                        key={category.categoryId}
                        onClick={() => handleCategorySelect(category)}
                        className={`p-4 border-b cursor-pointer hover:bg-muted/50 transition-colors ${
                          selectedCategory?.categoryId === category.categoryId
                            ? "bg-primary/10 border-l-4 border-l-primary"
                            : ""
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h3 className="font-medium text-sm leading-tight">
                              {category.name}
                            </h3>
                          </div>
                          <Badge variant="outline" className="ml-2 text-xs">
                            {category.published ? "Published" : "Unpublished"}
                          </Badge>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Groups Panel */}
        <div className="w-2/3">
          <Card className="h-full overflow-hidden pb-0">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                {selectedCategory ? (
                  <>
                    Groups in "{selectedCategory.name}"
                    <Badge variant="secondary">{groups.length}</Badge>
                  </>
                ) : (
                  "Select a category to view groups"
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 h-full overflow-y-auto">
              {!selectedCategory ? (
                <div className="p-8 text-center text-muted-foreground">
                  <div className="text-4xl mb-4">📋</div>
                  <p>
                    Choose a category from the left panel to see its item groups
                  </p>
                </div>
              ) : groupsLoading ? (
                <div className="p-4 text-center text-muted-foreground">
                  Loading groups for {selectedCategory.name}...
                </div>
              ) : groups.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <div className="text-4xl mb-4">📦</div>
                  <p>No groups found for "{selectedCategory.name}"</p>
                </div>
              ) : (
                <div className="overflow-y-auto">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
                    {groups
                      .filter(
                        (group) =>
                          group.groupId !== null && group.groupId !== undefined
                      )
                      .map((group) => (
                        <Card
                          key={group.groupId}
                          className="hover:shadow-md transition-shadow cursor-pointer"
                        >
                          <CardContent className="p-4 py-0">
                            <div className="flex justify-between items-start">
                              <h4 className="font-medium text-sm leading-tight">
                                {group.name}
                              </h4>
                              {group.published && (
                                <Badge
                                  variant="default"
                                  className="ml-2 text-xs"
                                >
                                  Published
                                </Badge>
                              )}
                            </div>
                            {/* <p className="text-xs text-muted-foreground">
                                Group ID: {group.groupId}
                              </p> */}
                          </CardContent>
                        </Card>
                      ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </TabsContent>
  );
};

export default UniverseCategoriesTab;
