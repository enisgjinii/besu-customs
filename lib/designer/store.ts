"use client";

import { create } from "zustand";
import { z } from "zod";
import { persist } from "zustand/middleware";
import { getDesignerProduct } from "./products";
import type {
  ActivePiece,
  DesignConcept,
  DesignerState,
  DesignerStep,
  GarmentType,
  GarmentView,
  GenerationVersion,
  RosterPlayer,
} from "./types";

export const DESIGNER_FONT_FAMILY = "Open Sans, ui-sans-serif, system-ui, sans-serif";

function createInitialState(): DesignerState {
  const product = getDesignerProduct("basketball-uniform");
  return {
    activeStep: 0,
    productId: product?.id || "basketball-uniform",
    style: "modern",
    sport: product?.sport || "Basketball",
    garmentType: product?.garmentType || "uniform",
    view: "front",
    activePiece: "jersey",
    prompt: "",
    inspiration: "",
    correction: "",
    teamName: "",
    font: DESIGNER_FONT_FAMILY,
    colors: { primary: "#101820", secondary: "#d4af37", accent: "#ffffff" },
    colorsEnabled: false,
    artwork: {},
    concepts: [],
    conceptCount: 4,
    selectedConceptId: undefined,
    transforms: {
      front: { scale: 1, x: 0, y: 0, rotation: 0 },
      back: { scale: 1, x: 0, y: 0, rotation: 0 },
    },
    textTransforms: {
      front: { scale: 1, x: 0, y: 0 },
      back: { scale: 1, x: 0, y: 0 },
    },
    logoUrl: undefined,
    logoTransform: { scale: 1, x: 0, y: 0 },
    history: [],
    roster: [],
    previewPlayerId: undefined,
    customer: { name: "", email: "", phone: "", notes: "" },
    layout: "kit",
  };
}

const initial = createInitialState();

function stripInlineAssetUrl(url: string | undefined) {
  return url?.startsWith("data:") ? undefined : url;
}

