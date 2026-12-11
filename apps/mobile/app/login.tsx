import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Link, router } from "expo-router";
import { api, saveToken } from "../lib/api";

export default function LoginScreen() {
 const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [busy,setBusy]=useState(false); const [error,setError]=useState("");
 async function submit(){
  setBusy(true); setError("");
  try { const data=await api<{token:string}>("/api/auth/login",{method:"POST",body:JSON.stringify({email,password})},false); await saveToken(data.token); router.replace("/profile"); }
  catch(e){setError(e instanceof Error?e.message:"Unable to sign in");} finally{setBusy(false);}
 }
 return <View style={s.page}><Text style={s.brand}>SIZESYNC</Text><Text style={s.title}>Welcome back.</Text><Text style={s.sub}>Sign in to continue finding your fit.</Text>
  <Text style={s.label}>EMAIL</Text><TextInput style={s.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com"/>
  <Text style={s.label}>PASSWORD</Text><TextInput style={s.input} value={password} onChangeText={setPassword} secureTextEntry placeholder="Your password"/>
  {!!error&&<Text style={s.error}>{error}</Text>}
  <TouchableOpacity style={s.button} onPress={submit} disabled={busy}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.buttonText}>Sign in</Text>}</TouchableOpacity>
  <Text style={s.foot}>New to SizeSync? <Link href="/register" asChild><Text style={s.link}>Create an account</Text></Link></Text>
  <Link href="/" asChild><Text style={s.back}>← Back to home</Text></Link>
 </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#F5F3ED",padding:26,paddingTop:75,maxWidth:560,width:"100%",alignSelf:"center"},brand:{fontSize:13,fontWeight:"900",letterSpacing:3,color:"#68785F"},title:{fontSize:34,fontWeight:"800",color:"#20251F",marginTop:35},sub:{fontSize:14,color:"#73796F",marginTop:8,marginBottom:34},label:{fontSize:10,fontWeight:"800",letterSpacing:1.5,color:"#66705F",marginBottom:8,marginTop:17},input:{backgroundColor:"#fff",borderRadius:4,padding:15,fontSize:15,color:"#20251F",borderWidth:1,borderColor:"#E8E8E0"},button:{backgroundColor:"#263326",borderRadius:4,padding:16,alignItems:"center",marginTop:26},buttonText:{color:"#fff",fontWeight:"800"},error:{color:"#A33C32",marginTop:14},foot:{textAlign:"center",color:"#73796F",marginTop:26},link:{color:"#40543A",fontWeight:"800"},back:{color:"#596B53",marginTop:30}});
