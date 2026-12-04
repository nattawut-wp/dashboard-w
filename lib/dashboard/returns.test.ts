import { describe, expect, it } from "vitest";
import { summarizeReturns } from "./returns";

// 18 พ.ย. 2569 15:00 ไทย
const NOW = new Date("2026-11-18T08:00:00Z");
const ret = (returnedAt: string, total: string) => ({ returnedAt: new Date(returnedAt), total });

describe("summarizeReturns (พัสดุตีกลับ เดือนนี้ / ปีนี้ — ยอดเป็นสตางค์)", () => {
  it("นับจำนวนและรวมยอดของเดือนนี้และปีนี้", () => {
    const returns = [ret("2026-11-05T05:00:00Z", "100.50"), ret("2026-03-01T05:00:00Z", "200.00")];
    expect(summarizeReturns(returns, NOW)).toEqual({
      month: { count: 1, total: 10050 },
      year: { count: 2, total: 30050 },
    });
  });

  it("ขอบเวลาไทย: ตีกลับปีที่แล้ว / เดือนอนาคตไม่นับ, 1 พ.ย. 00:00 ไทย = เดือนนี้, 31 ต.ค. 23:59 ไทย = แค่ปีนี้", () => {
    const returns = [
      ret("2025-12-31T16:59:59Z", "999.00"), // 31 ธ.ค. 2025 ไทย → ปีที่แล้ว
      ret("2025-12-31T17:00:00Z", "1.00"), // 1 ม.ค. 2026 00:00 ไทย → ปีนี้
      ret("2026-10-31T16:59:00Z", "2.00"), // 31 ต.ค. 23:59 ไทย → ปีนี้ ไม่ใช่เดือนนี้
      ret("2026-10-31T17:00:00Z", "3.00"), // 1 พ.ย. 00:00 ไทย → เดือนนี้
      ret("2026-12-31T17:00:00Z", "999.00"), // 1 ม.ค. 2027 ไทย (นาฬิกาเพี้ยน) → ไม่นับ
    ];
    expect(summarizeReturns(returns, NOW)).toEqual({
      month: { count: 1, total: 300 },
      year: { count: 3, total: 600 },
    });
  });

  it("ไม่มีพัสดุตีกลับ → 0 ทั้งหมด, ยอด 0 ยังนับจำนวน", () => {
    const zero = { count: 0, total: 0 };
    expect(summarizeReturns([], NOW)).toEqual({ month: zero, year: zero });
    expect(summarizeReturns([ret("2026-11-10T05:00:00Z", "0")], NOW).month).toEqual({ count: 1, total: 0 });
  });
});
