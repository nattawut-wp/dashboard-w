import Link from "next/link";
import { ChevronLeft, ChevronRight, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FIRST_YEAR, type MonthlyUnits, type ProductUnits } from "@/lib/dashboard/units";
import { UnitsChart, UnitsTable } from "./units-chart";

type Props = {
  year: number;
  /** ปีปัจจุบัน (เวลาไทย) — เลื่อนไปปีอนาคตไม่ได้ */
  currentYear: number;
  /** "YYYY-MM" ของเดือนนี้ */
  currentMonth: string;
  monthly: MonthlyUnits[];
  top: ProductUnits[];
};

const pieces = (n: number) => `${n.toLocaleString("th-TH")} ชิ้น`;
/** ค.ศ. → พ.ศ. */
const thaiYear = (year: number) => year + 543;
const yearHref = (year: number, currentYear: number) => (year === currentYear ? "/dashboard" : `/dashboard?year=${year}`);

/** จำนวนสินค้าที่ขายได้ รายเดือน + รวมทั้งปี + สินค้าขายดี (เลือกปีได้) */
export function UnitsCard({ year, currentYear, currentMonth, monthly, top }: Props) {
  const yearTotal = monthly.reduce((sum, month) => sum + month.quantity, 0);
  const thisMonth = monthly.find((month) => month.month === currentMonth);

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
        <div className="space-y-1.5">
          <CardTitle className="flex items-center gap-2">
            <Package className="size-4" aria-hidden />
            จำนวนสินค้าที่ขายได้
          </CardTitle>
          <CardDescription>นับเฉพาะออร์เดอร์ที่ชำระแล้ว / จัดส่งแล้ว ตามวันที่สั่ง · ยกเลิกและตีกลับไม่นับ</CardDescription>
        </div>
        <div className="flex items-center gap-1">
          {year > FIRST_YEAR ? (
            <Button asChild variant="ghost" size="icon" aria-label="ปีก่อน">
              <Link href={yearHref(year - 1, currentYear)} scroll={false}>
                <ChevronLeft className="size-5" />
              </Link>
            </Button>
          ) : (
            <span className="size-9" />
          )}
          <span className="min-w-20 text-center font-semibold tabular-nums">ปี {thaiYear(year)}</span>
          {year < currentYear ? (
            <Button asChild variant="ghost" size="icon" aria-label="ปีถัดไป">
              <Link href={yearHref(year + 1, currentYear)} scroll={false}>
                <ChevronRight className="size-5" />
              </Link>
            </Button>
          ) : (
            <span className="size-9" />
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4 px-2 sm:px-6">
        <div className="grid grid-cols-2 gap-3 px-4 sm:px-0">
          <Stat label={`รวมทั้งปี ${thaiYear(year)}`} value={pieces(yearTotal)} />
          {thisMonth ? (
            <Stat label="เดือนนี้" value={pieces(thisMonth.quantity)} />
          ) : (
            <Stat label="เฉลี่ยต่อเดือน" value={pieces(Math.round(yearTotal / 12))} />
          )}
        </div>

        <UnitsChart data={monthly} />

        <div className="grid gap-4 px-4 sm:px-0 md:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-medium">สินค้าขายดีปี {thaiYear(year)}</h3>
            {top.length === 0 ? (
              <p className="text-sm text-muted-foreground">ยังไม่มีสินค้าที่ขายได้ในปีนี้</p>
            ) : (
              <ol className="space-y-1.5">
                {top.map((product, i) => (
                  <li key={product.productId} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-200">
                        {i + 1}
                      </span>
                      <span className="truncate">{product.name}</span>
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums">{pieces(product.quantity)}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
          <details>
            <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">ดูรายเดือนเป็นตาราง</summary>
            <div className="mt-2">
              <UnitsTable data={monthly} />
            </div>
          </details>
        </div>
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border px-3 py-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-lg font-semibold tabular-nums">{value}</div>
    </div>
  );
}
