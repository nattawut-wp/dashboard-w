"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import type { MonthlyUnits } from "@/lib/dashboard/units";
import { SHOP_TIME_ZONE } from "@/lib/orders/format";

const config = {
  quantity: { label: "จำนวนชิ้น", color: "var(--chart-units)" },
} satisfies ChartConfig;

const shortMonth = new Intl.DateTimeFormat("th-TH", { timeZone: SHOP_TIME_ZONE, month: "short" });
const longMonth = new Intl.DateTimeFormat("th-TH", { timeZone: SHOP_TIME_ZONE, month: "long", year: "numeric" });

/** "2026-03" → "มี.ค." / "มีนาคม 2569" */
const monthDate = (month: string) => new Date(`${month}-15T12:00:00+07:00`);
const formatShortMonth = (month: string) => shortMonth.format(monthDate(month));
const formatLongMonth = (month: string) => longMonth.format(monthDate(month));

const pieces = (n: number) => `${n.toLocaleString("th-TH")} ชิ้น`;

/** กราฟแท่ง 12 เดือน: จำนวนชิ้นที่ขายได้ต่อเดือน */
export function UnitsChart({ data }: { data: MonthlyUnits[] }) {
  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full sm:h-64">
      <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap={4}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="month"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          interval={0}
          fontSize={11}
          tickFormatter={formatShortMonth}
        />
        <YAxis width={36} tickLine={false} axisLine={false} allowDecimals={false} />
        <ChartTooltip cursor={{ fill: "var(--muted)", opacity: 0.6 }} content={<UnitsTooltip />} />
        <Bar dataKey="quantity" fill="var(--color-quantity)" radius={[4, 4, 0, 0]} maxBarSize={32} />
      </BarChart>
    </ChartContainer>
  );
}

function UnitsTooltip({ active, payload }: { active?: boolean; payload?: { payload: MonthlyUnits }[] }) {
  const month = active ? payload?.[0]?.payload : undefined;
  if (!month) return null;
  return (
    <div className="rounded-lg border bg-background px-3 py-2 text-xs shadow-md">
      <div className="font-medium">{formatLongMonth(month.month)}</div>
      <div className="mt-1 flex items-center gap-2">
        <span className="size-2.5 rounded-sm bg-[var(--chart-units)]" aria-hidden />
        <span className="font-semibold tabular-nums">{pieces(month.quantity)}</span>
      </div>
    </div>
  );
}

/** ตารางข้อมูลเดียวกับกราฟ (ม.ค. → ธ.ค.) */
export function UnitsTable({ data }: { data: MonthlyUnits[] }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="text-left text-muted-foreground">
          <th className="py-1 font-normal">เดือน</th>
          <th className="py-1 text-right font-normal">ขายได้</th>
        </tr>
      </thead>
      <tbody>
        {data.map((month) => (
          <tr key={month.month} className="border-t">
            <td className="py-1">{formatLongMonth(month.month)}</td>
            <td className="py-1 text-right tabular-nums">{pieces(month.quantity)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
