import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Link, router } from "expo-router";
import { api, clearToken } from "../lib/api";
type User={id:string;name:string;email:string;phone?:string|null;role:string};
export default function ProfileScreen(){
 const [user,setUser]=useState<User|null>(null);const [name,setName]=useState("");const [phone,setPhone]=useState("");const [error,setError]=useState("");const [busy,setBusy]=useState(true);
 async function load(){try{const d=await api<{user:User}>("/api/auth/me");setUser(d.user);setName(d.user.name);setPhone(d.user.phone??"");}catch(e){setError(e instanceof Error?e.message:"Sign in required");}finally{setBusy(false);}}
 useEffect(()=>{void load();},[]);
 async function save(){setError("");try{const d=await api<{user:User}>("/api/profile",{method:"PATCH",body:JSON.stringify({name,phone:phone||null})});setUser(d.user);}catch(e){setError(e instanceof Error?e.message:"Could not save");}}
 async function logout(){try{await api("/api/auth/logout",{method:"POST"});}catch{}await clearToken();router.replace("/");}
 if(busy)return <View style={s.center}><ActivityIndicator size="large" color="#263326"/></View>;
 if(!user)return <View style={s.page}><Text style={s.title}>Your account</Text><Text style={s.sub}>{error||"Please sign in to view your profile."}</Text><Link href="/login" asChild><Text style={s.link}>Sign in</Text></Link></View>;
 return <ScrollView style={s.page} contentContainerStyle={s.content}><Text style={s.brand}>SIZESYNC / ACCOUNT</Text><Text style={s.title}>Your profile</Text><Text style={s.sub}>Manage your details and fit preferences.</Text>
 <View style={s.card}><Text style={s.label}>NAME</Text><TextInput style={s.input} value={name} onChangeText={setName}/><Text style={s.label}>EMAIL</Text><Text style={s.readonly}>{user.email}</Text><Text style={s.label}>PHONE</Text><TextInput style={s.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="Add phone number"/><TouchableOpacity style={s.button} onPress={save}><Text style={s.buttonText}>Save changes</Text></TouchableOpacity></View>
 {!!error&&<Text style={s.error}>{error}</Text>}
 <View style={s.links}><Link href="/measurements" asChild><Text style={s.link}>My measurements  →</Text></Link><Link href="/orders" asChild><Text style={s.link}>My orders  →</Text></Link><Link href="/cart" asChild><Text style={s.link}>Shopping bag  →</Text></Link>{user.role==="ADMIN"&&<Link href="/admin" asChild><Text style={s.link}>Admin studio  →</Text></Link>}</View>
 <TouchableOpacity onPress={logout} style={s.logout}><Text style={s.logoutText}>Sign out</Text></TouchableOpacity><Link href="/" asChild><Text style={s.back}>← Home</Text></Link></ScrollView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#F5F3ED"},content:{padding:22,paddingTop:58,paddingBottom:60},center:{flex:1,alignItems:"center",justifyContent:"center",backgroundColor:"#F5F3ED"},brand:{color:"#68785F",fontWeight:"900",letterSpacing:2,fontSize:11},title:{color:"#20251F",fontSize:32,fontWeight:"800",marginTop:12},sub:{color:"#73796F",fontSize:14,marginTop:6,marginBottom:22},card:{backgroundColor:"#fff",padding:18,borderRadius:4},label:{fontSize:10,color:"#66705F",fontWeight:"800",letterSpacing:1.3,marginTop:12,marginBottom:7},input:{backgroundColor:"#F1F1EA",borderRadius:10,padding:13,color:"#20251F"},readonly:{padding:13,color:"#777",backgroundColor:"#F1F1EA",borderRadius:10},button:{backgroundColor:"#263326",padding:15,borderRadius:11,alignItems:"center",marginTop:20},buttonText:{color:"#fff",fontWeight:"800"},links:{gap:18,paddingVertical:25},link:{color:"#40543A",fontWeight:"800",fontSize:15},logout:{borderWidth:1,borderColor:"#B9BEB4",padding:14,borderRadius:11,alignItems:"center"},logoutText:{color:"#8D4038",fontWeight:"800"},back:{color:"#68785F",marginTop:22},error:{color:"#A33C32"}});
