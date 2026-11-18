import Link from "next/link";
import { PackageX } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBaht, formatOrderNumber, formatThaiDateTime } from "@/lib/orders/format";
import { carrierLabel } from "@/lib/shipping/carriers";

type Tally = { count: number; total: number };
type ReturnedOrder = {
  id: number;
  customerName: string;
  total: string;
  returnedAt: Date;
  shippingCarrier: string | null;
  trackingNumber: string | null;
};

type Props = {
  summary: { month: Tally; year: Tally };
  recent: ReturnedOrder[];
};

const satangToBaht = (satang: number) => formatBaht(satang / 100);

/** พัสดุตีกลับ: จำนวน + ยอดที่ไม่ได้เงิน (เดือนนี้ / ปีนี้) + รายการล่าสุด */
export function ReturnsCard({ summary, recent }: Props) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <PackageX className="size-4 text-red-600 dark:text-red-400" aria-hidden />
          พัสดุตีกลับ
        </CardTitle>
        <CardDescription>COD ที่ลูกค้าไม่รับของ (กด “ตีกลับ” ในหน้าจัดส่ง) — สินค้าคืนเข้าคลังแล้ว</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 px-0">
        <div className="grid grid-cols-2 gap-3 px-6">
          <Stat label="เดือนนี้" tally={summary.month} />
          <Stat label="ปีนี้" tally={summary.year} />
        </div>

        {recent.length === 0 ? (
          <p className="px-6 py-2 text-center text-sm text-muted-foreground">ยังไม่มีพัสดุตีกลับ</p>
        ) : (
          <div>
            <h3 className="px-6 pb-1 text-sm font-medium">ตีกลับล่าสุด</h3>
            <ul className="divide-y">
              {recent.map((order) => (
                <li key={order.id}>
                  <Link
                    href={`/orders/${order.id}/edit`}
                    className="flex items-center justify-between gap-3 px-6 py-3 hover:bg-muted/50"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-medium">{order.customerName}</div>
                      <div className="truncate text-xs text-muted-foreground">
                        <span className="font-mono">{formatOrderNumber(order.id)}</span>
                        {" · "}
                        {carrierLabel(order.shippingCarrier)}
                        {order.trackingNumber && <span className="font-mono"> {order.trackingNumber}</span>}
                      </div>
                      <div className="text-xs text-muted-foreground">ตีกลับ {formatThaiDateTime(order.returnedAt)}</div>
                    </div>
                    <span className="shrink-0 font-semibold text-red-700 tabular-nums dark:text-red-300">
                      {formatBaht(order.total)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function Stat({ label, tally }: { label: string; tally: Tally }) {
  const hasReturns = tally.count > 0;
  return (
    <div
      className={
        "rounded-lg border px-3 py-2 " +
        (hasReturns ? "border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/40" : "")
      }
    >
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-lg font-semibold tabular-nums">{tally.count.toLocaleString("th-TH")} พัสดุ</div>
      <div className="text-xs text-muted-foreground tabular-nums">ไม่ได้เงิน {satangToBaht(tally.total)}</div>
    </div>
  );
}
