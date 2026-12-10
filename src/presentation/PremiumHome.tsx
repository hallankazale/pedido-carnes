import { Feather } from "@expo/vector-icons";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
type IconName = keyof typeof Feather.glyphMap;
type Props = {supplierCount:number; productCount:number; onNewOrder:()=>void; onOpenSuppliers:()=>void; onOpenProducts:()=>void; onOpenPriceTables:()=>void; onOpenHistory:()=>void; onSetup?:()=>void};
export default function PremiumHome(p: Props) {
  const day = new Intl.DateTimeFormat("pt-BR",{day:"numeric",month:"long"}).format(new Date());
  return <View style={s.page}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.content}>
      <View style={s.top}>
        <View style={s.mark}><Text style={s.markText}>I</Text><View style={s.flag}><View style={[s.flagPart,{backgroundColor:"#47966D"}]}/><View style={[s.flagPart,{backgroundColor:"#FFF"}]}/><View style={[s.flagPart,{backgroundColor:"#BD6465"}]}/></View></View>
        <View style={{flex:1}}><Text style={s.brand}>ITÁLIA</Text><Text style={s.brandSub}>GESTÃO DE COMPRAS</Text></View>
        <View style={s.date}><Feather name="calendar" size={14} color="#68766D"/><Text style={s.dateText}>{day}</Text></View>
      </View>
      <View style={s.intro}><Text style={s.kicker}>CENTRAL DO COMPRADOR</Text><Text style={s.title}>Suas compras,{"\n"}sob controle.</Text><Text style={s.subtitle}>Organize fornecedores, consulte preços e prepare pedidos em poucos toques.</Text></View>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Pesquisar produtos" style={s.catalog} onPress={p.onOpenProducts}><Feather name="search" size={22} color="#245B43"/><Text style={[s.small,{flex:1,fontSize:15}]}>Pesquisar produtos...</Text><Feather name="chevron-right" size={20} color="#64766A"/></TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Novo pedido" activeOpacity={0.88} style={s.hero} onPress={p.onNewOrder}>
        <View style={s.heroTop}><View style={s.heroIcon}><Feather name="shopping-cart" color="#F1D9A7" size={25}/></View><Text style={s.heroTag}>AÇÃO PRINCIPAL</Text></View>
        <Text style={s.heroTitle}>Novo pedido</Text><Text style={s.heroDescription}>Monte sua lista e envie ao fornecedor.</Text>
        <View style={s.heroBottom}><Text style={s.heroAction}>Começar pedido</Text><View style={s.arrow}><Feather name="arrow-up-right" size={20} color="#183A2D"/></View></View>
      </TouchableOpacity>
      <View style={s.sectionRow}><Text style={s.section}>Visão geral</Text><Text style={s.small}>Seus cadastros</Text></View>
      <View style={s.metrics}>
        <Metric icon="users" title="Fornecedores" count={p.supplierCount} action={p.onOpenSuppliers}/>
        <Metric icon="box" title="Produtos" count={p.productCount} action={p.onOpenProducts}/>
      </View>
      <Text style={s.section}>Inteligência de compras</Text>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Tabelas de preços" activeOpacity={0.8} style={s.catalog} onPress={p.onOpenPriceTables}>
        <View style={s.catalogIcon}><Feather name="bar-chart-2" size={23} color="#245B43"/></View><View style={{flex:1,gap:4}}><Text style={s.cardTitle}>Tabelas de preços</Text><Text style={s.small}>Importe listas e compare valores.</Text></View><Feather name="chevron-right" size={21} color="#64766A"/>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" style={s.catalog} onPress={p.onOpenHistory}><View style={s.catalogIcon}><Feather name="clipboard" size={23} color="#245B43"/></View><View style={{flex:1,gap:4}}><Text style={s.cardTitle}>Histórico de pedidos</Text><Text style={s.small}>Consulte compras e confira entregas.</Text></View><Feather name="chevron-right" size={21} color="#64766A"/></TouchableOpacity>
      {p.onSetup&&<TouchableOpacity style={s.catalog} onPress={p.onSetup}><View style={s.catalogIcon}><Feather name="lock" size={23} color="#245B43"/></View><View style={{flex:1}}><Text style={s.cardTitle}>Ativar dados iniciais</Text><Text style={s.small}>Importe o pacote protegido.</Text></View></TouchableOpacity>}
      <View style={s.offline}><Feather name="shield" size={15} color="#426C51"/><Text style={s.offlineText}>Dados locais · Funcionamento offline</Text></View>
    </ScrollView>
    <View style={s.nav}>
      <Nav icon="home" label="Início" selected action={()=>{}}/>
      <Nav icon="clipboard" label="Pedidos" action={p.onOpenHistory}/>
      <Nav icon="users" label="Fornec." action={p.onOpenSuppliers}/>
      <Nav icon="box" label="Produtos" action={p.onOpenProducts}/>
      <Nav icon="bar-chart-2" label="Preços" action={p.onOpenPriceTables}/>
    </View>
  </View>;
}
function Metric(p:{icon:IconName;title:string;count:number;action:()=>void}) {return <TouchableOpacity style={s.metric} onPress={p.action} accessibilityRole="button" activeOpacity={0.8}><View style={s.metricHead}><View style={s.metricIcon}><Feather name={p.icon} size={19} color="#38634D"/></View><Feather name="arrow-up-right" size={17} color="#829187"/></View><Text style={s.count}>{p.count}</Text><Text style={s.small}>{p.title}</Text></TouchableOpacity>}
function Nav(p:{icon:IconName;label:string;selected?:boolean;action:()=>void}){return <TouchableOpacity style={s.navItem} accessibilityRole="button" accessibilityState={{selected:!!p.selected}} onPress={p.action}><View style={[s.navIcon,p.selected&&s.navActive]}><Feather name={p.icon} size={21} color={p.selected?"#245B43":"#758178"}/></View><Text style={[s.navLabel,p.selected&&s.navLabelActive]}>{p.label}</Text></TouchableOpacity>}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#F5F7F4"},content:{paddingHorizontal:22,paddingTop:15,paddingBottom:18,gap:16},top:{flexDirection:"row",alignItems:"center",gap:11},mark:{height:47,width:47,borderRadius:15,backgroundColor:"#183A2D",alignItems:"center",justifyContent:"center"},markText:{fontSize:25,color:"#F4E5C9",fontWeight:"800",fontFamily:"serif",lineHeight:29},flag:{flexDirection:"row",height:3,width:21,borderRadius:2,overflow:"hidden"},flagPart:{flex:1},brand:{fontSize:21,fontWeight:"900",letterSpacing:3,color:"#183A2D"},brandSub:{fontSize:9,fontWeight:"700",letterSpacing:1.2,color:"#728075"},date:{flexDirection:"row",alignItems:"center",gap:5},dateText:{fontSize:11,color:"#68766D",fontWeight:"600"},intro:{gap:6,marginTop:5},kicker:{fontSize:10,letterSpacing:1.8,fontWeight:"800",color:"#527360"},title:{fontSize:34,lineHeight:39,letterSpacing:-1.5,fontWeight:"800",color:"#183A2D"},subtitle:{fontSize:14,lineHeight:21,color:"#66746B"},hero:{borderRadius:25,backgroundColor:"#183A2D",padding:21,gap:8,elevation:4,shadowColor:"#183A2D",shadowOpacity:0.15,shadowRadius:10},heroTop:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:4},heroIcon:{width:46,height:46,borderRadius:14,backgroundColor:"#2B4D3D",alignItems:"center",justifyContent:"center"},heroTag:{fontSize:9,letterSpacing:1.4,fontWeight:"700",color:"#E3CFAC"},heroTitle:{fontSize:26,fontWeight:"800",color:"#FFF",letterSpacing:-0.7},heroDescription:{fontSize:13,color:"#C5D3C7",lineHeight:19},heroBottom:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginTop:7},heroAction:{fontSize:14,fontWeight:"700",color:"#F1D9A7"},arrow:{width:38,height:38,borderRadius:19,backgroundColor:"#EAD9B7",alignItems:"center",justifyContent:"center"},sectionRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},section:{fontSize:17,fontWeight:"800",letterSpacing:-0.35,color:"#223C30"},small:{fontSize:12,color:"#64746A",lineHeight:17},metrics:{flexDirection:"row",gap:12},metric:{flex:1,minHeight:112,padding:15,borderRadius:20,backgroundColor:"#FFF",borderWidth:1,borderColor:"#E2E9E2",gap:5},metricHead:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},metricIcon:{width:34,height:34,borderRadius:11,backgroundColor:"#EAF2E9",alignItems:"center",justifyContent:"center"},count:{fontSize:29,letterSpacing:-1,fontWeight:"800",color:"#203B2D",fontVariant:["tabular-nums"]},catalog:{flexDirection:"row",alignItems:"center",gap:12,borderRadius:20,backgroundColor:"#FFF",borderWidth:1,borderColor:"#E2E9E2",padding:15},catalogIcon:{width:46,height:46,borderRadius:15,backgroundColor:"#EAF2E9",alignItems:"center",justifyContent:"center"},cardTitle:{fontSize:15,fontWeight:"800",color:"#243B30"},offline:{flexDirection:"row",gap:7,alignItems:"center",justifyContent:"center"},offlineText:{fontSize:11,color:"#68766D"},nav:{flexDirection:"row",backgroundColor:"#FFF",borderTopWidth:1,borderColor:"#E0E7DF",paddingVertical:9,paddingHorizontal:10},navItem:{flex:1,alignItems:"center",gap:4},navIcon:{width:44,height:30,borderRadius:12,alignItems:"center",justifyContent:"center"},navActive:{backgroundColor:"#E6F0E6"},navLabel:{fontSize:10,color:"#657469",fontWeight:"600"},navLabelActive:{color:"#245B43",fontWeight:"800"}
});
