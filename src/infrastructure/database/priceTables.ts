import * as SQLite from "expo-sqlite";
import { parsePriceTable, PriceTable, supplierKey } from "../../domain/catalog/priceTable";

const databasePromise = SQLite.openDatabaseAsync("pedido-carnes.db");

async function getDatabase() {
  const db = await databasePromise;
  await db.execAsync(`CREATE TABLE IF NOT EXISTS supplier_price_tables (
    supplier_key TEXT NOT NULL,
    effective_date TEXT NOT NULL,
    payload TEXT NOT NULL,
    PRIMARY KEY (supplier_key, effective_date)
  );`);
  return db;
}
export async function listPriceTables(): Promise<PriceTable[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{payload: string}>("SELECT payload FROM supplier_price_tables ORDER BY effective_date DESC, supplier_key");
  return rows.map(row => parsePriceTable(row.payload));
}
export async function savePriceTable(table: PriceTable): Promise<"saved" | "duplicate"> {
  const validated = parsePriceTable(JSON.stringify(table));
  const db = await getDatabase();
  const key = supplierKey(validated.supplier);
  const payload = JSON.stringify(validated);
  // Insert-only preserves history and cannot overwrite an existing price table.
  const result = await db.runAsync("INSERT OR IGNORE INTO supplier_price_tables (supplier_key,effective_date,payload) VALUES (?,?,?)", key, validated.effectiveDate, payload);
  if (result.changes === 1) return "saved";
  const existing = await db.getFirstAsync<{payload: string}>("SELECT payload FROM supplier_price_tables WHERE supplier_key=? AND effective_date=?", key, validated.effectiveDate);
  if (existing?.payload === payload) return "duplicate";
  throw new Error("Já existe uma tabela diferente para esse fornecedor e data. Nenhum preço foi alterado.");
}
