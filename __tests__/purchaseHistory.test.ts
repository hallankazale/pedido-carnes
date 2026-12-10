import {parseOrders,countMissing} from "../src/domain/order/purchaseHistory";
const order={id:"test-1",supplier:"Fornecedor teste",date:"2026-12-09",items:[{product:"Corte",quantity:2,unit:"pç",delivery:"missing"}]};
const pack=(orders:unknown[])=>JSON.stringify({version:1,orders});
test("preserva peças e faltas",()=>{const [o]=parseOrders(pack([order]));expect(o.items[0].unit).toBe("pç");expect(countMissing(o)).toBe(1);});
test("rejeita negativos e ids repetidos",()=>{expect(()=>parseOrders(pack([order,order]))).toThrow();expect(()=>parseOrders(pack([{...order,items:[{...order.items[0],quantity:-1}]}]))).toThrow();});
test("permite quantidade não informada",()=>{expect(parseOrders(pack([{...order,items:[{...order.items[0],quantity:null}]}]))[0].items[0].quantity).toBeNull();});
