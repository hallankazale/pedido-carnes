import * as SQLite from "expo-sqlite";

export interface SupplierRecord {
  id: number;
  name: string;
  whatsapp: string;
}

export interface ProductRecord {
  id: number;
  name: string;
  category: string;
  allows_box: number;
  allows_unit: number;
  allows_piece: number;
  allows_tray: number;
}

const databasePromise = SQLite.openDatabaseAsync("pedido-carnes.db");

export async function initializeDatabase(): Promise<void> {
  const database = await databasePromise;

  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      whatsapp TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      allows_box INTEGER NOT NULL DEFAULT 1,
      allows_unit INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `);
  const columns=await database.getAllAsync<{name:string}>("PRAGMA table_info(products)");
  for(const col of ["allows_piece","allows_tray"] as const)if(!columns.some(c=>c.name===col))await database.execAsync("ALTER TABLE products ADD COLUMN "+col+" INTEGER NOT NULL DEFAULT 0");
  await database.execAsync("CREATE TABLE IF NOT EXISTS app_setup (id TEXT PRIMARY KEY)");
}

export async function listSuppliers(): Promise<SupplierRecord[]> {
  const database = await databasePromise;
  return database.getAllAsync<SupplierRecord>(
    "SELECT id, name, whatsapp FROM suppliers ORDER BY name COLLATE NOCASE",
  );
}

export async function createSupplier(name: string, whatsapp: string): Promise<void> {
  const database = await databasePromise;
  await database.runAsync(
    "INSERT INTO suppliers (name, whatsapp) VALUES (?, ?)",
    name.trim(),
    whatsapp.replace(/\D/g, ""),
  );
}

export async function listProducts(): Promise<ProductRecord[]> {
  const database = await databasePromise;
  return database.getAllAsync<ProductRecord>(
    `SELECT id, name, category, allows_box, allows_unit, allows_piece, allows_tray
     FROM products
     ORDER BY category COLLATE NOCASE, name COLLATE NOCASE`,
  );
}

export async function createProduct(input: {
  name: string;
  category: string;
  allowsBox: boolean;
  allowsUnit: boolean;
  allowsPiece?: boolean;
  allowsTray?: boolean;
}): Promise<void> {
  const database = await databasePromise;
  await database.runAsync(
    `INSERT INTO products (name, category, allows_box, allows_unit, allows_piece, allows_tray)
     VALUES (?, ?, ?, ?, ?, ?)`,
    input.name.trim(),
    input.category.trim(),
    input.allowsBox ? 1 : 0,
    input.allowsUnit ? 1 : 0,
    input.allowsPiece ? 1 : 0,
    input.allowsTray ? 1 : 0,
  );
}

export async function updateSupplierContact(id:number,whatsapp:string):Promise<void>{
 const digits=whatsapp.replace(/\D/g,"");
 if(![10,11,12,13].includes(digits.length))throw new Error("Número inválido");
 await (await databasePromise).runAsync("UPDATE suppliers SET whatsapp=? WHERE id=?",digits,id);
}
export async function isSeedApplied():Promise<boolean>{
 return !!(await (await databasePromise).getFirstAsync("SELECT id FROM app_setup WHERE id=?","italia-2026-12-09"));
}
export async function markSeedApplied():Promise<void>{
 await (await databasePromise).runAsync("INSERT OR IGNORE INTO app_setup (id) VALUES (?)","italia-2026-12-09");
}
export async function seedRegistry(supplierNames:string[],products: {name:string;category:string;box:boolean;unit:boolean;piece:boolean;tray:boolean}[]){
 const database=await databasePromise;
 const norm=(s:string)=>s.normalize("NFC").trim().toLocaleLowerCase("pt-BR");
 await database.withExclusiveTransactionAsync(async tx=>{
  const existingSuppliers=await tx.getAllAsync<{name:string}>("SELECT name FROM suppliers");
  const names=new Set(existingSuppliers.map(s=>norm(s.name)));
  for(const name of supplierNames){if(!names.has(norm(name))){await tx.runAsync("INSERT INTO suppliers (name,whatsapp) VALUES (?,?)",name,"");names.add(norm(name));}}
  const existingProducts=await tx.getAllAsync<{id:number;name:string}>("SELECT id,name FROM products");
  const lookup=new Map(existingProducts.map(p=>[norm(p.name),p.id]));
  for(const p of products){
   const existing=lookup.get(norm(p.name));
   const flags=[Number(p.box),Number(p.unit),Number(p.piece),Number(p.tray)] as const;
   if(existing!==undefined){await tx.runAsync("UPDATE products SET allows_box=MAX(allows_box,?),allows_unit=MAX(allows_unit,?),allows_piece=MAX(allows_piece,?),allows_tray=MAX(allows_tray,?) WHERE id=?",...flags,existing);}
   else{const result=await tx.runAsync("INSERT INTO products (name,category,allows_box,allows_unit,allows_piece,allows_tray) VALUES (?,?,?,?,?,?)",p.name,p.category,...flags);lookup.set(norm(p.name),result.lastInsertRowId);}
  }
 });
}
