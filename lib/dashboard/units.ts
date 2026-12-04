import type { OrderStatus } from "@/lib/orders/status";
import { bangkokDateKey } from "./dates";
import { isSale } from "./sales";
import { firstParam, type SearchParams } from "@/lib/list-params";

/** ปีแรกที่เลือกดูได้ (กันพิมพ์ปีแปลกๆ ใน URL) */
export const FIRST_YEAR = 2000;

/** ?year=2025 → 2025 — ค่าผิดรูปแบบ / ก่อนปี 2000 / ปีอนาคต → ปีปัจจุบัน */
export function parseDashboardYear(value: SearchParams[string], currentYear: number): number {
  const text = firstParam(value);
  if (text === undefined || !/^[1-9]\d{3}$/.test(text)) return currentYear;
  const year = Number(text);
  return year >= FIRST_YEAR && year <= currentYear ? year : currentYear;
}

export type UnitSaleInput = { status: OrderStatus; orderedAt: Date; quantity: number };
export type MonthlyUnits = { month: string; quantity: number };

/**
 * จำนวนชิ้นที่ขายได้แต่ละเดือนของ `year` ตามเวลาไทย (12 เดือนเสมอ, "YYYY-MM")
 * นับแบบเดียวกับยอดขาย: ชำระแล้ว / จัดส่งแล้ว — ยกเลิกและตีกลับไม่นับ
 */
export function monthlyUnits(items: UnitSaleInput[], year: number): MonthlyUnits[] {
  const byMonth = new Map(
    Array.from({ length: 12 }, (_, i) => [`${year}-${String(i + 1).padStart(2, "0")}`, 0]),
  );
  for (const { status, orderedAt, quantity } of items) {
    if (!isSale(status) || quantity <= 0) continue;
    const month = bangkokDateKey(orderedAt).slice(0, 7);
    const current = byMonth.get(month);
    if (current === undefined) continue;
    byMonth.set(month, current + quantity);
  }
  return [...byMonth].map(([month, quantity]) => ({ month, quantity }));
}

export type ProductSaleInput = { productId: number; name: string; quantity: number; status: OrderStatus };
export type ProductUnits = { productId: number; name: string; quantity: number };

/** สินค้าขายดี: รวมจำนวนชิ้นต่อสินค้า (นับแบบยอดขาย) เรียงมาก → น้อย (เท่ากัน → ตามชื่อ) เอาแค่ `limit` อันดับ */
export function topProducts(items: ProductSaleInput[], limit: number): ProductUnits[] {
  const byProduct = new Map<number, ProductUnits>();
  for (const { productId, name, quantity, status } of items) {
    if (!isSale(status) || quantity <= 0) continue;
    const current = byProduct.get(productId) ?? { productId, name, quantity: 0 };
    current.quantity += quantity;
    byProduct.set(productId, current);
  }
  return [...byProduct.values()]
    .sort((a, b) => b.quantity - a.quantity || a.name.localeCompare(b.name, "th"))
    .slice(0, Math.max(0, limit));
}
