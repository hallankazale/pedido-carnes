import {unlockSeed} from "../domain/setup/seed";
import {seedRegistry,markSeedApplied} from "../infrastructure/database/database";
import {importOrders} from "../infrastructure/database/purchaseHistory";
import {listPriceTables,savePriceTable} from "../infrastructure/database/priceTables";
import {supplierKey} from "../domain/catalog/priceTable";
export async function applyInitialData(code:string){
 const data=unlockSeed(code);
 const products=data.orders.flatMap(o=>o.items.map(i=>({name:i.product,category:o.supplier==="JBS"?"Bovinos":o.supplier==="Forteza"?"Suínos e embutidos":"Aves e frios",box:i.unit==="cx"||i.unit==="a confirmar",unit:i.unit==="un"||i.unit==="a confirmar",piece:i.unit==="pç",tray:i.unit==="bd"})));
 await seedRegistry(data.suppliers,products);
 await importOrders(data.orders);
 const existing=await listPriceTables();
 // Preserve alterações locais e permita tentar novamente após falha parcial.
 for(const table of data.tables){if(!existing.some(t=>supplierKey(t.supplier)===supplierKey(table.supplier)&&t.effectiveDate===table.effectiveDate))await savePriceTable(table);}
 await markSeedApplied();
}