const colorsSchema = z.object({ primary: z.string().regex(/^#[a-f0-9]{6}$/i), secondary: z.string().regex(/^#[a-f0-9]{6}$/i), accent: z.string().regex(/^#[a-f0-9]{6}$/i) });
const safeUrl = z.string().url().refine((value) => /^https?:/.test(value));
const conceptSchema = z.object({
  id: z.string(), label: z.string(), direction: z.string(), prompt: z.string(),
  assetUrl: safeUrl, colors: colorsSchema, colorsEnabled: z.boolean(), createdAt: z.string(), designId: z.string(),
});
const rosterSchema = z.object({
  id: z.string(), name: z.string().max(60), number: z.string().max(3),
  topSize: z.string(), shortsSize: z.string(), quantity: z.number().int().min(1).max(999),
});
const historySchema = z.object({
  id: z.string().min(1).max(100), prompt: z.string().max(1600),
  correction: z.string().max(400).optional(), colors: colorsSchema, assetUrl: safeUrl,
  createdAt: z.string().datetime(), garmentType: z.enum(["jersey", "shorts", "uniform", "accessory"]),
  view: z.enum(["front", "back"]), mode: z.enum(["generate", "refine", "color_variation"]).optional(),
});

/** Validate persisted state even when its schema version matches the current version. */
export function sanitizePersistedDesignerState(value: unknown): DesignerState {
  const fresh = createInitialState();
  if (!value || typeof value !== "object") return fresh;
  const source = value as Record<string, unknown>;
  const product = typeof source.productId === "string" ? getDesignerProduct(source.productId) : undefined;
  const result = { ...fresh };
  for (const field of ["teamName", "prompt", "inspiration", "correction"] as const) {
    if (typeof source[field] === "string") result[field] = source[field].slice(0, field === "teamName" ? 60 : 800);
  }
  const colors = colorsSchema.safeParse(source.colors);
  if (colors.success) result.colors = colors.data;
  result.colorsEnabled = source.colorsEnabled === true;
  if (["modern", "minimal", "geometric", "retro", "aggressive"].includes(String(source.style))) result.style = source.style as DesignerState["style"];
  if ([1, 2, 3, 4].includes(Number(source.conceptCount))) result.conceptCount = Number(source.conceptCount) as DesignerState["conceptCount"];
  if (source.view === "back") result.view = "back";
  if (Array.isArray(source.roster)) result.roster = source.roster.flatMap((row) => { const parsed = rosterSchema.safeParse(row); return parsed.success ? [parsed.data] : []; }).slice(0, 200);
  if (typeof source.previewPlayerId === "string" && result.roster.some(row => row.id === source.previewPlayerId)) result.previewPlayerId = source.previewPlayerId;
  if (source.customer && typeof source.customer === "object") {
    const customer = source.customer as Record<string, unknown>;
    for (const field of ["name", "email", "phone", "notes"] as const) if (typeof customer[field] === "string") result.customer[field] = customer[field].slice(0, field === "notes" ? 4000 : 200);
  }
  const logo = safeUrl.safeParse(source.logoUrl);
  if (logo.success) result.logoUrl = logo.data;
  if (!product) return result;
  result.productId = product.id; result.sport = product.sport; result.garmentType = product.garmentType;
  result.activePiece = product.garmentType === "shorts" ? "shorts" : "jersey";
  if (Array.isArray(source.concepts)) result.concepts = source.concepts.flatMap((item) => { const parsed = conceptSchema.safeParse(item); return parsed.success ? [parsed.data] : []; }).slice(0, 4);
  const selected = result.concepts.find((item) => item.id === source.selectedConceptId);
  if (selected && source.artwork && typeof source.artwork === "object") {
    const artwork = source.artwork as Record<string, unknown>;
    const front = safeUrl.safeParse(artwork.front);
    const back = safeUrl.safeParse(artwork.back);
    if (front.success && back.success && front.data === back.data) {
      result.selectedConceptId = selected.id;
      result.artwork = { front: front.data, back: back.data };
      result.designId = typeof source.designId === "string" ? source.designId : selected.designId;
      if (Array.isArray(source.history)) result.history = source.history.flatMap(item => {
        const parsed = historySchema.safeParse(item);
        return parsed.success && parsed.data.garmentType === product.garmentType ? [parsed.data] : [];
      }).slice(0, 12);
    }
  }
  result.activeStep = Math.max(0, Math.min(result.selectedConceptId ? 4 : result.concepts.length ? 2 : 1, Number(source.activeStep) || 0)) as DesignerStep;
  return result;
}

type Actions = {
  patch: (value: Partial<DesignerState>) => void;
  setStep: (step: DesignerStep) => void;
  selectProduct: (productId: string) => void;
  setGarment: (garmentType: GarmentType) => void;
  setView: (view: GarmentView) => void;
  setActivePiece: (piece: ActivePiece) => void;
  setTransform: (value: Partial<DesignerState["transforms"]["front"]>) => void;
  setTextTransform: (value: Partial<DesignerState["textTransforms"]["front"]>) => void;
  setLogoTransform: (value: Partial<DesignerState["logoTransform"]>) => void;
  setLogo: (logoUrl: string | undefined) => void;
  setConcepts: (concepts: DesignConcept[]) => void;
  selectConcept: (conceptId: string) => void;
  addVersion: (version: GenerationVersion) => void;
  restoreVersion: (version: GenerationVersion) => void;
  addPlayer: () => void;
  updatePlayer: (id: string, value: Partial<RosterPlayer>) => void;
  removePlayer: (id: string) => void;
  setPreviewPlayer: (id: string | undefined) => void;
  reset: () => void;
};

export const useDesignerStore = create<DesignerState & Actions>()(
  persist(
    (set) => ({
      ...initial,
      patch: (value) => set(value),
      setStep: (activeStep) => set({ activeStep }),
      selectProduct: (productId) => {
        const product = getDesignerProduct(productId);
        if (!product) return;
        set({
          productId: product.id,
          sport: product.sport,
          garmentType: product.garmentType,
          activePiece: product.garmentType === "shorts" ? "shorts" : "jersey",
          concepts: [],
          selectedConceptId: undefined,
          artwork: {},
          history: [],
          designId: undefined,
        });
      },
      setGarment: (garmentType) => set({
        garmentType,
        activePiece: garmentType === "shorts" ? "shorts" : "jersey",
        concepts: [],
        selectedConceptId: undefined,
        artwork: {},
        history: [],
        designId: undefined,
      }),
      setView: (view) => set({ view }),
      setActivePiece: (activePiece) => set({ activePiece }),
      setTransform: (value) =>
        set((s) => ({
          transforms: { ...s.transforms, [s.view]: { ...s.transforms[s.view], ...value } },
        })),
      setTextTransform: (value) =>
        set((s) => ({
          textTransforms: { ...s.textTransforms, [s.view]: { ...s.textTransforms[s.view], ...value } },
        })),
      setLogoTransform: (value) => set((s) => ({ logoTransform: { ...s.logoTransform, ...value } })),
      setLogo: (logoUrl) => set({ logoUrl, logoTransform: { scale: 1, x: 0, y: 0 } }),
      setConcepts: (concepts) => set({ concepts, selectedConceptId: undefined, artwork: {}, history: [], designId: undefined }),
      selectConcept: (conceptId) =>
        set((s) => {
          const concept = s.concepts.find((item) => item.id === conceptId);
          if (!concept) return {};
          return {
            selectedConceptId: concept.id,
            artwork: { front: concept.assetUrl, back: concept.assetUrl },
            colors: concept.colors,
            colorsEnabled: concept.colorsEnabled,
            designId: concept.designId,
            history: [],
            correction: "",
          };
        }),
      addVersion: (version) =>
        set((s) => ({
          artwork: { front: version.assetUrl, back: version.assetUrl },
          designId: s.designId || version.id,
          colors: version.colors,
          history: [version, ...s.history].slice(0, 12),
          correction: "",
        })),
      restoreVersion: (v) =>
        set((s) => ({
          garmentType: v.garmentType,
          view: v.view,
          colors: v.colors,
          artwork: { front: v.assetUrl, back: v.assetUrl },
          designId: s.designId || v.id,
        })),
      addPlayer: () =>
        set((s) => {
          const player: RosterPlayer = {
            id: crypto.randomUUID(),
            name: "",
            number: "",
            topSize: "M",
            shortsSize: "M",
            quantity: 1,
          };
          return { roster: [...s.roster, player], previewPlayerId: s.previewPlayerId || player.id };
        }),
      updatePlayer: (id, value) =>
        set((s) => ({ roster: s.roster.map((p) => (p.id === id ? { ...p, ...value } : p)) })),
      removePlayer: (id) =>
        set((s) => {
          const roster = s.roster.filter((p) => p.id !== id);
          return {
            roster,
            previewPlayerId: s.previewPlayerId === id ? roster[0]?.id : s.previewPlayerId,
          };
        }),
      setPreviewPlayer: (previewPlayerId) => set({ previewPlayerId }),
      reset: () => set(createInitialState()),
    }),
    {
      name: "besu-direct-ai-designer-v1",
      // v6 introduces the canonical 30+ product catalog: productIds are
      // validated against it and stale generated assets from unmapped products
      // are discarded so old localStorage can never crash the designer.
      version: 7,
      merge: (persisted, current) => ({ ...current, ...sanitizePersistedDesignerState(persisted) }),
      migrate: (persisted, persistedVersion) => {
        const source = (persisted || {}) as Partial<DesignerState>;
        const fresh = createInitialState();
        const catalogProduct = typeof source.productId === "string"
          ? getDesignerProduct(source.productId)
          : undefined;
        const legacyBoard = (Array.isArray(source.concepts) ? source.concepts : []).some((concept) => concept?.id === "studio-board");

        // Old generated boards can contain an AI-rendered team wordmark. Clear only generated assets
        // during the v5 migration so the next render uses the no-text artwork contract without
        // duplicating the exact app typography layer. Preserve the customer's inputs and roster.
        if (legacyBoard || persistedVersion < 5) {
          return {
            ...fresh,
            activeStep: catalogProduct ? 1 : 0,
            productId: catalogProduct ? catalogProduct.id : fresh.productId,
            style: source.style || fresh.style,
            sport: catalogProduct ? catalogProduct.sport : fresh.sport,
            garmentType: catalogProduct ? catalogProduct.garmentType : fresh.garmentType,
            activePiece: catalogProduct
              ? catalogProduct.garmentType === "shorts" ? "shorts" : "jersey"
              : fresh.activePiece,
            prompt: source.prompt || "",
            inspiration: source.inspiration || "",
            teamName: source.teamName || "",
            colors: { ...fresh.colors, ...(source.colors || {}) },
            colorsEnabled: Boolean(source.colorsEnabled),
            conceptCount: ([1, 2, 3, 4] as const).includes(Number(source.conceptCount) as 1 | 2 | 3 | 4)
              ? (Number(source.conceptCount) as 1 | 2 | 3 | 4)
              : 4,
            logoUrl: stripInlineAssetUrl(source.logoUrl),
            logoTransform: { ...fresh.logoTransform, ...(source.logoTransform || {}) },
            roster: Array.isArray(source.roster) ? source.roster : [],
            previewPlayerId: source.previewPlayerId,
            customer: { ...fresh.customer, ...(source.customer || {}) },
          } as DesignerState;
        }

        return {
          ...fresh,
          ...source,
          // v6: the productId must exist in the canonical catalog. Unmapped
          // products fall back to the default and drop stale generated assets
          // so a renamed/removed product can never show another product's art.
          productId: catalogProduct ? catalogProduct.id : fresh.productId,
          sport: catalogProduct ? catalogProduct.sport : fresh.sport,
          garmentType: catalogProduct ? catalogProduct.garmentType : fresh.garmentType,
          activePiece: catalogProduct
            ? catalogProduct.garmentType === "shorts" ? "shorts" : "jersey"
            : fresh.activePiece,
          concepts: catalogProduct && Array.isArray(source.concepts) ? source.concepts.slice(0, 4) : [],
          selectedConceptId: catalogProduct ? source.selectedConceptId : undefined,
          artwork: catalogProduct && source.artwork ? source.artwork : {},
          history: catalogProduct && Array.isArray(source.history) ? source.history.slice(0, 12) : [],
          designId: catalogProduct ? source.designId : undefined,
          activeStep: (() => {
            const saved = Number(source.activeStep);
            if (saved >= 4) return 4 as DesignerStep;
            if (saved === 3) return 3 as DesignerStep;
            if (saved === 2) return 2 as DesignerStep;
            if (saved === 1) return 1 as DesignerStep;
            return 0 as DesignerStep;
          })(),
          conceptCount: ([1, 2, 3, 4] as const).includes(Number(source.conceptCount) as 1 | 2 | 3 | 4)
            ? (Number(source.conceptCount) as 1 | 2 | 3 | 4)
            : 4,
          roster: Array.isArray(source.roster) ? source.roster : [],
          customer: { ...fresh.customer, ...(source.customer || {}) },
          colors: { ...fresh.colors, ...(source.colors || {}) },
          font: DESIGNER_FONT_FAMILY,
          layout: "kit",
        } as DesignerState;
      },
      partialize: (s) => {
        const entries = Object.fromEntries(
          Object.entries(s).filter(([, v]) => typeof v !== "function"),
        ) as DesignerState;
        return {
          ...entries,
          concepts: s.concepts.map((concept) => ({
            ...concept,
            assetUrl: stripInlineAssetUrl(concept.assetUrl) || "",
          })),
          artwork: {
            front: stripInlineAssetUrl(s.artwork.front),
            back: stripInlineAssetUrl(s.artwork.back),
          },
          history: s.history.map((version) => ({
            ...version,
            assetUrl: stripInlineAssetUrl(version.assetUrl) || "",
          })),
          logoUrl: stripInlineAssetUrl(s.logoUrl),
        };
      },
    },
  ),
);

export function getPreviewPlayer(state: DesignerState): RosterPlayer | undefined {
  if (state.previewPlayerId) {
    const match = state.roster.find((p) => p.id === state.previewPlayerId);
    if (match) return match;
  }
  return state.roster[0];
}
