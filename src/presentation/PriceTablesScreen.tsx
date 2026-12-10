import { useEffect, useMemo, useState } from "react";
import { SearchField,FilterTabs } from "./SearchControls";
import { matchesSearch } from "../domain/catalog/search";
import { Feather } from "@expo/vector-icons";
import * as DocumentPicker from "expo-document-picker";
import * as FileSystem from "expo-file-system";
import { Alert, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { comparePrice, formatPrice, parsePriceTable, PriceTable, supplierKey } from "../domain/catalog/priceTable";
import { listPriceTables, savePriceTable } from "../infrastructure/database/priceTables";

export default function PriceTablesScreen({onBack}: {onBack: () => void}) {
  const [tables, setTables] = useState<PriceTable[]>([]);
  const [selected, setSelected] = useState<PriceTable | null>(null);
  const [preview, setPreview] = useState<PriceTable | null>(null);
  const [raw, setRaw] = useState("");
  const [search, setSearch] = useState("");
  const [supplierFilter,setSupplierFilter]=useState("Todos");
  const [categoryFilter,setCategoryFilter]=useState("Todos");
  const [sort,setSort]=useState("Produto");
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState(false);
  const [compareMode,setCompareMode]=useState(false);
  const [left,setLeft]=useState<string|null>(null);
  const [right,setRight]=useState<string|null>(null);
  useEffect(() => { let active = true; listPriceTables().then(rows => { if (active) {setTables(rows); setSelected(rows[0] ?? null);} }).catch(() => Alert.alert("Erro", "Não foi possível carregar as tabelas.")); return () => {active = false;}; }, []);
  const table = preview ?? selected;
  const latest = tables.filter((t,i)=>!tables.some((other,j)=>j!==i&&supplierKey(t.supplier)===supplierKey(other.supplier)&&other.effectiveDate>t.effectiveDate));
  const choices=latest.flatMap(t=>t.items.filter(i=>i.priceCents!==null).map(i=>({key:supplierKey(t.supplier)+":"+i.code,supplier:t.supplier,date:t.effectiveDate,item:i})));
  const matching=choices.filter(c=>matchesSearch(c.item.description+" "+c.supplier+" "+c.item.category+" "+c.item.code,search)&&(supplierFilter==="Todos"||supplierFilter===c.supplier)).sort((a,b)=>sort==="Menor preço"?(a.item.priceCents??Infinity)-(b.item.priceCents??Infinity):a.item.description.localeCompare(b.item.description,"pt-BR"));
  const a=choices.find(c=>c.key===left), b=choices.find(c=>c.key===right);
  const previous = tables.find(t => table && supplierKey(t.supplier) === supplierKey(table.supplier) && t.effectiveDate < table.effectiveDate);
  const previousItems = useMemo(() => new Map(previous?.items.map(item => [item.code, item])), [previous]);
  const categories=Array.from(new Set((table?.items??[]).map(i=>i.category))).filter(c=>c!=="Todos");
  const items=(table?.items??[]).filter(i=>matchesSearch(i.code+" "+i.description+" "+i.category,search)&&(categoryFilter==="Todos"||categoryFilter===i.category));
  async function selectFile() {
    if (busy) return;
    setBusy(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({type: ["application/json", "text/plain", "application/octet-stream"], copyToCacheDirectory: true});
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset) throw new Error("Arquivo não encontrado.");
      const info = await FileSystem.getInfoAsync(asset.uri);
      if (!info.exists || info.isDirectory || info.size > 2000000) throw new Error("Arquivo inválido ou maior que 2 MB.");
      const text = await FileSystem.readAsStringAsync(asset.uri);
      const validated = parsePriceTable(text);
      setRaw(text); setPreview(validated); setSearch("");setCategoryFilter("Todos");
    } catch { Alert.alert("Importação não concluída", "Selecione um arquivo JSON válido de até 2 MB."); }
    finally { setBusy(false); }
  }
  async function confirmImport() {
    if (!preview || busy) return;
    setBusy(true);
    try {
      const result = await savePriceTable(preview);
      const rows = await listPriceTables();
      setTables(rows); setSelected(preview); setPreview(null); setRaw("");
      Alert.alert(result === "duplicate" ? "Tabela já cadastrada" : "Tabela salva", "Os preços anteriores foram preservados.");
    } catch (error) { Alert.alert("Importação não concluída", error instanceof Error ? error.message : "Erro ao salvar."); }
    finally { setBusy(false); }
  }
  if(compareMode)return <FlatList style={styles.page} contentContainerStyle={styles.content} data={matching} keyExtractor={c=>c.key} keyboardShouldPersistTaps="handled"
    ListHeaderComponent={<View style={styles.header}><TouchableOpacity onPress={()=>{setCompareMode(false);setSearch("");}}><Text style={styles.link}>‹ Voltar às tabelas</Text></TouchableOpacity><Text style={styles.title}>Comparar fornecedores</Text><Text style={styles.muted}>Escolha dois cortes equivalentes. Confira linha, conservação e unidade antes de comprar.</Text>
    {[a,b].map((c,index)=><View key={index} style={styles.card}><Text style={styles.heading}>Opção {index+1}</Text><Text style={styles.muted}>{c?c.supplier+" · "+c.item.description+" · "+c.date:"Selecione abaixo"}</Text>{c&&<Text style={styles.price}>{formatPrice(c.item.priceCents)} · {c.item.unit??"Unidade a confirmar"}</Text>}</View>)}
    {a&&b&&<View style={styles.card}><Text style={styles.heading}>{a.item.unit!==null&&a.item.unit===b.item.unit?"Diferença de preço":"Diferença nominal (unidades a verificar)"}</Text><Text style={styles.price}>{formatPrice(Math.abs(a.item.priceCents!-b.item.priceCents!))}</Text><Text style={styles.muted}>{a.item.priceCents===b.item.priceCents?"Mesmo valor nominal":(a.item.priceCents!<b.item.priceCents!?a.supplier:b.supplier)+" tem menor valor nominal"}</Text></View>}
    <TouchableOpacity onPress={()=>{setLeft(null);setRight(null);}}><Text style={styles.link}>Limpar seleção</Text></TouchableOpacity><SearchField value={search} onChange={setSearch} placeholder="Buscar produto ou fornecedor"/><FilterTabs values={["Todos",...Array.from(new Set(latest.map(t=>t.supplier))).filter(n=>n!=="Todos")]} selected={supplierFilter} onSelect={setSupplierFilter}/><FilterTabs values={["Produto","Menor preço"]} selected={sort} onSelect={setSort}/><Text style={styles.muted}>{matching.length} cotações · Ordem nominal, confirme as unidades.</Text></View>}
    renderItem={({item:c})=><TouchableOpacity style={styles.card} onPress={()=>{if(!left||right){setLeft(c.key);setRight(null);}else if(left!==c.key)setRight(c.key);}}><Text style={styles.heading}>{c.item.description}</Text><Text style={styles.muted}>{c.supplier} · {c.item.category} · {c.date}</Text><Text style={styles.price}>{formatPrice(c.item.priceCents)}</Text></TouchableOpacity>}/>;
  return <FlatList style={styles.page} contentContainerStyle={styles.content} data={items} keyExtractor={item => item.code} keyboardShouldPersistTaps="handled"
    ListHeaderComponent={<View style={styles.header}>
      <View style={styles.top}><TouchableOpacity accessibilityLabel="Voltar" style={styles.back} onPress={onBack}><Feather name="arrow-left" size={22} color="#183A2D"/></TouchableOpacity><Text style={styles.kicker}>ITÁLIA / COMPRAS</Text></View>
      <Text style={styles.title}>Tabelas de preços</Text>
      <SearchField value={search} onChange={setSearch} placeholder="Pesquisar nesta tabela"/>
      <TouchableOpacity style={styles.button} onPress={()=>{setSupplierFilter("Todos");setCompareMode(true);}}><Text style={styles.white}>Pesquisar e comparar todos os fornecedores</Text></TouchableOpacity>
      <Text style={styles.muted}>Seu histórico de cotações em um só lugar.</Text>
      <View style={styles.hero}><View style={styles.heroIcon}><Feather name="file-plus" size={24} color="#F1D9A7"/></View><Text style={styles.heroTitle}>Nova cotação</Text><Text style={styles.heroText}>Importe a lista preparada do fornecedor. Os dados ficam no seu aparelho.</Text><TouchableOpacity style={styles.heroButton} disabled={busy} onPress={() => void selectFile()}><Feather name="upload" size={18} color="#183A2D"/><Text style={styles.heroButtonText}>Selecionar arquivo JSON</Text></TouchableOpacity></View>
      <TouchableOpacity onPress={() => setManual(value=>!value)} disabled={busy}><Text style={styles.link}>{manual?"Ocultar entrada manual":"Colar conteúdo manualmente"}</Text></TouchableOpacity>
      {manual && <>
      <TextInput style={styles.input} multiline value={raw} onChangeText={value => {setRaw(value); setPreview(null);}} editable={!busy} placeholder="Cole o conteúdo JSON aqui" autoCorrect={false} autoCapitalize="none"/>
      <TouchableOpacity style={styles.button} disabled={busy} onPress={() => {try {setPreview(parsePriceTable(raw));setSearch("");setCategoryFilter("Todos");} catch {Alert.alert("Tabela inválida", "Confira o formato JSON, data, códigos únicos e preços em centavos.");}}}><Text style={styles.white}>Conferir importação</Text></TouchableOpacity></>}
      {preview && <><Text style={styles.heading}>Prévia — {preview.items.length} produtos</Text><TouchableOpacity style={styles.button} disabled={busy} onPress={() => void confirmImport()}><Text style={styles.white}>{busy ? "Salvando..." : "Confirmar e salvar"}</Text></TouchableOpacity><TouchableOpacity disabled={busy} onPress={() => setPreview(null)}><Text style={styles.link}>Cancelar prévia</Text></TouchableOpacity></>}
      {!preview && <><View style={styles.sectionRow}><Text style={styles.sectionTitle}>Histórico de tabelas</Text><Text style={styles.muted}>{tables.length} registro(s)</Text></View>{tables.map(t => <TouchableOpacity key={supplierKey(t.supplier)+t.effectiveDate} style={styles.card} onPress={() => {setSelected(t);setSearch("");setCategoryFilter("Todos");}}><Text style={styles.heading}>{t.supplier} · {t.effectiveDate}</Text><Text style={styles.muted}>{t.items.length} produtos{selected === t ? " · selecionada" : ""}</Text></TouchableOpacity>)}</>}
      {table && <><Text style={styles.heading}>{table.supplier} — {table.effectiveDate}</Text><Text style={styles.muted}>{previous ? "Comparação nominal com " + previous.effectiveDate : "Sem tabela anterior para comparar"}. Unidade não informada precisa ser confirmada.</Text><FilterTabs values={["Todos",...categories]} selected={categoryFilter} onSelect={setCategoryFilter}/><Text style={styles.muted}>{items.length} produtos encontrados</Text></>}
    </View>}
    renderItem={({item}) => {const delta = comparePrice(item, previousItems.get(item.code)); return <View style={styles.card}><Text style={styles.heading}>{item.description}</Text><Text style={styles.muted}>{item.code.startsWith("local-") ? "Código do fornecedor pendente" : item.code} · {item.category}</Text><Text style={styles.price}>{formatPrice(item.priceCents)} · {item.unit ?? "Unidade a confirmar"}</Text>{delta !== null && <Text style={{color: delta > 0 ? "#A32B2B" : delta < 0 ? "#167C4A" : "#68717B"}}>{delta === 0 ? "Sem alteração" : (delta > 0 ? "Aumento: " : "Redução: ") + formatPrice(Math.abs(delta))}</Text>}</View>;}}
    ListEmptyComponent={<View style={styles.empty}><View style={styles.emptyIcon}><Feather name={table?"search":"layers"} size={26} color="#527360"/></View><Text style={styles.heading}>{table ? "Nenhum produto encontrado" : "Sua primeira cotação"}</Text><Text style={styles.emptyText}>{table?"Experimente outro termo de busca.":"Importe uma tabela para começar a acompanhar os preços dos seus fornecedores."}</Text></View>}/>;
}
const styles = StyleSheet.create({
 page:{flex:1,backgroundColor:"#F5F7F4"},content:{padding:22,gap:10,paddingBottom:40},header:{gap:12},top:{flexDirection:"row",alignItems:"center",gap:12},back:{width:44,height:44,borderRadius:15,backgroundColor:"#FFF",borderWidth:1,borderColor:"#E2E9E2",alignItems:"center",justifyContent:"center"},kicker:{fontSize:11,letterSpacing:1.5,color:"#527360",fontWeight:"800"},title:{fontSize:32,fontWeight:"800",letterSpacing:-1.2,color:"#183A2D"},heading:{fontSize:16,fontWeight:"800",color:"#223C30"},muted:{fontSize:13,lineHeight:20,color:"#657469"},link:{fontSize:14,fontWeight:"700",color:"#245B43",paddingVertical:6},hero:{backgroundColor:"#183A2D",borderRadius:25,padding:21,gap:10,elevation:3},heroIcon:{width:44,height:44,borderRadius:14,backgroundColor:"#2B4D3D",alignItems:"center",justifyContent:"center"},heroTitle:{fontSize:24,fontWeight:"800",color:"#FFF",letterSpacing:-0.5},heroText:{fontSize:14,lineHeight:21,color:"#C5D3C7"},heroButton:{minHeight:50,borderRadius:14,backgroundColor:"#EAD9B7",alignItems:"center",justifyContent:"center",flexDirection:"row",gap:9,marginTop:4},heroButtonText:{fontSize:14,fontWeight:"800",color:"#183A2D"},sectionRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginTop:5},sectionTitle:{fontSize:18,fontWeight:"800",color:"#223C30"},input:{minHeight:110,borderWidth:1,borderColor:"#DCE5DC",borderRadius:16,padding:12,backgroundColor:"#FFF",textAlignVertical:"top"},search:{minHeight:48,borderWidth:1,borderColor:"#DCE5DC",borderRadius:14,padding:12,backgroundColor:"#FFF"},button:{backgroundColor:"#245B43",borderRadius:14,minHeight:50,alignItems:"center",justifyContent:"center"},white:{color:"#FFF",fontWeight:"800",fontSize:16},card:{padding:15,borderRadius:18,backgroundColor:"#FFF",borderWidth:1,borderColor:"#E2E9E2",gap:5},price:{fontSize:17,fontWeight:"800",color:"#245B43"},empty:{borderWidth:1,borderColor:"#E2E9E2",backgroundColor:"#FFF",borderRadius:20,padding:25,gap:9,alignItems:"center"},emptyIcon:{width:54,height:54,borderRadius:18,backgroundColor:"#EAF2E9",alignItems:"center",justifyContent:"center"},emptyText:{textAlign:"center",fontSize:13,lineHeight:20,color:"#657469"}
});
