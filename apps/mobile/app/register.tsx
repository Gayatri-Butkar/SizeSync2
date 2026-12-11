import { useState } from "react";
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Link, router } from "expo-router";
import { api, saveToken } from "../lib/api";

export default function RegisterScreen() {
 const [name,setName]=useState(""); const [email,setEmail]=useState(""); const [phone,setPhone]=useState(""); const [password,setPassword]=useState(""); const [busy,setBusy]=useState(false); const [error,setError]=useState("");
 async function submit(){
  setBusy(true);setError("");
  try {const data=await api<{token:string}>("/api/auth/register",{method:"POST",body:JSON.stringify({name,email,phone:phone||undefined,password})},false);await saveToken(data.token);router.replace("/profile");}
  catch(e){setError(e instanceof Error?e.message:"Unable to create account");}finally{setBusy(false);}
 }
 return <View style={s.page}><Text style={s.brand}>SIZESYNC</Text><Text style={s.title}>Create account.</Text><Text style={s.sub}>A better fit starts with knowing you.</Text>
  <Text style={s.label}>FULL NAME</Text><TextInput style={s.input} value={name} onChangeText={setName} placeholder="Your name"/>
  <Text style={s.label}>EMAIL</Text><TextInput style={s.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com"/>
  <Text style={s.label}>PHONE (OPTIONAL)</Text><TextInput style={s.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="Phone number"/>
  <Text style={s.label}>PASSWORD (MINIMUM 8 CHARACTERS)</Text><TextInput style={s.input} value={password} onChangeText={setPassword} secureTextEntry placeholder="Create a password"/>
  {!!error&&<Text style={s.error}>{error}</Text>}
  <TouchableOpacity style={s.button} onPress={submit} disabled={busy}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.buttonText}>Create account</Text>}</TouchableOpacity>
  <Text style={s.foot}>Already registered? <Link href="/login" asChild><Text style={s.link}>Sign in</Text></Link></Text><Link href="/" asChild><Text style={s.back}>← Back to home</Text></Link>
 </View>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:"#F5F3ED",padding:26,paddingTop:55,maxWidth:560,width:"100%",alignSelf:"center"},brand:{fontSize:13,fontWeight:"900",letterSpacing:3,color:"#68785F"},title:{fontSize:32,fontWeight:"800",color:"#20251F",marginTop:23},sub:{fontSize:14,color:"#73796F",marginTop:7,marginBottom:15},label:{fontSize:10,fontWeight:"800",letterSpacing:1.4,color:"#66705F",marginBottom:7,marginTop:12},input:{backgroundColor:"#fff",borderRadius:4,padding:14,fontSize:14,color:"#20251F",borderWidth:1,borderColor:"#E8E8E0"},button:{backgroundColor:"#263326",borderRadius:4,padding:16,alignItems:"center",marginTop:23},buttonText:{color:"#fff",fontWeight:"800"},error:{color:"#A33C32",marginTop:12},foot:{textAlign:"center",color:"#73796F",marginTop:20},link:{color:"#40543A",fontWeight:"800"},back:{color:"#596B53",marginTop:23}});
