"use client";

import { useState, useEffect } from "react";
import { Info } from "lucide-react";
import { getTypePrice, formatISK } from "@/lib/market-prices";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { MarketPrice } from "@/types";

interface PriceDisplayProps {
  typeId: number;
  className?: string;
}

/**
 * Component to display EVE market prices for a specific type
 */
const PriceDisplay = ({ typeId, className = "" }: PriceDisplayProps) => {
  const [price, setPrice] = useState<MarketPrice | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const loadPrice = async () => {
      try {
        setLoading(true);
        setError(false);
        const priceData = await getTypePrice(typeId);
        setPrice(priceData);
      } catch (err) {
        console.error(`Error loading price for type ${typeId}:`, err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    loadPrice();
  }, [typeId]);

  if (loading) {
    return (
      <div
        className={`text-xs text-muted-foreground animate-pulse ${className}`}
      >
        Loading price...
      </div>
    );
  }

  if (error || !price) {
    return (
      <div className={`text-xs text-muted-foreground ${className}`}>
        Price unavailable
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className={`text-xs ${className} flex gap-4`}>
        <div className="text-muted-foreground flex items-center gap-1">
          Market Price:
        </div>
        <div className="font-medium text-green-600 dark:text-green-400 mr-4">
          {formatISK(price.average_price)}
        </div>
        {price.adjusted_price !== price.average_price && (
          <div className="flex items-center gap-2">
            <div className="text-muted-foreground">
              Adj: {formatISK(price.adjusted_price)}
            </div>
            <Tooltip delayDuration={500}>
              <TooltipTrigger asChild>
                <Info className="size-3 text-muted-foreground cursor-help" />
              </TooltipTrigger>
              <TooltipContent side="right" className="max-w-xs">
                <p className="text-sm">
                  Average Price (1 month) is a price which is calculated in-game
                  based on all trades across the New Eden. It&apos;s a 30-day
                  rolling average price.
                  <br />
                  <br />
                  Adjusted Price (1 month) is similar to average price, but it
                  has some undisclosed modifications targeted to prevent it from
                  being manipulated by players. Adjusted price is used inside
                  the EVE Online game to calculate manufacturing costs.
                </p>
              </TooltipContent>
            </Tooltip>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
};

export default PriceDisplay;
