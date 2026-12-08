import { comparePrice, parsePriceTable } from "./priceTable";
const item = {code:"001",description:"Exemplo",category:"Bovinos",priceCents:1000,unit:null};
const table = {version:1,supplier:"Fornecedor teste",effectiveDate:"2026-12-07",items:[item]};
test("preserva centavos, códigos e preços ausentes", () => {
  expect(parsePriceTable(JSON.stringify({...table,items:[{...item,priceCents:null}]})).items[0]?.priceCents).toBeNull();
  expect(parsePriceTable(JSON.stringify(table)).items[0]?.code).toBe("001");
});
test("rejeita códigos duplicados e data inválida", () => {
  expect(()=>parsePriceTable(JSON.stringify({...table,items:[item,item]}))).toThrow();
  expect(()=>parsePriceTable(JSON.stringify({...table,effectiveDate:"2026-02-30"}))).toThrow();
});
test("compara apenas códigos e unidades compatíveis", () => {
  expect(comparePrice({...item,priceCents:900},item)).toBe(-100);
  expect(comparePrice({...item,unit:"kg"},item)).toBeNull();
  expect(comparePrice({...item,priceCents:null},item)).toBeNull();
});
