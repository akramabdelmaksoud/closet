import { CATEGORY_GROUPS, getCategory } from "@/lib/constants/categories";
import { OCCASION_LABEL } from "@/lib/constants/styles";
import type { ClothingItem, Outfit } from "@/lib/types";
import { colorName, nearestNamedColor } from "./color";

export function costPerWear(item: ClothingItem): number | null {
  if (item.price == null) return null;
  return item.price / Math.max(1, item.wearCount);
}

export function closetAnalytics(items: ClothingItem[], outfits: Outfit[]) {
  const priced = items.filter((i) => i.price != null);
  const totalValue = priced.reduce((s, i) => s + (i.price ?? 0), 0);
  const totalWears = items.reduce((s, i) => s + i.wearCount, 0);
  const avgCpw = priced.length
    ? priced.reduce((s, i) => s + (costPerWear(i) ?? 0), 0) / priced.length
    : null;

  const byWear = [...items].sort((a, b) => b.wearCount - a.wearCount);
  const mostWorn = byWear.slice(0, 6);
  const leastWorn = [...items].sort((a, b) => a.wearCount - b.wearCount || +new Date(a.createdAt) - +new Date(b.createdAt)).slice(0, 6);

  const bestValue = priced
    .filter((i) => i.wearCount > 0)
    .sort((a, b) => (costPerWear(a) ?? 0) - (costPerWear(b) ?? 0))
    .slice(0, 5);

  const colorMap = new Map<string, { name: string; hex: string; count: number; wears: number }>();
  for (const i of items) {
    const n = nearestNamedColor(i.primaryColor);
    const cur = colorMap.get(n.name) ?? { name: n.name, hex: n.hex, count: 0, wears: 0 };
    cur.count += 1;
    cur.wears += i.wearCount;
    colorMap.set(n.name, cur);
  }
  const favoriteColors = Array.from(colorMap.values())
    .map((c) => ({ ...c, weight: c.count + c.wears * 0.25 }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 7);

  const brandMap = new Map<string, { brand: string; count: number; value: number; wears: number }>();
  for (const i of items) {
    if (!i.brand) continue;
    const cur = brandMap.get(i.brand) ?? { brand: i.brand, count: 0, value: 0, wears: 0 };
    cur.count += 1;
    cur.value += i.price ?? 0;
    cur.wears += i.wearCount;
    brandMap.set(i.brand, cur);
  }
  const favoriteBrands = Array.from(brandMap.values()).sort((a, b) => b.count - a.count || b.value - a.value).slice(0, 6);

  const groups = CATEGORY_GROUPS.map((g) => ({
    key: g.key,
    label: g.label,
    count: items.filter((i) => i.group === g.key).length,
    value: items.filter((i) => i.group === g.key).reduce((s, i) => s + (i.price ?? 0), 0),
  })).filter((g) => g.count > 0);

  const occasionMap = new Map<string, number>();
  for (const o of outfits) {
    const k = o.occasion ? OCCASION_LABEL[o.occasion] : "Unassigned";
    occasionMap.set(k, (occasionMap.get(k) ?? 0) + 1);
  }
  const scored = outfits.filter((o) => o.score != null);

  const itemUsage = new Map<string, number>();
  for (const o of outfits) for (const id of o.itemIds) itemUsage.set(id, (itemUsage.get(id) ?? 0) + 1);
  const mostStyled = Array.from(itemUsage.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, n]) => ({ item: items.find((i) => i.id === id), uses: n }))
    .filter((x): x is { item: ClothingItem; uses: number } => !!x.item);

  const utilization = items.length ? items.filter((i) => i.wearCount > 0).length / items.length : 0;

  return {
    itemCount: items.length,
    totalValue,
    totalWears,
    avgCpw,
    mostWorn,
    leastWorn,
    bestValue,
    favoriteColors,
    favoriteBrands,
    groups,
    utilization,
    outfitStats: {
      total: outfits.length,
      favorites: outfits.filter((o) => o.favorite).length,
      avgScore: scored.length ? Math.round(scored.reduce((s, o) => s + (o.score ?? 0), 0) / scored.length) : null,
      byOccasion: Array.from(occasionMap.entries()).map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count),
      mostStyled,
    },
  };
}

export function describeItem(i: ClothingItem) {
  return `${colorName(i.primaryColor)} ${getCategory(i.category).label.replace(/s$/, "").toLowerCase()}`;
}
