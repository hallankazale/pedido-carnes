import {useEffect,useState} from "react";
import {SearchField,FilterTabs} from "./SearchControls";
import {matchesSearch} from "../domain/catalog/search";
import {Alert,ScrollView,StyleSheet,Text,TextInput,TouchableOpacity,View} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import {parseOrders,PurchaseOrder,countMissing} from "../domain/order/purchaseHistory";
import {importOrders,listOrders,updateDelivery} from "../infrastructure/database/purchaseHistory";
const labels={pending:"A conferir",received:"Recebido",missing:"Não entregue"};
export default function PurchaseHistoryScreen({onBack,onRepeat}:{onBack:()=>void;onRepeat:(order:PurchaseOrder)=>void}){
 const [orders,setOrders]=useState<PurchaseOrder[]>([]);
 const [preview,setPreview]=useState<PurchaseOrder[]>([]);
 const [query,setQuery]=useState("");
 const [filter,setFilter]=useState("Todos");
 const [busy,setBusy]=useState(false);
 const [selected,setSelected]=useState<string|null>(null);
 async function refresh(){setOrders(await listOrders());}
 useEffect(()=>{void refresh().catch(()=>Alert.alert("Erro","Não foi possível carregar o histórico."));},[]);
 async function choose(){
  setBusy(true);
  try{
   const r=await DocumentPicker.getDocumentAsync({type:["application/json","text/plain","application/octet-stream"],copyToCacheDirectory:true});
   if(r.canceled)return;
   const asset=r.assets[0];const info=await FileSystem.getInfoAsync(asset.uri);
   if(!info.exists||info.isDirectory||info.size>2000000)throw new Error("Arquivo inválido");
   setPreview(parseOrders(await FileSystem.readAsStringAsync(asset.uri)));
  }catch{Alert.alert("Arquivo inválido","Selecione um JSON de pedidos de até 2 MB.");}finally{setBusy(false);}
 }
 async function confirm(){setBusy(true);try{await importOrders(preview);await refresh();setPreview([]);}catch{Alert.alert("Erro","Não foi possível salvar.");}finally{setBusy(false);}}
 async function change(id:string,index:number,delivery:PurchaseOrder["items"][number]["delivery"]){setBusy(true);try{await updateDelivery(id,index,delivery);await refresh();}catch{Alert.alert("Erro","Não foi possível atualizar.");}finally{setBusy(false);}}
 const visible=orders.filter(o=>matchesSearch(o.supplier+" "+o.date+" "+o.items.map(i=>i.product).join(" "),query)&&(filter==="Todos"||(filter==="Com faltas"?o.items.some(i=>i.delivery==="missing"):filter==="A conferir"?o.items.some(i=>i.delivery==="pending"):o.items.every(i=>i.delivery==="received"))));
 return <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
  <TouchableOpacity onPress={onBack}><Text style={s.link}>‹ Voltar</Text></TouchableOpacity>
  <Text style={s.kicker}>ITÁLIA / RECEBIMENTO</Text><Text style={s.title}>Histórico de pedidos</Text>
  <View style={s.hero}><Text style={s.heroTitle}>{orders.length} pedidos</Text><Text style={s.heroText}>{orders.reduce((n,o)=>n+countMissing(o),0)} itens não entregues · Dados locais</Text></View>
  <TouchableOpacity style={s.button} disabled={busy} onPress={()=>void choose()}><Text style={s.white}>Importar pedidos JSON</Text></TouchableOpacity>
  {preview.length>0&&<View style={s.card}><Text style={s.heading}>Conferir {preview.length} pedidos</Text>{preview.map(o=><Text key={o.id}>{o.date} · {o.supplier} · {o.items.length} itens</Text>)}<TouchableOpacity style={s.button} disabled={busy} onPress={()=>void confirm()}><Text style={s.white}>Confirmar importação</Text></TouchableOpacity><TouchableOpacity onPress={()=>setPreview([])}><Text style={s.link}>Cancelar</Text></TouchableOpacity></View>}
  <SearchField placeholder="Buscar fornecedor, data ou produto" value={query} onChange={setQuery}/><FilterTabs values={["Todos","Com faltas","A conferir","Recebidos"]} selected={filter} onSelect={setFilter}/>
  {visible.map(o=><View key={o.id} style={s.card}><TouchableOpacity onPress={()=>setSelected(selected===o.id?null:o.id)}><Text style={s.heading}>{o.supplier} · {o.date}</Text><Text style={s.muted}>{o.items.length} itens · {countMissing(o)} faltas · {o.items.filter(i=>i.delivery==="pending").length} a conferir</Text><Text style={s.link}>{selected===o.id?"Ocultar":"Conferir entrega ›"}</Text></TouchableOpacity>
  <TouchableOpacity disabled={busy} onPress={()=>onRepeat(o)} style={s.chip}><Text style={s.link}>Repetir pedido ›</Text></TouchableOpacity>
  {selected===o.id&&o.items.map((i,index)=><View style={s.item} key={index}><Text style={s.heading}>{i.product}</Text><Text style={s.muted}>{i.quantity??"Quantidade não informada"} · {i.unit}</Text><Text style={{color:i.delivery==="missing"?"#A32B2B":"#245B43",fontWeight:"700"}}>{labels[i.delivery]}</Text><View style={s.actions}>{(["pending","received","missing"] as const).map(status=><TouchableOpacity key={status} disabled={busy} style={[s.chip,i.delivery===status&&s.active]} onPress={()=>void change(o.id,index,status)}><Text style={i.delivery===status?s.white:s.link}>{labels[status]}</Text></TouchableOpacity>)}</View></View>)}</View>)}
  {visible.length===0&&<Text style={s.muted}>Nenhum pedido encontrado. Salve um novo pedido ou importe seu histórico.</Text>}
 </ScrollView>;
}
const s=StyleSheet.create({page:{padding:22,paddingBottom:40,gap:13},title:{fontSize:30,fontWeight:"800",color:"#183A2D"},kicker:{fontSize:11,letterSpacing:1.5,fontWeight:"800",color:"#527360"},hero:{backgroundColor:"#183A2D",padding:20,borderRadius:22,gap:7},heroTitle:{fontSize:25,color:"#FFF",fontWeight:"800"},heroText:{color:"#EAD9B7"},card:{backgroundColor:"#FFF",borderRadius:18,padding:15,gap:10,borderWidth:1,borderColor:"#E2E9E2"},heading:{fontSize:16,fontWeight:"800",color:"#183A2D"},muted:{color:"#657469",lineHeight:20},link:{color:"#245B43",fontWeight:"700",fontSize:13},button:{backgroundColor:"#245B43",padding:14,borderRadius:14,alignItems:"center"},white:{color:"#FFF",fontWeight:"700",fontSize:13},input:{backgroundColor:"#FFF",borderWidth:1,borderColor:"#DCE5DC",padding:14,borderRadius:14},item:{borderTopWidth:1,borderColor:"#E2E9E2",paddingTop:12,gap:7},actions:{flexDirection:"row",flexWrap:"wrap",gap:6},chip:{backgroundColor:"#EAF2E9",borderRadius:10,padding:9},active:{backgroundColor:"#245B43"}});
