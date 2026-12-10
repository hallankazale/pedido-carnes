import * as SQLite from "expo-sqlite";
import { orderSchema, PurchaseOrder } from "../../domain/order/purchaseHistory";
const ready = SQLite.openDatabaseAsync("italia-history.db").then(async db => {
  await db.execAsync("CREATE TABLE IF NOT EXISTS purchase_history (id TEXT PRIMARY KEY, payload TEXT NOT NULL)");
  return db;
});
export async function listOrders(): Promise<PurchaseOrder[]> {
  const rows = await (await ready).getAllAsync<{payload:string}>("SELECT payload FROM purchase_history");
  return rows.map(r=>orderSchema.parse(JSON.parse(r.payload))).sort((a,b)=>b.date.localeCompare(a.date)||a.supplier.localeCompare(b.supplier));
}
// INSERT OR IGNORE prevents reimport from resetting delivery status.
export async function importOrders(orders: PurchaseOrder[]): Promise<void> {
  const validated = orders.map(o=>orderSchema.parse(o));
  const db = await ready;
  await db.withExclusiveTransactionAsync(async tx=>{
    for(const o of validated) await tx.runAsync("INSERT OR IGNORE INTO purchase_history (id,payload) VALUES (?,?)",o.id,JSON.stringify(o));
  });
}
export async function updateDelivery(id:string,index:number,delivery:PurchaseOrder["items"][number]["delivery"]):Promise<void> {
  const db = await ready;
  await db.withExclusiveTransactionAsync(async tx=>{
    const row = await tx.getFirstAsync<{payload:string}>("SELECT payload FROM purchase_history WHERE id=?",id);
    if(!row) throw new Error("Pedido não encontrado");
    const order=orderSchema.parse(JSON.parse(row.payload));
    if(!order.items[index]) throw new Error("Item não encontrado");
    order.items[index].delivery=delivery;
    await tx.runAsync("UPDATE purchase_history SET payload=? WHERE id=?",JSON.stringify(orderSchema.parse(order)),id);
  });
}
