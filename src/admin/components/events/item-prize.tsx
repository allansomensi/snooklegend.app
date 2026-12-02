"use client";

import { Trophy } from "lucide-react";
import { ItemLabel, useCatalog } from "@/admin/components/items";
import { useLocale } from "@/admin/components/providers/locale";

/** The item a tournament gives its champion, by its name in its rarity's colour. */
export function ItemPrize({ code }: { code: string }) {
  const { t } = useLocale();
  const catalog = useCatalog();
  const i = catalog.data?.catalog.find((x) => x.code === code);
  return (
    <span className="ops-items">
      <span className="ops-item" title={code}>
        <Trophy className="icon" aria-hidden />
        <span className="faint">{t("Item for the champion:")}</span>
        <ItemLabel code={code} name={i?.name} rarity={i?.rarity} showCode={false} />
      </span>
    </span>
  );
}
