import { bangkokDateKey } from "./dates";
import { toSatang } from "./sales";

export type ReturnInput = { returnedAt: Date; total: string };
type Tally = { count: number; total: number };

/**
 * พัสดุตีกลับของเดือนนี้ / ปีนี้ (ตามเวลาไทย) — จำนวน + ยอดออร์เดอร์ที่ไม่ได้เงิน (สตางค์)
 * เทียบด้วย "YYYY-MM" / "YYYY" ของเวลาไทย → ปีอื่น / เดือนอื่นไม่นับ
 */
export function summarizeReturns(returns: ReturnInput[], now: Date) {
  const thisMonth = bangkokDateKey(now).slice(0, 7);
  const thisYear = thisMonth.slice(0, 4);
  const month: Tally = { count: 0, total: 0 };
  const year: Tally = { count: 0, total: 0 };
  for (const { returnedAt, total } of returns) {
    const key = bangkokDateKey(returnedAt);
    if (key.slice(0, 4) !== thisYear) continue;
    const satang = toSatang(total);
    year.count += 1;
    year.total += satang;
    if (key.slice(0, 7) === thisMonth) {
      month.count += 1;
      month.total += satang;
    }
  }
  return { month, year };
}
