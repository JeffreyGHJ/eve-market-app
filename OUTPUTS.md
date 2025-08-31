# List market prices

## `https://esi.evetech.net/markets/prices`

```
 ✓ Compiled /api/market-prices in 140ms
🚀 Fetching EVE market prices from ESI...
✅ Successfully fetched market prices!
📊 Response Status: 200
🔄 Cache-Control: public
🏷️  ETag: "5a2fa3177c816c6d2a8be174856f4b81e8c09ecc01523899f9d84109"
📅 Last-Modified: Tue, 19 Aug 2025 23:49:21 GMT
📈 Total items: 15148
📋 Sample data (first 5 items):
[
  {
    "adjusted_price": 40.2477091165449,
    "average_price": 37.44,
    "type_id": 18
  },
  {
    "adjusted_price": 873.8543156386979,
    "average_price": 7486.34,
    "type_id": 19
  },
  {
    "adjusted_price": 479.9796816739542,
    "average_price": 883.98,
    "type_id": 20
  },
  {
    "adjusted_price": 677.8871183974042,
    "average_price": 1110.8,
    "type_id": 21
  },
  {
    "adjusted_price": 5872.547596884402,
    "average_price": 5214.85,
    "type_id": 22
  }
]
📊 Data Statistics:
  - Items with adjusted_price: 15148
  - Items with average_price: 13078
  - Average adjusted_price: 167,453,117.898 ISK
  - Average market price: 196,103,691.494 ISK
 GET /api/market-prices 200 in 1148ms
```

# Get item groups

## `https://esi.evetech.net/universe/groups`

```
[
  0, 1167, 1, 1168,
  2, 1169, 3,    4,
  5, 4673
]
```

Format:

[
<group_id>, <group_value>,
<group_id>, <group_value>,
<group_id>, <group_value>,
<group_id>, <group_value>,
<group_id>, <group_value>, ...
]

# Get item group information

## `https://esi.evetech.net/universe/groups/{group_id}`

```
{
  "success": true,
  "group_id": 25,
  "data": {
    "category_id": 6,
    "group_id": 25,
    "name": "Frigate",
    "published": true,
    "types": [582, 583, 584, ...]
  },
  "fetched_at": "2024-01-01T12:00:00.000Z",
  "summary": {
    "group_id": 25,
    "name": "Frigate",
    "category_id": 6,
    "published": true,
    "total_types": 70,
    "language": "en"
  }
}
```

```
🚀 Fetching EVE item group information for ID 25...
✅ Successfully fetched item group information!
📊 Response Status: 200
🆔 Group ID: 25
📛 Group Name: Frigate
📂 Category ID: 6
📖 Published: true
🔢 Number of Types: 84
🌐 Content-Language: en
🔄 Cache-Control: public
🏷️  ETag: W/"917a4413a96c8f55409e71831c4d304160f8f8b25fde1b0ac22ea976"
📅 Last-Modified: Tue, 19 Aug 2025 11:01:51 GMT
📋 Sample type IDs (first 10):
[
  582, 583, 584, 585,
  586, 587, 589, 590,
  591, 592
]
   ... and 74 more types
📊 Group Statistics:
  - Group is published: Yes
  - Total types in group: 84
  - Smallest type ID: 582
  - Largest type ID: 77114
 GET /api/item-groups/25 200 in 1226ms
```

# Get types

## `https://esi.evetech.net/universe/types`

```
{
  "success": true,
  "current_page": 1,
  "total_pages": 51,
  "types_on_page": 1000,
  "data": [0, 37687, 75374, ...],
  "pagination": {
    "current_page": 1,
    "total_pages": 51,
    "has_next_page": true,
    "has_previous_page": false,
    "next_page_url": "/api/types?page=2",
    "previous_page_url": null
  },
  "statistics": {
    "min_type_id": 0,
    "max_type_id": 75xxx,
    "total_on_page": 1000,
    "estimated_total": 51000
  }
}
```

```
 ✓ Compiled /api/types in 125ms
🚀 Fetching EVE types from ESI (page 1)...
🔄 Cache-Control: public
✅ Successfully fetched types!
📊 Response Status: 200
📄 Current Page: 1
📚 Total Pages: 51
🏷️  ETag: W/"917a4413a96c8f55409e71831c4d304160f8f8b25fde1b0ac22ea976"
📅 Last-Modified: Tue, 19 Aug 2025 11:01:51 GMT
📈 Types on this page: 1000
📋 Sample type IDs (first 10):
📈 Types on this page: 1000
📋 Sample type IDs (first 10):
[
      0, 37687, 75374,
  37688, 75375,     2,
  37689, 75376,     3,
  37690
]
📋 Sample type IDs (last 10):
[
  76023, 650, 38337,
  76024, 651, 38338,
  76025, 652, 38339,
  76026
]
📊 Type ID Statistics:
  - Smallest type ID: 0
  - Largest type ID: 76026
  - Total types on page: 1000
  - Estimated total types: ~51,000
  - ID gaps on this page: 61
 GET /api/types 200 in 590ms
```

