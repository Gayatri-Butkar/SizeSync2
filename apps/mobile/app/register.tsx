import { useState } from "react";
import { useAppTheme } from "../lib/theme";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Link, router } from "expo-router";
import { api, saveToken } from "../lib/api";

export default function RegisterScreen() {
 const { isDark } = useAppTheme();
 const [name,setName]=useState(""); const [email,setEmail]=useState(""); const [phone,setPhone]=useState(""); const [password,setPassword]=useState(""); const [busy,setBusy]=useState(false); const [error,setError]=useState(""); const [showPassword,setShowPassword]=useState(false);
 async function submit(){
  if(!name.trim()||!email.trim()||password.length<8){setError("Add your name, email and a password with at least 8 characters.");return;}
  setBusy(true);setError("");
  try {const data=await api<{token:string}>("/api/auth/register",{method:"POST",body:JSON.stringify({name:name.trim(),email:email.trim().toLowerCase(),phone:phone||undefined,password})},false);await saveToken(data.token);router.replace("/profile");}
  catch(e){setError(e instanceof Error?e.message:"Unable to create account");}finally{setBusy(false);}
 }
 return <ScrollView style={[s.page,isDark&&s.pageDark]} contentContainerStyle={s.outer} keyboardShouldPersistTaps="handled"><View style={s.card}>
  <View style={s.visual}><Text style={s.visualEyebrow}>WELCOME TO YOUR NEW FIT ERA</Text><Text style={s.visualTitle}>Find your fit.{ "\n" }Own your style.</Text><Text style={s.visualCopy}>A little less guessing. A lot more you.</Text><View style={s.bubble}><Text style={s.bubbleText}>SIZE IS JUST A DETAIL.</Text></View></View>
  <View style={s.form}><Text style={s.brand}>SIZESYNC / CREATE ACCOUNT</Text><Text style={s.title}>Let's get you in</Text><Text style={s.sub}>Create an account to save your measurements, wishlist and orders.</Text>
   <Text style={s.label}>FULL NAME</Text><TextInput style={s.input} value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor="#A19EAD"/>
   <Text style={s.label}>EMAIL ADDRESS</Text><TextInput style={s.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" placeholderTextColor="#A19EAD"/>
   <Text style={s.label}>PHONE NUMBER <Text style={s.optional}>OPTIONAL</Text></Text><TextInput style={s.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="Add your number" placeholderTextColor="#A19EAD"/>
   <Text style={s.label}>PASSWORD</Text><View style={s.passwordRow}><TextInput style={s.passwordInput} value={password} onChangeText={setPassword} secureTextEntry={!showPassword} placeholder="At least 8 characters" placeholderTextColor="#A19EAD"/><TouchableOpacity onPress={()=>setShowPassword(v=>!v)}><Text style={s.show}>{showPassword?"HIDE":"SHOW"}</Text></TouchableOpacity></View>
   {!!error&&<Text style={s.error}>{error}</Text>}
   <TouchableOpacity style={s.button} onPress={submit} disabled={busy}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.buttonText}>CREATE MY ACCOUNT  ↗</Text>}</TouchableOpacity>
   <Text style={s.foot}>Already a member? <Link href="/login" asChild><Text style={s.link}>Sign in</Text></Link></Text>
   <Link href="/" asChild><Text style={s.back}>← Back to shopping</Text></Link>
  </View></View></ScrollView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#FFFFFF"},pageDark:{backgroundColor:"#111018"},outer:{padding:22,paddingVertical:40,alignItems:"center",justifyContent:"center",minHeight:720},
 card:{width:"100%",maxWidth:980,backgroundColor:"#FFFFFF",borderRadius:25,overflow:"hidden",borderWidth:1,borderColor:"#EEEAF8",shadowColor:"#292344",shadowOpacity:.08,shadowRadius:24,elevation:4},
 visual:{backgroundColor:"#7766E8",padding:30,minHeight:190,justifyContent:"center",position:"relative",overflow:"hidden"},
 visualEyebrow:{fontSize:9,letterSpacing:2,fontWeight:"900",color:"#E5E0FF"},visualTitle:{fontSize:38,lineHeight:40,fontWeight:"900",letterSpacing:-2,color:"#FFFFFF",marginTop:11},visualCopy:{fontSize:13,color:"#EAE7FF",marginTop:8},bubble:{position:"absolute",right:22,bottom:22,backgroundColor:"#B7F34A",padding:11,borderRadius:18,transform:[{rotate:"6deg"}]},bubbleText:{fontSize:8,fontWeight:"900",letterSpacing:.8,color:"#17151F"},
 form:{padding:27},brand:{fontSize:9,fontWeight:"900",letterSpacing:2,color:"#7665E8"},title:{fontSize:29,fontWeight:"900",letterSpacing:-1,color:"#191724",marginTop:10},sub:{fontSize:12,lineHeight:19,color:"#777386",marginTop:6,marginBottom:10},
 label:{fontSize:9,fontWeight:"900",letterSpacing:1.2,color:"#514D63",marginTop:13,marginBottom:7},optional:{color:"#A19EAD",fontWeight:"700"},input:{backgroundColor:"#F8F7FC",borderRadius:11,padding:13,fontSize:13,color:"#191724",borderWidth:1,borderColor:"#E9E6F2"},passwordRow:{backgroundColor:"#F8F7FC",borderRadius:11,borderWidth:1,borderColor:"#E9E6F2",flexDirection:"row",alignItems:"center",paddingRight:13},passwordInput:{flex:1,padding:13,fontSize:13,color:"#191724"},show:{fontSize:9,fontWeight:"900",color:"#7665E8",letterSpacing:1},
 button:{backgroundColor:"#191724",borderRadius:12,padding:16,alignItems:"center",marginTop:21},buttonText:{color:"#B7F34A",fontWeight:"900",letterSpacing:.8,fontSize:10},error:{color:"#B33D4B",marginTop:11,fontSize:11},foot:{textAlign:"center",color:"#777386",marginTop:20,fontSize:12},link:{color:"#6554D6",fontWeight:"900"},back:{color:"#777386",marginTop:18,textAlign:"center",fontSize:11,fontWeight:"700"}
});