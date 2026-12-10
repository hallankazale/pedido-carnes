import type {PurchaseOrder} from "./purchaseHistory";
import type {OrderUnit} from "./orderMessage";
import {searchKey} from "../catalog/search";
type Product = {id:number;name:string;allows_box:number;allows_unit:number;allows_piece:number;allows_tray:number};
const units={cx:"BOX",un:"UNIT","pç":"PIECE",bd:"TRAY"} as const;
const flags={BOX:"allows_box",UNIT:"allows_unit",PIECE:"allows_piece",TRAY:"allows_tray"} as const;
/** Never guess missing units or quantities when repeating an order. */
export function repeatItems<T extends Product>(order:PurchaseOrder,products:T[]){
 const draft:Record<string,{product:T;unit:OrderUnit;quantity:number}>={};
 const omitted:string[]=[];
 for(const item of order.items){
  const matches=products.filter(p=>searchKey(p.name)===searchKey(item.product));
  const product=matches.length===1?matches[0]:undefined;
  const unit=item.unit==="a confirmar"?undefined:units[item.unit];
  if(!product||!unit||!product[flags[unit]]||item.quantity===null||item.quantity>999){omitted.push(item.product);continue;}
  const key=product.id+"-"+unit,quantity=(draft[key]?.quantity??0)+item.quantity;
  if(quantity>999){omitted.push(item.product);continue;}
  draft[key]={product,unit,quantity};
 }
 return {draft,omitted};
}