# Get type information

## `https://esi.evetech.net/universe/types/{type_id}`

```
{
  "success": true,
  "type_id": 587,
  "data": {
    "capacity": 140,
    "description": "The Rifter is a very powerful combat frigate...",
    "dogma_attributes": [...],
    "dogma_effects": [...],
    "graphic_id": 123,
    "group_id": 25,
    "icon_id": 456,
    "market_group_id": 789,
    "mass": 1067000,
    "name": "Rifter",
    "packaged_volume": 2500,
    "published": true,
    "radius": 36,
    "type_id": 587,
    "volume": 27289
  },
  "summary": {
    "type_id": 587,
    "name": "Rifter",
    "group_id": 25,
    "published": true,
    "is_marketable": true,
    "language": "en",
    "mass": 1067000,
    "volume": 27289,
    "capacity": 140
  },
  "statistics": {
    "has_description": true,
    "description_length": 245,
    "total_dogma_attributes": 42,
    "total_dogma_effects": 8,
    "default_effects": 6
  }
}
```

```
 ✓ Compiled /api/types/[type_id] in 108ms
Error: Route "/api/types/[type_id]" used `params.type_id`. `params` should be awaited before using its properties. Learn more: https://nextjs.org/docs/messages/sync-dynamic-apis
    at GET (src\app\api\types\[type_id]\route.ts:8:26)
   6 | ) {
   7 |   try {
>  8 |     const typeId = params.type_id;
     |                          ^
   9 |     const typeIdNum = parseInt(typeId, 10);
  10 |
  11 |     // Validate type_id parameter
🚀 Fetching EVE type information for ID 34...
✅ Successfully fetched type information!
📊 Response Status: 200
🆔 Type ID: 34
📛 Type Name: Tritanium
📂 Group ID: 18
📖 Published: true
💰 Market Group ID: 1857
📏 Mass: Unknown
📦 Volume: 0.01 m³
📦 Packaged Volume: 0.01 m³
⚡ Capacity: No capacity
🌐 Content-Language: en
🔄 Cache-Control: public
🏷️  ETag: W/"917a4413a96c8f55409e71831c4d304160f8f8b25fde1b0ac22ea976"
📅 Last-Modified: Tue, 19 Aug 2025 11:01:51 GMT
📊 Type Statistics:
  - Type is published: Yes
  - Is marketable: Yes
  - Has icon: Yes
  - Has graphic: No
  - Portion size: 1
  - Radius: 1 m
 GET /api/types/34 200 in 1170ms
```

# Get item categories

## `get https://esi.evetech.net/universe/categories`

```
{
  "success": true,
  "total_categories": 47,
  "data": [0, 24, 1, 25, 49, 2, 26, 3, 4, 5, ...],
  "fetched_at": "2024-01-01T12:00:00.000Z",
  "statistics": {
    "total_count": 47,
    "min_category_id": 0,
    "max_category_id": 91,
    "sorted_list": [0, 1, 2, 3, 4, 5, ...]
  },
  "cache_info": {
    "cache_control": "public, max-age=86400",
    "etag": "...",
    "last_modified": "..."
  }
}
```

```
🚀 Fetching EVE item categories from ESI...
✅ Successfully fetched item categories!
📊 Response Status: 200
🔄 Cache-Control: public
🏷️  ETag: W/"92bd26d7ab4cd927e416328bfd3c97faa0ade814da490a73f21a6f70"
📅 Last-Modified: Wed, 20 Aug 2025 11:17:23 GMT
📈 Total categories: 47
📋 All category IDs:
📅 Last-Modified: Wed, 20 Aug 2025 11:17:23 GMT
📈 Total categories: 47
📋 All category IDs:
[
     0, 24,  1,     25, 49,    2,
    26,  3,  4,      5, 29,   53,
     6, 30, 54,   2118,  7, 2143,
     8, 32,  9, 350001, 10,   34,
    11, 35, 59,   2100, 14,   39,
    63, 87, 16,     40, 17,   41,
    65, 18, 42,     66, 43,   91,
  2107, 20, 22,     46, 23
]
📊 Category ID Statistics:
  - Total categories: 47
  - Smallest category ID: 0
  - Largest category ID: 350001
  - First few categories: 0, 1, 2, 3, 4, 5, 6, 7, 8, 9
  - Last few categories: 2100, 2107, 2118, 2143, 350001
  - ID gaps found: 12-13, 15-15, 19-19, 21-21, 27-28, 31-31, 33-33, 36-38, 44-45, 47-48, 50-52, 55-58, 60-62, 64-64, 67-86, 88-90, 92-2099, 2101-2106, 2108-2117, 2119-2142, 2144-350000
```
