"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Spinner } from "@heroui/react";
import { getPreviewPlayer, useDesignerStore } from "@/lib/designer/store";
import { useGenerationSession } from "@/lib/designer/generation-session";
import { AI_MASTER_BOARD } from "@/lib/designer/typography";
import { getDesignerProduct } from "@/lib/designer/products";
import { ApprovedLogoOverlay } from "./approved-logo-overlay";
import { UniformTypographyOverlay } from "./uniform-typography-overlay";
import { ProductSilhouette } from "./product-silhouette";
import { cn } from "@/lib/utils";

const ease = [0.22, 1, 0.36, 1] as const;

export function GarmentCanvas() {
  const s = useDesignerStore();
  const artwork = s.artwork[s.view] || s.artwork.front || s.artwork.back;
  const player = getPreviewPlayer(s);
  const awaitingChoice = s.concepts.length > 0 && !s.selectedConceptId;
  const { busy, stage, kind } = useGenerationSession();
  const reduceMotion = useReducedMotion();
  const product = getDesignerProduct(s.productId);
  const boardViewBox = s.view === "front"
    ? `0 0 ${AI_MASTER_BOARD.viewWidth} ${AI_MASTER_BOARD.height}`
    : `${AI_MASTER_BOARD.viewWidth} 0 ${AI_MASTER_BOARD.viewWidth} ${AI_MASTER_BOARD.height}`;
  const selectedConcept = s.concepts.find((concept) => concept.id === s.selectedConceptId);

  return (
    <section className="relative h-full w-full overflow-hidden rounded-[20px] bg-[#f8f8f5] ring-1 ring-black/[0.05] md:rounded-[28px]">
      <motion.div
        id="production-canvas"
        className="absolute inset-0 flex min-h-0 items-center justify-center overflow-hidden bg-[#f8f8f5]"
        initial={reduceMotion ? false : { opacity: 0.85, scale: 0.998 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: reduceMotion ? 0 : 0.22, ease }}
      >
        {artwork ? (
          <svg
            viewBox={`0 0 ${AI_MASTER_BOARD.viewWidth} ${AI_MASTER_BOARD.height}`}
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label={`${s.view === "front" ? "Front" : "Back"} uniform preview with exact customer typography`}
            className="h-full w-full"
            data-production-view={s.view}
            data-master-crop={s.view}
          >
            <rect x="0" y="0" width={AI_MASTER_BOARD.viewWidth} height={AI_MASTER_BOARD.height} fill="#f8f8f5" />
            <svg
              x="56"
              y="54"
              width="656"
              height="876"
              viewBox={boardViewBox}
              preserveAspectRatio="xMidYMid meet"
              overflow="hidden"
              data-fitted-uniform-view="true"
            >
              <image
                href={artwork}
                x="0"
                y="0"
                width={AI_MASTER_BOARD.width}
                height={AI_MASTER_BOARD.height}
                preserveAspectRatio="none"
              />
              <ApprovedLogoOverlay view={s.view} logoUrl={s.logoUrl} />
              <UniformTypographyOverlay
                artworkUrl={artwork}
                view={s.view}
                garmentType={s.garmentType}
                teamName={s.teamName}
                playerName={player?.name}
                playerNumber={player?.number}
                fontFamily={s.font}
                colors={s.colors}
                coordinateSpace="board"
                typographyProfile={product?.typographyProfile}
              />
            </svg>
          </svg>
        ) : awaitingChoice ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white px-6 text-center">
            <p className="m-0 text-[13px] font-semibold tracking-[-0.01em] md:text-[15px]">
              {s.concepts.length} concepts ready
            </p>
            <p className="m-0 max-w-[22rem] text-[11.5px] leading-snug text-muted md:text-[12.5px]">
              Pick the direction you like best and it will open here at full size, ready to refine.
            </p>
          </div>
        ) : (
          <div
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-white px-6 text-center"
            data-product-preview={product?.id || "unknown"}
            data-preview-family={product?.previewFamily || "unknown"}
          >
            <div className="h-36 w-36 md:h-44 md:w-44" aria-hidden>
              {product ? (
                <ProductSilhouette family={product.previewFamily} accent={product.accent} title="" />
              ) : null}
            </div>
            <div>
              <p className="m-0 text-[13px] font-semibold tracking-[-0.01em] md:text-[15px]">
                {product ? product.name : "Choose a product"}
              </p>
              <p className="m-0 mx-auto mt-1 max-w-[24rem] text-[11.5px] leading-snug text-muted md:text-[12.5px]">
                {product
                  ? `${product.sport} · ${product.category} — describe the design and generate concepts to see it visualized.`
                  : "Select a product to preview it here."}
              </p>
            </div>
          </div>
        )}
      </motion.div>

      {artwork ? (
        <div className="absolute left-3 top-3 z-10 flex max-w-[calc(100%-150px)] items-center gap-1.5 md:left-4 md:top-4 md:max-w-[60%]">
          <span className="flex min-h-8 shrink-0 items-center gap-1.5 rounded-full border border-black/[0.07] bg-white/92 px-2.5 text-[9px] font-bold text-foreground/75 shadow-sm backdrop-blur md:text-[10px]">
            <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden />
            GPT IMAGE 2
          </span>
          <span className="hidden min-h-8 items-center rounded-full border border-black/[0.07] bg-white/92 px-2.5 text-[9px] font-semibold text-muted shadow-sm backdrop-blur sm:flex md:text-[10px]">
            Exact app typography
          </span>
          {selectedConcept ? (
            <span className="hidden min-h-8 min-w-0 items-center truncate rounded-full border border-black/[0.07] bg-white/92 px-2.5 text-[9px] font-semibold text-muted shadow-sm backdrop-blur md:flex md:text-[10px]">
              {selectedConcept.label}
            </span>
          ) : null}
        </div>
      ) : null}

      {artwork ? (
        <div className="absolute right-3 top-3 z-10 flex rounded-full border border-black/[0.08] bg-white/92 p-1 shadow-sm backdrop-blur md:right-4 md:top-4">
          {(["front", "back"] as const).map((view) => (
            <button
              key={view}
              type="button"
              aria-pressed={s.view === view}
              onClick={() => s.setView(view)}
              className={cn(
                "min-h-8 rounded-full px-3 text-[10px] font-semibold capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/15 md:text-[11px]",
                s.view === view ? "bg-[#181816] text-white" : "text-muted hover:text-foreground",
              )}
            >
              {view}
            </button>
          ))}
        </div>
      ) : null}

      <AnimatePresence>
        {busy ? (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            className="absolute inset-0 z-20 flex items-center justify-center bg-[#f8f8f5]/72 px-6 pb-20 backdrop-blur-[2px]"
            role="status"
            aria-live="polite"
          >
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-black/[0.08] bg-white px-6 py-5">
              <Spinner size="sm" />
              <p className="m-0 text-[13px] font-semibold tracking-[-0.01em]">
                {stage || (kind === "refine" ? "Updating uniform…" : "Generating uniform…")}
              </p>
              <p className="m-0 max-w-[260px] text-center text-[11px] text-muted">{kind === "refine" ? "Editing the selected master while preserving its design language." : "Rendering exactly one front kit and one matching back kit with GPT Image 2."}</p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}
