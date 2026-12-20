import { PanelCard } from "@/components/shared/PanelCard";

export interface InfoItem {
  label: string;
  value: string;
}

interface InfoListCardProps {
  title: string;
  items: InfoItem[];
}

export function InfoListCard({ title, items }: InfoListCardProps) {
  return (
    <PanelCard title={title}>
      <dl className="space-y-4">
        {items.map((item) => (
          <div key={item.label}>
            <dt className="text-xs text-slate-500">{item.label}</dt>
            <dd className="text-sm font-medium text-slate-800">{item.value}</dd>
          </div>
        ))}
      </dl>
    </PanelCard>
  );
}
