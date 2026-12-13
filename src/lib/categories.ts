/**
 * Product categories exactly as grouped in the Prestige price list:
 * 1. TOILET ROLLS 2PLY
 * 2. PRESTIGE TENDER - 3 PLY RANGE
 * 3. KITCHEN TOWELS
 * 4. SUPER SOFT NAPKINS
 * 5. FACE TISSUES
 * 6. HRT ROLL, 'M' FOLD, C-FOLD, L-FOLD
 */
export interface ProductCategory {
  id: string;
  label: string;
  description: string;
}

export const CATEGORIES: ProductCategory[] = [
  {
    id: "toilet-rolls-2ply",
    label: "Toilet Rolls 2 Ply",
    description: "Soft, strong 2-ply toilet rolls for everyday comfort.",
  },
  {
    id: "prestige-tender-3ply",
    label: "Prestige Tender – 3 Ply Range",
    description: "Premium 3-ply softness — gentle, hygienic and skin friendly.",
  },
  {
    id: "kitchen-towels",
    label: "Kitchen Towels",
    description: "Highly absorbent kitchen rolls for spills, wiping and cleaning.",
  },
  {
    id: "super-soft-napkins",
    label: "Super Soft Napkins",
    description: "Feather-soft napkins for dining, parties, events and everyday use.",
  },
  {
    id: "face-tissues",
    label: "Face Tissues",
    description: "Ultra-soft facial tissues, gentle on skin for face and everyday use.",
  },
  {
    id: "hrt-mfold",
    label: "HRT Roll / M-Fold",
    description: "Commercial bulk rolls and M-fold tissues for offices, hotels and institutions.",
  },
];

export function getCategoryLabel(categoryId?: string | null): string {
  if (!categoryId) return "Prestige";
  const found = CATEGORIES.find((c) => c.id === categoryId);
  if (found) return found.label;
  return categoryId
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export interface CategoryGroup<T> {
  category: string;
  label: string;
  description: string;
  products: T[];
}

/** Groups products into the 6 price-list categories, in price-list order. */
export function groupProductsByCategory<T extends { category: string }>(
  products: T[]
): CategoryGroup<T>[] {
  const groups: CategoryGroup<T>[] = CATEGORIES.map((c) => ({
    category: c.id,
    label: c.label,
    description: c.description,
    products: products.filter((p) => p.category === c.id),
  })).filter((g) => g.products.length > 0);

  // Any legacy/unknown categories are appended at the end so nothing is hidden.
  const known = new Set(CATEGORIES.map((c) => c.id));
  const unknown = [...new Set(products.map((p) => p.category))].filter(
    (cat) => !known.has(cat)
  );
  for (const cat of unknown) {
    groups.push({
      category: cat,
      label: getCategoryLabel(cat),
      description: "",
      products: products.filter((p) => p.category === cat),
    });
  }

  return groups;
}
