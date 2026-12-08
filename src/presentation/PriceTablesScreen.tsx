import { useEffect, useMemo, useState } from "react";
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
  const [busy, setBusy] = useState(false);
  useEffect(() => { let active = true; listPriceTables().then(rows => { if (active) {setTables(rows); setSelected(rows[0] ?? null);} }).catch(() => Alert.alert("Erro", "Não foi possível carregar as tabelas.")); return () => {active = false;}; }, []);
  const table = preview ?? selected;
  const previous = tables.find(t => table && supplierKey(t.supplier) === supplierKey(table.supplier) && t.effectiveDate < table.effectiveDate);
  const previousItems = useMemo(() => new Map(previous?.items.map(item => [item.code, item])), [previous]);
  const items = (table?.items ?? []).filter(item => (item.code + " " + item.description + " " + item.category).toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")));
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
      setRaw(text); setPreview(validated); setSearch("");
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
  return <FlatList style={styles.page} contentContainerStyle={styles.content} data={items} keyExtractor={item => item.code} keyboardShouldPersistTaps="handled"
    ListHeaderComponent={<View style={styles.header}>
      <TouchableOpacity onPress={onBack}><Text style={styles.link}>‹ Voltar</Text></TouchableOpacity>
      <Text style={styles.title}>Tabelas de preços</Text>
      <Text style={styles.muted}>Importe o arquivo JSON do fornecedor ou cole seu conteúdo. Os dados ficam no seu aparelho.</Text>
      <TouchableOpacity style={styles.button} disabled={busy} onPress={() => void selectFile()}><Text style={styles.white}>Selecionar arquivo JSON</Text></TouchableOpacity>
      <TextInput style={styles.input} multiline value={raw} onChangeText={value => {setRaw(value); setPreview(null);}} editable={!busy} placeholder="Cole o conteúdo JSON aqui" autoCorrect={false} autoCapitalize="none"/>
      <TouchableOpacity style={styles.button} disabled={busy} onPress={() => {try {setPreview(parsePriceTable(raw));setSearch("");} catch {Alert.alert("Tabela inválida", "Confira o formato JSON, data, códigos únicos e preços em centavos.");}}}><Text style={styles.white}>Conferir importação</Text></TouchableOpacity>
      {preview && <><Text style={styles.heading}>Prévia — {preview.items.length} produtos</Text><TouchableOpacity style={styles.button} disabled={busy} onPress={() => void confirmImport()}><Text style={styles.white}>{busy ? "Salvando..." : "Confirmar e salvar"}</Text></TouchableOpacity><TouchableOpacity disabled={busy} onPress={() => setPreview(null)}><Text style={styles.link}>Cancelar prévia</Text></TouchableOpacity></>}
      {!preview && <><Text style={styles.heading}>Histórico de tabelas</Text>{tables.map(t => <TouchableOpacity key={supplierKey(t.supplier)+t.effectiveDate} style={styles.card} onPress={() => {setSelected(t);setSearch("");}}><Text style={styles.heading}>{t.supplier} · {t.effectiveDate}</Text><Text style={styles.muted}>{t.items.length} produtos{selected === t ? " · selecionada" : ""}</Text></TouchableOpacity>)}</>}
      {table && <><Text style={styles.heading}>{table.supplier} — {table.effectiveDate}</Text><Text style={styles.muted}>{previous ? "Comparação nominal com " + previous.effectiveDate : "Sem tabela anterior para comparar"}. Unidade não informada precisa ser confirmada.</Text><TextInput style={styles.search} value={search} onChangeText={setSearch} placeholder="Buscar código ou produto"/></>}
    </View>}
    renderItem={({item}) => {const delta = comparePrice(item, previousItems.get(item.code)); return <View style={styles.card}><Text style={styles.heading}>{item.description}</Text><Text style={styles.muted}>{item.code.startsWith("local-") ? "Código do fornecedor pendente" : item.code} · {item.category}</Text><Text style={styles.price}>{formatPrice(item.priceCents)} · {item.unit ?? "Unidade a confirmar"}</Text>{delta !== null && <Text style={{color: delta > 0 ? "#A32B2B" : delta < 0 ? "#167C4A" : "#68717B"}}>{delta === 0 ? "Sem alteração" : (delta > 0 ? "Aumento: " : "Redução: ") + formatPrice(Math.abs(delta))}</Text>}</View>;}}
    ListEmptyComponent={<Text style={styles.muted}>{table ? "Nenhum produto encontrado." : "Nenhuma tabela cadastrada."}</Text>}/>;
}
const styles = StyleSheet.create({
 page:{flex:1,backgroundColor:"#F6F5F1"},content:{padding:20,gap:10,paddingBottom:40},header:{gap:12},title:{fontSize:27,fontWeight:"900",color:"#1C252E"},heading:{fontSize:16,fontWeight:"800",color:"#1C252E"},muted:{fontSize:13,color:"#5D6873"},link:{fontSize:16,fontWeight:"700",color:"#167C4A",paddingVertical:10},input:{minHeight:110,borderWidth:1,borderColor:"#D8D5CB",borderRadius:14,padding:12,backgroundColor:"#FFF",textAlignVertical:"top"},search:{minHeight:48,borderWidth:1,borderColor:"#D8D5CB",borderRadius:14,padding:12,backgroundColor:"#FFF"},button:{backgroundColor:"#167C4A",borderRadius:14,minHeight:50,alignItems:"center",justifyContent:"center"},white:{color:"#FFF",fontWeight:"800",fontSize:16},card:{padding:14,borderRadius:14,backgroundColor:"#FFF",borderWidth:1,borderColor:"#E2E0D8",gap:5},price:{fontSize:17,fontWeight:"800",color:"#167C4A"}
});
