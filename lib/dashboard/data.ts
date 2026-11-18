import "server-only";
import { prisma } from "@/lib/prisma";
import { countStockAlerts } from "@/lib/products/data";
import { countShipments } from "@/lib/shipping/data";
import { bangkokDateKey, lastBangkokDays, startOfBangkokMonth } from "./dates";
import { summarizeReturns } from "./returns";
import { dailySales, summarizeSales, type SaleInput } from "./sales";
import { monthlyUnits, topProducts } from "./units";

// ฟังก์ชันในไฟล์นี้ไม่เช็คสิทธิ์เอง — ผู้เรียกต้องเรียก getCurrentUser() ก่อนเสมอ

export const CHART_DAYS = 30;
const RECENT_ORDERS = 8;
const RECENT_RETURNS = 5;
export const TOP_PRODUCTS = 5;

/** เที่ยงคืนวันที่ 1 ม.ค. ของ `year` ตามเวลาไทย */
function startOfBangkokYear(year: number): Date {
  return new Date(`${year}-01-01T00:00:00+07:00`);
}

/** ปีปัจจุบันตามเวลาไทย */
export function currentBangkokYear(now: Date): number {
  return Number(bangkokDateKey(now).slice(0, 4));
}

/** `year` = ปีของส่วน "จำนวนสินค้าที่ขายได้" (ผ่าน parseDashboardYear มาแล้ว) */
export async function getDashboardData(now: Date, year: number) {
  // ดึงออร์เดอร์ตั้งแต่วันแรกของกราฟ หรือวันที่ 1 ของเดือน (อันไหนเก่ากว่า) — พอสำหรับทั้งการ์ดและกราฟ
  const chartStart = new Date(`${lastBangkokDays(now, CHART_DAYS)[0]}T00:00:00+07:00`);
  const monthStart = startOfBangkokMonth(now);
  const since = chartStart < monthStart ? chartStart : monthStart;

  const thisYearStart = startOfBangkokYear(currentBangkokYear(now));

  const [orders, recent, shipping, stock, yearItems, yearReturns, recentReturns] = await Promise.all([
    prisma.order.findMany({
      where: { orderedAt: { gte: since }, status: { in: ["PAID", "SHIPPED"] } },
      select: { status: true, orderedAt: true, total: true },
    }),
    prisma.order.findMany({
      select: {
        id: true,
        customerName: true,
        total: true,
        status: true,
        paymentMethod: true,
        orderedAt: true,
      },
      orderBy: [{ orderedAt: "desc" }, { id: "desc" }],
      take: RECENT_ORDERS,
    }),
    countShipments(),
    countStockAlerts(),
    // รายการสินค้าในออร์เดอร์ที่นับเป็นยอดขายของปีที่เลือก
    prisma.orderItem.findMany({
      where: {
        order: {
          status: { in: ["PAID", "SHIPPED"] },
          orderedAt: { gte: startOfBangkokYear(year), lt: startOfBangkokYear(year + 1) },
        },
      },
      select: {
        productId: true,
        quantity: true,
        product: { select: { name: true } },
        order: { select: { status: true, orderedAt: true } },
      },
    }),
    prisma.order.findMany({
      where: { returnedAt: { gte: thisYearStart } },
      select: { returnedAt: true, total: true },
    }),
    prisma.order.findMany({
      where: { returnedAt: { not: null } },
      select: {
        id: true,
        customerName: true,
        total: true,
        returnedAt: true,
        shippingCarrier: true,
        trackingNumber: true,
      },
      orderBy: [{ returnedAt: "desc" }, { id: "desc" }],
      take: RECENT_RETURNS,
    }),
  ]);

  const sales: SaleInput[] = orders.map((order) => ({ ...order, total: order.total.toFixed(2) }));
  return {
    summary: summarizeSales(sales, now),
    daily: dailySales(sales, now, CHART_DAYS),
    recentOrders: recent.map((order) => ({ ...order, total: order.total.toFixed(2) })),
    pendingShipments: shipping.counts.PENDING,
    codOutstanding: { count: shipping.counts.COD, total: shipping.codOutstanding },
    stockAlerts: stock,
    units: {
      year,
      monthly: monthlyUnits(
        yearItems.map((item) => ({ ...item.order, quantity: item.quantity })),
        year,
      ),
      top: topProducts(
        yearItems.map((item) => ({
          productId: item.productId,
          name: item.product.name, // ชื่อปัจจุบันของสินค้า (ชื่อในออร์เดอร์เก่าอาจต่างกัน)
          quantity: item.quantity,
          status: item.order.status,
        })),
        TOP_PRODUCTS,
      ),
    },
    returns: {
      summary: summarizeReturns(
        yearReturns.map((order) => ({ returnedAt: order.returnedAt!, total: order.total.toFixed(2) })),
        now,
      ),
      recent: recentReturns.map((order) => ({ ...order, returnedAt: order.returnedAt!, total: order.total.toFixed(2) })),
    },
  };
}
