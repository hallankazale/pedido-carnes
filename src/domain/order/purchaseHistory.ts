import { z } from "zod";
const lineSchema = z.object({
  product: z.string().trim().min(1).max(250),
  quantity: z.number().int().positive().max(999999).nullable(),
  unit: z.enum(["cx","un","pç","bd","a confirmar"]),
  delivery: z.enum(["pending","received","missing"]),
}).strict();
export const orderSchema = z.object({
  id: z.string().min(1).max(100),
  supplier: z.string().trim().min(2).max(150),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => { const d = new Date(v+"T00:00:00Z"); return !isNaN(d.getTime()) && d.toISOString().slice(0,10)===v; }),
  items: z.array(lineSchema).min(1).max(500),
}).strict();
export type PurchaseOrder = z.infer<typeof orderSchema>;
export function parseOrders(raw: string): PurchaseOrder[] {
  if (raw.length > 2000000) throw new Error("Arquivo muito grande");
  const result = z.object({version:z.literal(1),orders:z.array(orderSchema).min(1).max(1000)}).strict().parse(JSON.parse(raw));
  if (new Set(result.orders.map(o=>o.id)).size !== result.orders.length) throw new Error("Pedidos duplicados");
  return result.orders;
}
export function localDate(d = new Date()): string {
  return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
}
export function countMissing(order: PurchaseOrder) { return order.items.filter(i=>i.delivery==="missing").length; }
