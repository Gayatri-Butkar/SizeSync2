import { useEffect, useState } from "react";
import { useAppTheme } from "../lib/theme";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Link, router } from "expo-router";
import { api } from "../lib/api";
type Saved={id:string;product:{id:string;name:string;price:number;category:string;brand:{name:string}}};
export default function WishlistScreen(){
 const { isDark } = useAppTheme();
 const [items,setItems]=useState<Saved[]>([]);const [error,setError]=useState("");
 async function load(){try{const d=await api<{items:Saved[]}>("/api/wishlist");setItems(d.items);}catch(e){setError(e instanceof Error?e.message:"Sign in to view wishlist");}}
 useEffect(()=>{void load();},[]);
 async function remove(id:string){try{await api("/api/wishlist/"+id,{method:"DELETE"});await load();}catch(e){setError(e instanceof Error?e.message:"Could not remove item");}}
 return <ScrollView style={[s.page,isDark&&s.pageDark]} contentContainerStyle={s.content}><Text style={s.brand}>SIZESYNC / SAVED</Text><Text style={s.title}>Your wishlist</Text>{!!error&&<Text style={s.error}>{error}</Text>}{!items.length&&!error&&<Text style={s.empty}>No saved pieces yet.</Text>}{items.map(x=><View key={x.id} style={s.card}><TouchableOpacity style={{flex:1}} onPress={()=>router.push({pathname:"/product/[id]",params:{id:x.product.id}})}><Text style={s.brandName}>{x.product.brand?.name}</Text><Text style={s.name}>{x.product.name}</Text><Text style={s.price}>₹{x.product.price.toLocaleString("en-IN")}</Text></TouchableOpacity><TouchableOpacity onPress={()=>remove(x.product.id)}><Text style={s.remove}>Remove</Text></TouchableOpacity></View>)}<Link href="/shop" asChild><Text style={s.link}>← Continue shopping</Text></Link></ScrollView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#FFFFFF"},pageDark:{backgroundColor:"#111018"},content:{padding:22,paddingTop:58,paddingBottom:60},brand:{fontSize:11,fontWeight:"900",letterSpacing:2,color:"#68785F"},title:{fontSize:32,fontWeight:"800",color:"#20251F",marginTop:12,marginBottom:20},card:{backgroundColor:"#fff",padding:16,borderRadius:4,marginBottom:10,flexDirection:"row",alignItems:"center"},brandName:{fontSize:9,color:"#87917F",fontWeight:"800"},name:{fontSize:14,color:"#20251F",fontWeight:"800",marginTop:4},price:{fontWeight:"800",marginTop:5,color:"#30372E"},remove:{fontSize:11,color:"#9A5148",fontWeight:"800"},empty:{color:"#73796F"},link:{color:"#40543A",fontWeight:"800",marginTop:18},error:{color:"#A33C32"}});
