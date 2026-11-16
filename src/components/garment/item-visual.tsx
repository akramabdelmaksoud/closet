import type { ClothingItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { GarmentArt } from "./garment-art";

/** Photo when available, editorial illustration otherwise. */
export function ItemVisual({ item, className, imgClassName }: { item: Pick<ClothingItem, "images" | "category" | "primaryColor" | "colors" | "pattern" | "name">; className?: string; imgClassName?: string }) {
  const src = item.images[0];
  return (
    <div className={cn("relative overflow-hidden bg-gradient-to-br from-white to-ice-soft", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={item.name} loading="lazy" decoding="async" className={cn("h-full w-full object-cover", imgClassName)} />
      ) : (
        <GarmentArt category={item.category} color={item.primaryColor} accent={item.colors[1]} pattern={item.pattern} className="p-[8%]" />
      )}
    </div>
  );
}
