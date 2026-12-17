import { partIcon } from "./hangar";
import { MAX_LEVEL, MAX_STAGES, PART_ORDER, PARTS, STAGE_COST, UPGRADE_EFFECT, UPGRADE_NAME, upgradeCost, type PartId, type UpgradeKey } from "./parts";
import type { Progress } from "./save";

interface Offer { section: "Unlock" | "Upgrade"; icon: PartId; name: string; sub: string; stars?: number; cost: number | null; buy: () => void; }

function offers(pr: Progress): Offer[] {
  const out: Offer[] = [];
  if (pr.stages < MAX_STAGES) {
    const n = pr.stages + 1;
    out.push({ section: "Unlock", icon: "decoupler", name: `Stage ${n}`, sub: "Stack one more stage with a decoupler", cost: STAGE_COST[n], buy: () => pr.stages++ });
  }
  for (const id of PART_ORDER) {
    if (pr.unlocked.includes(id)) continue;
    out.push({ section: "Unlock", icon: id, name: PARTS[id].name, sub: PARTS[id].desc, cost: PARTS[id].unlockCost, buy: () => pr.unlocked.push(id) });
  }
  const icons: Record<UpgradeKey, PartId> = { nose: "nose", tanks: "tankM", spark: "spark", thunder: "thunder", nova: "nova", boosters: "boosters" };
  for (const k of Object.keys(UPGRADE_NAME) as UpgradeKey[]) {
    if (k !== "tanks" && !pr.unlocked.includes(icons[k])) continue;
    const lvl = pr.levels[k];
    const max = lvl >= MAX_LEVEL;
    out.push({ section: "Upgrade", icon: icons[k], name: UPGRADE_NAME[k], sub: max ? "Max level" : UPGRADE_EFFECT[k], stars: lvl, cost: max ? null : upgradeCost(k, lvl), buy: () => pr.levels[k]++ });
  }
  return out;
}

export function anythingAffordable(pr: Progress): boolean {
  return offers(pr).some((o) => o.cost !== null && o.cost <= pr.coins);
}

/** Renders the upgrade list; `changed` runs after a purchase. */
export function renderShop(pr: Progress, changed: () => void): void {
  document.getElementById("shop-coins")!.textContent = String(pr.coins);
  const list = document.getElementById("shop-list")!;
  list.innerHTML = "";
  const all = offers(pr).sort((a, b) => (a.cost ?? Infinity) - (b.cost ?? Infinity));
  for (const section of ["Unlock", "Upgrade"] as const) {
    const items = all.filter((o) => o.section === section);
    if (!items.length) continue;
    const h = document.createElement("h2");
    h.textContent = section === "Unlock" ? "New parts" : "Make parts better";
    list.appendChild(h);
    for (const o of items) {
      const row = document.createElement("div");
      row.className = "item";
      row.appendChild(partIcon(o.icon));
      const txt = document.createElement("div");
      txt.className = "txt";
      txt.innerHTML = `<div class="name">${o.name}</div><div class="sub">${o.sub}</div>${o.stars ? `<div class="stars">${"★".repeat(o.stars)}${"☆".repeat(MAX_LEVEL - o.stars)}</div>` : ""}`;
      row.appendChild(txt);
      const btn = document.createElement("button");
      btn.textContent = o.cost === null ? "MAX" : `🪙 ${o.cost}`;
      btn.disabled = o.cost === null || o.cost > pr.coins;
      btn.addEventListener("click", () => {
        if (o.cost === null || o.cost > pr.coins) return;
        pr.coins -= o.cost;
        o.buy();
        changed();
      });
      row.appendChild(btn);
      list.appendChild(row);
    }
  }
}
