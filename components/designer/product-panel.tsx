"use client";

import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Search } from "lucide-react";
import { DESIGNER_PRODUCTS, formatProductPrice, getDesignerProduct } from "@/lib/designer/products";
import { useDesignerStore } from "@/lib/designer/store";
import { ProductSilhouette } from "./product-silhouette";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

export function ProductPanel() {
  const s = useDesignerStore();
  const reduceMotion = useReducedMotion();
  const [query, setQuery] = useState("");
  const [sport, setSport] = useState<string>("All");

  const sports = useMemo(() => {
    const ordered: string[] = [];
    for (const product of DESIGNER_PRODUCTS) {
      if (!ordered.includes(product.sport)) ordered.push(product.sport);
    }
    return ["All", ...ordered];
  }, []);

  const products = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return DESIGNER_PRODUCTS.filter((product) => {
      if (sport !== "All" && product.sport !== sport) return false;
      if (!needle) return true;
      return `${product.name} ${product.description} ${product.sport} ${product.category}`
        .toLowerCase()
        .includes(needle);
    });
  }, [query, sport]);

  const selected = s.productId ? getDesignerProduct(s.productId) : undefined;

  return (
    <section className="flex w-full min-w-0 flex-col gap-3" aria-label="Product browser">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search products…"
          aria-label="Search products"
          className="min-h-10 w-full rounded-xl bg-black/[0.035] pl-9 pr-3 text-[12px] outline-none placeholder:text-muted/70 focus-visible:ring-2 focus-visible:ring-foreground/15"
        />
      </div>

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" role="group" aria-label="Filter by sport">
        {sports.map((option) => {
          const active = sport === option;
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => setSport(option)}
              className={cn(
                "min-h-8 shrink-0 rounded-full px-3 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/15",
                active ? "bg-[#181816] text-white" : "bg-black/[0.035] text-muted hover:text-foreground",
              )}
            >
              {option}
            </button>
          );
        })}
      </div>

      <p className="m-0 px-0.5 text-[10px] font-medium tabular-nums text-muted" role="status">
        {products.length} of {DESIGNER_PRODUCTS.length} products
        {selected ? ` · Selected: ${selected.name}` : null}
      </p>

      {products.length === 0 ? (
        <p className="m-0 rounded-xl bg-black/[0.025] px-3 py-6 text-center text-[11px] text-muted">
          No products match “{query}”. Try a different search or sport.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2" data-product-grid="true">
          {products.map((product) => {
            const active = s.productId === product.id;
            return (
              <motion.button
                key={product.id}
                type="button"
                aria-pressed={active}
                aria-label={`${product.name}, ${product.category}, ${formatProductPrice(product.price)}`}
                onClick={() => s.selectProduct(product.id)}
                whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                transition={{ duration: reduceMotion ? 0 : 0.16, ease }}
                data-product-card={product.id}
                className={cn(
                  "group flex min-h-14 flex-col overflow-hidden rounded-xl border bg-white text-left transition-[border-color,box-shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/15",
                  active
                    ? "border-[#181816] shadow-[0_4px_16px_rgba(0,0,0,0.08)] ring-1 ring-[#181816]"
                    : "border-black/[0.06] hover:border-black/[0.14]",
                )}
              >
                <span className="relative block h-20 w-full bg-[#f6f5f1] p-2">
                  <ProductSilhouette family={product.previewFamily} accent={product.accent} title={`${product.name} preview`} />
                  {active ? (
                    <span className="absolute right-1.5 top-1.5 rounded-full bg-[#181816] px-2 py-0.5 text-[8.5px] font-bold text-white">
                      SELECTED
                    </span>
                  ) : null}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 px-2.5 pb-2.5 pt-2">
                  <span className="block truncate text-[12px] font-semibold tracking-[-0.01em]">{product.name}</span>
                  <span className="block truncate text-[9.5px] font-medium text-muted">
                    {product.sport} · {product.category}
                  </span>
                  <span className="mt-0.5 block text-[10.5px] font-semibold tabular-nums text-foreground/80">
                    {formatProductPrice(product.price)}
                  </span>
                </span>
              </motion.button>
            );
          })}
        </div>
      )}
    </section>
  );
}
