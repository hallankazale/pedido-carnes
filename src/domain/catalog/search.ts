/** Pesquisa offline tolerante a acentos e à ordem das palavras. */
export function searchKey(value:string):string {
 return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
}
export function matchesSearch(value:string,query:string):boolean {
 const normalized=searchKey(value);
 return searchKey(query).split(/\s+/).every(token=>normalized.includes(token));
}
export function parseQuantity(value:string):number|null {
 if(!/^\d{0,6}$/.test(value))return null;
 return Math.min(999,Number(value)||0);
}
