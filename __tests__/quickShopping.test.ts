import {matchesSearch,parseQuantity} from "../src/domain/catalog/search";
import {repeatItems} from "../src/domain/order/repeatOrder";
import type {PurchaseOrder} from "../src/domain/order/purchaseHistory";
test("busca sem acentos e com palavras fora de ordem",()=>{expect(matchesSearch("Coxão mole bovino","mole coxao")).toBe(true);expect(matchesSearch("Fígado","figado")).toBe(true);expect(matchesSearch("Costela","coxao")).toBe(false);});
test("quantidades válidas e limites",()=>{expect(parseQuantity("50")).toBe(50);expect(parseQuantity("")).toBe(0);expect(parseQuantity("-1")).toBeNull();expect(parseQuantity("3.5")).toBeNull();expect(parseQuantity("1000")).toBe(999);});
test("repete somente itens com unidade e quantidade conhecidas",()=>{const order:PurchaseOrder={id:"x",date:"2026-12-09",supplier:"Teste",items:[{product:"Costela",quantity:30,unit:"pç",delivery:"missing"},{product:"Fígado",quantity:null,unit:"cx",delivery:"pending"}]};const result=repeatItems(order,[{id:1,name:"Costela",allows_box:0,allows_unit:0,allows_piece:1,allows_tray:0}]);expect(result.draft["1-PIECE"]?.quantity).toBe(30);expect(result.omitted).toEqual(["Fígado"]);});
