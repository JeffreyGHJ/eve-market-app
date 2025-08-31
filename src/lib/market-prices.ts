/**
 * EVE Market Prices API client with caching
 * Based on ESI documentation: https://esi.evetech.net/markets/prices
 */

import type { MarketPrice, MarketPricesResponse } from "@/types";

const CACHE_KEY = "eve_market_prices";
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds
const ESI_BASE_URL = "https://esi.evetech.net";

/**
 * Get cached market prices from localStorage
 */
function getCachedPrices(): MarketPricesResponse | null {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;

    const data: MarketPricesResponse = JSON.parse(cached);
    const now = Date.now();

    // Check if cache is still valid (within 1 hour)
    if (now - data.lastUpdated < CACHE_DURATION) {
      return data;
    }

    // Cache expired, remove it
    localStorage.removeItem(CACHE_KEY);
    return null;
  } catch (error) {
    console.error("Error reading cached market prices:", error);
    localStorage.removeItem(CACHE_KEY);
    return null;
  }
}

/**
 * Cache market prices to localStorage
 */
function cachePrices(prices: MarketPrice[], etag?: string): void {
  try {
    const cacheData: MarketPricesResponse = {
      prices,
      lastUpdated: Date.now(),
      etag,
    };
    localStorage.setItem(CACHE_KEY, JSON.stringify(cacheData));
  } catch (error) {
    console.error("Error caching market prices:", error);
  }
}

/**
 * Fetch market prices from ESI API
 */
async function fetchMarketPrices(etag?: string): Promise<MarketPrice[] | null> {
  try {
    const headers: Record<string, string> = {
      Accept: "application/json",
      "X-Compatibility-Date": "2025-08-26",
    };

    // Use If-None-Match header to check if data has changed
    if (etag) {
      headers["If-None-Match"] = etag;
    }

    const response = await fetch(`${ESI_BASE_URL}/markets/prices`, {
      headers,
    });

    // 304 means data hasn't changed, use cached version
    if (response.status === 304) {
      return null;
    }

    if (!response.ok) {
      throw new Error(
        `ESI API error: ${response.status} ${response.statusText}`
      );
    }

    const prices: MarketPrice[] = await response.json();
    const newEtag = response.headers.get("ETag") || undefined;

    // Cache the new data
    cachePrices(prices, newEtag);

    return prices;
  } catch (error) {
    console.error("Error fetching market prices from ESI:", error);
    throw error;
  }
}

/**
 * Get market prices with caching strategy
 */
export async function getMarketPrices(): Promise<MarketPrice[]> {
  // First, try to get cached data
  const cached = getCachedPrices();

  if (cached) {
    // We have valid cached data, but also check for updates in background
    // This ensures we always have data immediately available
    fetchMarketPrices(cached.etag)
      .then((newPrices) => {
        if (newPrices) {
          console.log("Market prices updated in background");
        }
      })
      .catch((error) => {
        console.warn("Background price update failed:", error);
      });

    return cached.prices;
  }

  // No cached data, fetch fresh data
  try {
    const prices = await fetchMarketPrices();
    if (prices) {
      return prices;
    }

    // This shouldn't happen, but return empty array as fallback
    return [];
  } catch (error) {
    console.error("Failed to fetch market prices:", error);
    return [];
  }
}

/**
 * Get price for a specific type ID
 */
export async function getTypePrice(
  typeId: number
): Promise<MarketPrice | null> {
  try {
    const prices = await getMarketPrices();
    return prices.find((price) => price.type_id === typeId) || null;
  } catch (error) {
    console.error(`Error getting price for type ${typeId}:`, error);
    return null;
  }
}

/**
 * Format ISK price with proper formatting
 */
export function formatISK(amount: number): string {
  if (amount >= 1e9) {
    return `${(amount / 1e9).toFixed(2)}B ISK`;
  } else if (amount >= 1e6) {
    return `${(amount / 1e6).toFixed(2)}M ISK`;
  } else if (amount >= 1e3) {
    return `${(amount / 1e3).toFixed(2)}K ISK`;
  } else {
    return `${amount.toFixed(2)} ISK`;
  }
}

/**
 * Clear cached market prices (useful for testing)
 */
export function clearPriceCache(): void {
  localStorage.removeItem(CACHE_KEY);
}
