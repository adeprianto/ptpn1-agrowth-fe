"use client";

import Link from "next/link";
import { ChevronDown, ChevronRight, Landmark, Network, Users } from "lucide-react";
import { Badge } from "@/components/ui";
import { cn } from "cn";
import { formatNumber } from "@/lib/format";
import type { TreeExpansion } from "@/hooks/useTreeExpansion";
import type { EntityTipe, StrukturNode } from "../../model/entity";
import { getUnitTypeDisplay } from "../unit/jenisUnit";

/** Simpul cocok kalau nama/kodenya cocok, atau salah satu anaknya cocok. */
function nodeMatches(node: StrukturNode, query: string): boolean {
  if (!query) return true;

  const needle = query.toLowerCase();
  if (
    node.nama.toLowerCase().includes(needle) ||
    node.kode.toLowerCase().includes(needle)
  ) {
    return true;
  }

  return node.children.some((child) => nodeMatches(child, query));
}

// HO & Regional punya ikon tetap; Unit mengikuti kategori operasional pertamanya
function getNodeIcon(node: StrukturNode) {
  if (node.tipe === "HO") {
    return { Icon: Landmark, className: "bg-primary-950 text-white" };
  }
  if (node.tipe === "Regional") {
    return { Icon: Network, className: "bg-tertiary-50 text-tertiary-700" };
  }

  const jenis = getUnitTypeDisplay(node.jenis[0]);
  return { Icon: jenis.icon, className: `${jenis.iconBg} ${jenis.iconColor}` };
}

const DETAIL_HREF: Partial<Record<EntityTipe, (id: string) => string>> = {
  Regional: (id) => `/dashboard/organisasi/regional/${id}`,
  Unit: (id) => `/dashboard/organisasi/unit/${id}`,
};

interface OrgTreeRowProps {
  node: StrukturNode;
  level: number;
  expansion: TreeExpansion;
  /** Saat ada pencarian, semua simpul yang cocok dibuka otomatis */
  query: string;
}

export function OrgTreeRow({ node, level, expansion, query }: OrgTreeRowProps) {
  if (!nodeMatches(node, query)) return null;

  const { Icon, className: iconClass } = getNodeIcon(node);
  const hasChildren = node.children.length > 0;
  const isOpen = query !== "" ? true : expansion.isOpen(node.id);
  const highlighted =
    query !== "" && node.nama.toLowerCase().includes(query.toLowerCase());
  const href = DETAIL_HREF[node.tipe]?.(node.id);

  return (
    <div>
      <div
        className={cn(
          // tata letak
          "group flex items-center gap-2.5",
          // tampilan
          "rounded-lg py-2 pr-2",
          // interaksi
          "cursor-pointer hover:bg-slate-50",
          // keadaan
          highlighted && "bg-primary-50/60",
        )}
        style={{ paddingLeft: level * 24 + 8 }}
        onClick={() => hasChildren && expansion.toggle(node.id)}
      >
        {hasChildren ? (
          // tanpa onClick sendiri: klik/Enter merambat ke onClick baris di atas
          <button
            type="button"
            className="shrink-0 rounded"
            aria-label={`${isOpen ? "Ciutkan" : "Perluas"} ${node.nama}`}
            aria-expanded={isOpen}
          >
            {isOpen ? (
              <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-slate-500" />
            )}
          </button>
        ) : (
          <span className="w-3.5 shrink-0" />
        )}

        <div
          className={cn(
            // tata letak
            "flex h-7 w-7 shrink-0 items-center justify-center",
            // tampilan — warnanya mengikuti tipe node
            "rounded-lg",
            iconClass,
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </div>

        <span
          className={cn(
            "text-sm",
            node.tipe === "HO" ? "font-semibold text-slate-900" : "text-slate-700",
          )}
        >
          {node.nama}
        </span>
        <span className="text-xs text-slate-500">{node.kode}</span>

        {node.tipe === "Unit" &&
          node.jenis.map((item) => {
            const display = getUnitTypeDisplay(item);
            return (
              <Badge key={item.id} tone={display.tone} className="px-1.5 py-0.5 text-[11px]">
                {display.label}
              </Badge>
            );
          })}

        {node.tipe === "Regional" && (
          <Badge tone="slate" className="px-1.5 py-0.5 text-[11px]">
            {node.children.length} Unit
          </Badge>
        )}

        <span className="ml-auto flex shrink-0 items-center gap-3">
          {href && (
            <Link
              href={href}
              onClick={(event) => event.stopPropagation()}
              className="text-xs font-medium text-primary-700 opacity-0 hover:underline group-hover:opacity-100 focus:opacity-100 pointer-coarse:opacity-100"
            >
              Detail
            </Link>
          )}
          <span className="flex items-center gap-1 text-xs text-slate-500">
            <Users className="h-3 w-3" />
            {formatNumber(node.totalKaryawan)}
          </span>
        </span>
      </div>

      {hasChildren && isOpen && (
        <div>
          {node.children.map((child) => (
            <OrgTreeRow
              key={child.id}
              node={child}
              level={level + 1}
              expansion={expansion}
              query={query}
            />
          ))}
        </div>
      )}
    </div>
  );
}
