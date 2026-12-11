import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from "react-native";
type Product = { id:string; name:string; category:string; price:number; description:string };
const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000";
export default function ShopScreen() {
 const [items,setItems] = useState<Product[]>([]);
 const [loading,setLoading] = useState(true);
 const [error,setError] = useState("");
 useEffect(() => {
  fetch(API_URL + "/api/products").then(r => { if(!r.ok) throw new Error(); return r.json(); })
   .then(data => setItems(data.items ?? [])).catch(() => setError("Can't reach the API. Start the API server and try again.")).finally(() => setLoading(false));
 }, []);
 return <View style={s.page}><Text style={s.brand}>SIZESYNC</Text><Text style={s.title}>The collection</Text><Text style={s.subtitle}>Everyday pieces, a more confident fit.</Text>
  {loading ? <ActivityIndicator size="large" color="#263326"/> : error ? <Text style={s.error}>{error}</Text> :
   <FlatList data={items} keyExtractor={x=>x.id} contentContainerStyle={{gap:12,paddingTop:22}} renderItem={({item})=>
    <View style={s.card}><View style={s.image}><Text style={s.placeholder}>SIZESYNC</Text></View><View style={s.details}><Text style={s.category}>{item.category}</Text><Text style={s.name}>{item.name}</Text><Text style={s.price}>₹{item.price.toLocaleString("en-IN")}</Text><Text style={s.note}>Size guidance pending verified chart.</Text></View></View>
   }/>}
 </View>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#F7F5F0",padding:22,paddingTop:58},brand:{color:"#596B53",fontWeight:"800",fontSize:13,letterSpacing:2},
 title:{color:"#20251F",fontSize:32,fontWeight:"800",marginTop:12},subtitle:{color:"#73796F",fontSize:14,marginTop:6},
 card:{flexDirection:"row",backgroundColor:"#FFFFFF",borderRadius:18,overflow:"hidden",minHeight:150},
 image:{width:118,backgroundColor:"#E5E9E0",alignItems:"center",justifyContent:"center"},placeholder:{color:"#87917F",fontWeight:"800",letterSpacing:2,fontSize:11},
 details:{flex:1,padding:14,justifyContent:"center"},category:{color:"#87917F",fontSize:11,fontWeight:"700",textTransform:"uppercase"},
 name:{color:"#20251F",fontSize:15,fontWeight:"800",marginTop:5},price:{color:"#30372E",fontSize:14,fontWeight:"700",marginTop:7},
 note:{color:"#888E85",fontSize:10,lineHeight:15,marginTop:6},error:{color:"#A33C32",marginTop:24,lineHeight:21}
});
