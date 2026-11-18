import { describe, expect, it } from "vitest";
import { monthlyUnits, parseDashboardYear, topProducts } from "./units";

describe("parseDashboardYear (?year= ในหน้า dashboard)", () => {
  it("ปีที่ถูกต้อง → ใช้ปีนั้น", () => {
    expect(parseDashboardYear("2025", 2026)).toBe(2025);
  });

  it("ไม่ใส่ / ว่าง / ไม่ใช่ตัวเลข / 0 / ติดลบ / ทศนิยม → ปีปัจจุบัน", () => {
    for (const value of [undefined, "", "abc", "0", "-2025", "2025.5", " 2025", "02025"]) {
      expect(parseDashboardYear(value, 2026)).toBe(2026);
    }
  });

  it("ขอบเขต: ปีอนาคต / ก่อน 2000 → ปีปัจจุบัน, ปีนี้และปี 2000 ใช้ได้", () => {
    expect(parseDashboardYear("2027", 2026)).toBe(2026);
    expect(parseDashboardYear("1999", 2026)).toBe(2026);
    expect(parseDashboardYear("2026", 2026)).toBe(2026);
    expect(parseDashboardYear("2000", 2026)).toBe(2000);
  });

  it("?year=2024&year=2025 → ใช้ค่าแรก", () => {
    expect(parseDashboardYear(["2024", "2025"], 2026)).toBe(2024);
  });
});

type Status = "PENDING" | "PAID" | "SHIPPED" | "CANCELLED";
const item = (status: Status, orderedAt: string, quantity: number) => ({
  status,
  orderedAt: new Date(orderedAt),
  quantity,
});

describe("monthlyUnits (จำนวนชิ้นที่ขายได้รายเดือนของปี — เวลาไทย)", () => {
  it("ได้ 12 เดือนเสมอ เดือนที่ไม่มีขายเป็น 0 และรวมจำนวนชิ้นในเดือนเดียวกัน", () => {
    const result = monthlyUnits([item("PAID", "2026-03-10T05:00:00Z", 2), item("SHIPPED", "2026-03-20T05:00:00Z", 3)], 2026);
    expect(result).toHaveLength(12);
    expect(result[0]).toEqual({ month: "2026-01", quantity: 0 });
    expect(result[2]).toEqual({ month: "2026-03", quantity: 5 });
    expect(result[11]).toEqual({ month: "2026-12", quantity: 0 });
  });

  it("นับเฉพาะชำระแล้ว + จัดส่งแล้ว — รอชำระ / ยกเลิก (รวมพัสดุตีกลับ) ไม่นับ", () => {
    const result = monthlyUnits(
      [
        item("PAID", "2026-05-10T05:00:00Z", 1),
        item("SHIPPED", "2026-05-10T05:00:00Z", 2),
        item("PENDING", "2026-05-10T05:00:00Z", 10),
        item("CANCELLED", "2026-05-10T05:00:00Z", 100),
      ],
      2026,
    );
    expect(result[4].quantity).toBe(3);
  });

  it("ขอบเวลาไทย: 1 ม.ค. 00:30 ไทย = ปีใหม่, 31 ธ.ค. 23:30 ไทย = ปีเก่า (ไม่นับในปีที่ดู)", () => {
    const result = monthlyUnits(
      [
        item("PAID", "2025-12-31T17:30:00Z", 4), // 1 ม.ค. 2026 00:30 ไทย
        item("PAID", "2025-12-31T16:30:00Z", 7), // 31 ธ.ค. 2025 23:30 ไทย
        item("PAID", "2026-12-31T16:59:59Z", 1), // 31 ธ.ค. 2026 23:59:59 ไทย
        item("PAID", "2026-12-31T17:00:00Z", 9), // 1 ม.ค. 2027 ไทย
      ],
      2026,
    );
    expect(result[0].quantity).toBe(4);
    expect(result[11].quantity).toBe(1);
    expect(result.reduce((sum, m) => sum + m.quantity, 0)).toBe(5);
  });

  it("ไม่มีข้อมูล → 12 เดือนเป็น 0, จำนวน 0 / ติดลบ (ข้อมูลเสีย) ไม่ทำให้ยอดลด", () => {
    expect(monthlyUnits([], 2026).every((m) => m.quantity === 0)).toBe(true);
    const result = monthlyUnits([item("PAID", "2026-06-10T05:00:00Z", 0), item("PAID", "2026-06-10T05:00:00Z", -3)], 2026);
    expect(result[5].quantity).toBe(0);
  });
});

const sold = (productId: number, name: string, quantity: number, status: Status = "PAID") => ({
  productId,
  name,
  quantity,
  status,
});

describe("topProducts (สินค้าขายดี — รวมจำนวนชิ้นต่อสินค้า)", () => {
  it("รวมสินค้าเดียวกันจากหลายออร์เดอร์ แล้วเรียงมาก → น้อย", () => {
    expect(topProducts([sold(1, "เสื้อ", 2), sold(2, "หมวก", 5), sold(1, "เสื้อ", 4)], 5)).toEqual([
      { productId: 1, name: "เสื้อ", quantity: 6 },
      { productId: 2, name: "หมวก", quantity: 5 },
    ]);
  });

  it("ไม่นับรอชำระ / ยกเลิก และจำนวน 0 / ติดลบ — สินค้าที่เหลือ 0 ชิ้นไม่ขึ้นในอันดับ", () => {
    expect(
      topProducts([sold(1, "เสื้อ", 3, "PENDING"), sold(2, "หมวก", 9, "CANCELLED"), sold(3, "ถุง", 0), sold(4, "กล่อง", -2)], 5),
    ).toEqual([]);
  });

  it("จำนวนเท่ากัน → เรียงตามชื่อ (ผลลัพธ์คงที่ทุกครั้ง), ตัดตาม limit, limit 0 → []", () => {
    const items = [sold(1, "ข", 2), sold(2, "ก", 2), sold(3, "ค", 1)];
    expect(topProducts(items, 2).map((p) => p.name)).toEqual(["ก", "ข"]);
    expect(topProducts(items, 0)).toEqual([]);
    expect(topProducts([], 5)).toEqual([]);
  });
});
