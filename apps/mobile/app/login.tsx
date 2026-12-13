import { useState } from "react";
import { useAppTheme } from "../lib/theme";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Link, router } from "expo-router";
import { api, saveToken } from "../lib/api";

export default function LoginScreen() {
 const { isDark } = useAppTheme();
 const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [busy,setBusy]=useState(false); const [error,setError]=useState(""); const [showPassword,setShowPassword]=useState(false);
 async function submit(){
  if(!email.trim()||!password){setError("Enter your email and password to continue.");return;}
  setBusy(true); setError("");
  try { const data=await api<{token:string}>("/api/auth/login",{method:"POST",body:JSON.stringify({email:email.trim().toLowerCase(),password})},false); await saveToken(data.token); router.replace("/profile"); }
  catch(e){setError(e instanceof Error?e.message:"Unable to sign in");} finally{setBusy(false);}
 }
 return <ScrollView style={[s.page,isDark&&s.pageDark]} contentContainerStyle={s.outer} keyboardShouldPersistTaps="handled"><View style={s.card}>
  <View style={s.visual}><Text style={s.visualEyebrow}>GOOD TO HAVE YOU BACK</Text><Text style={s.visualTitle}>Your style.{ "\n" }Your fit.</Text><Text style={s.visualCopy}>Pick up right where you left off.</Text><View style={s.sticker}><Text style={s.stickerText}>FIT CHECK ✓</Text></View></View>
  <View style={s.form}><Text style={s.brand}>SIZESYNC / MEMBER LOGIN</Text><Text style={s.title}>Welcome back</Text><Text style={s.sub}>Sign in to access your fit profile, saved pieces and orders.</Text>
   <Text style={s.label}>EMAIL ADDRESS</Text><TextInput style={s.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" placeholderTextColor="#A19EAD"/>
   <Text style={s.label}>PASSWORD</Text><View style={s.passwordRow}><TextInput style={s.passwordInput} value={password} onChangeText={setPassword} secureTextEntry={!showPassword} placeholder="Enter your password" placeholderTextColor="#A19EAD"/><TouchableOpacity onPress={()=>setShowPassword(v=>!v)}><Text style={s.show}>{showPassword?"HIDE":"SHOW"}</Text></TouchableOpacity></View>
   {!!error&&<Text style={s.error}>{error}</Text>}
   <TouchableOpacity style={s.button} onPress={submit} disabled={busy}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.buttonText}>SIGN IN  ↗</Text>}</TouchableOpacity>
   <Text style={s.foot}>New around here? <Link href="/register" asChild><Text style={s.link}>Create your account</Text></Link></Text>
   <Link href="/" asChild><Text style={s.back}>← Back to shopping</Text></Link>
  </View></View></ScrollView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#FFFFFF"},pageDark:{backgroundColor:"#111018"},outer:{padding:22,paddingVertical:45,alignItems:"center",justifyContent:"center",minHeight:650},
 card:{width:"100%",maxWidth:980,backgroundColor:"#FFFFFF",borderRadius:25,overflow:"hidden",borderWidth:1,borderColor:"#EEEAF8",shadowColor:"#292344",shadowOpacity:.08,shadowRadius:24,elevation:4},
 visual:{backgroundColor:"#7766E8",padding:32,minHeight:210,justifyContent:"center",position:"relative",overflow:"hidden"},
 visualEyebrow:{fontSize:9,letterSpacing:2,fontWeight:"900",color:"#E5E0FF"},visualTitle:{fontSize:42,lineHeight:43,fontWeight:"900",letterSpacing:-2,color:"#FFFFFF",marginTop:12},visualCopy:{fontSize:13,color:"#EAE7FF",marginTop:9},sticker:{position:"absolute",right:24,bottom:25,backgroundColor:"#B7F34A",padding:12,borderRadius:18,transform:[{rotate:"7deg"}]},stickerText:{fontSize:9,fontWeight:"900",letterSpacing:1,color:"#17151F"},
 form:{padding:28},brand:{fontSize:9,fontWeight:"900",letterSpacing:2,color:"#7665E8"},title:{fontSize:31,fontWeight:"900",letterSpacing:-1,color:"#191724",marginTop:12},sub:{fontSize:13,lineHeight:20,color:"#777386",marginTop:7,marginBottom:18},
 label:{fontSize:9,fontWeight:"900",letterSpacing:1.2,color:"#514D63",marginTop:16,marginBottom:8},input:{backgroundColor:"#F8F7FC",borderRadius:12,padding:15,fontSize:14,color:"#191724",borderWidth:1,borderColor:"#E9E6F2"},passwordRow:{backgroundColor:"#F8F7FC",borderRadius:12,borderWidth:1,borderColor:"#E9E6F2",flexDirection:"row",alignItems:"center",paddingRight:14},passwordInput:{flex:1,padding:15,fontSize:14,color:"#191724"},show:{fontSize:9,fontWeight:"900",color:"#7665E8",letterSpacing:1},
 button:{backgroundColor:"#191724",borderRadius:13,padding:17,alignItems:"center",marginTop:24},buttonText:{color:"#B7F34A",fontWeight:"900",letterSpacing:1,fontSize:11},error:{color:"#B33D4B",marginTop:12,fontSize:12},foot:{textAlign:"center",color:"#777386",marginTop:25,fontSize:12},link:{color:"#6554D6",fontWeight:"900"},back:{color:"#777386",marginTop:22,textAlign:"center",fontSize:11,fontWeight:"700"}
});