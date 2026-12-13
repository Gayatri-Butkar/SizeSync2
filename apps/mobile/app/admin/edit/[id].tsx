import { useEffect, useState } from "react";
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { Link, router, useLocalSearchParams } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { api } from "../../../lib/api";

type Product = { id:string; name:string; description:string; pricePaise:number; imageUrl?:string|null; isActive:boolean };

export default function EditProductScreen(){
 const {id}=useLocalSearchParams<{id:string}>();
 const [product,setProduct]=useState<Product|null>(null);
 const [name,setName]=useState("");
 const [description,setDescription]=useState("");
 const [price,setPrice]=useState("");
 const [imageUrl,setImageUrl]=useState("");
 const [loading,setLoading]=useState(true);
 const [uploading,setUploading]=useState(false);
 const [saving,setSaving]=useState(false);
 const [message,setMessage]=useState("");

 useEffect(()=>{void loadProduct();},[id]);
 async function loadProduct(){
  setLoading(true);
  try{
   const data=await api<{items:Product[]}>("/api/admin/products");
   const found=data.items.find(item=>item.id===id);
   if(!found)throw new Error("Product not found in your admin catalogue.");
   setProduct(found);setName(found.name);setDescription(found.description??"");setPrice(String((found.pricePaise??0)/100));setImageUrl(found.imageUrl??"");
  }catch(e){setMessage(e instanceof Error?e.message:"Could not load product.");}
  finally{setLoading(false);}
 }
 async function uriToBase64(uri:string){
  const response=await fetch(uri);if(!response.ok)throw new Error("Could not read the selected image.");
  const blob=await response.blob();
  return await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>{const value=String(reader.result??"");const comma=value.indexOf(",");if(comma<0)reject(new Error("Could not prepare image."));else resolve(value.slice(comma+1));};reader.onerror=()=>reject(new Error("Could not read image."));reader.readAsDataURL(blob);});
 }
 async function chooseImage(){
  try{
   setUploading(true);setMessage("Choose a product photo…");
   const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:["images"],allowsEditing:false,quality:0.8,base64:true});
   if(result.canceled){setMessage("Image selection cancelled.");return;}
   const asset=result.assets?.[0];if(!asset)throw new Error("No image selected.");
   const mimeType=asset.mimeType??"image/jpeg";
   if(!["image/jpeg","image/png","image/webp"].includes(mimeType))throw new Error("Choose a JPG, PNG or WebP image.");
   const base64=asset.base64||await uriToBase64(asset.uri);
   if(base64.length>7_000_000)throw new Error("Image is too large. Choose an image under 5 MB.");
   const uploaded=await api<{imageUrl:string}>("/api/admin/uploads",{method:"POST",body:JSON.stringify({base64,mimeType,fileName:asset.fileName??"product-image"})});
   if(!uploaded.imageUrl)throw new Error("The server did not return an image URL.");
   setImageUrl(uploaded.imageUrl);setMessage("New image uploaded. Click Save changes to update the product.");
  }catch(e){setMessage(e instanceof Error?e.message:"Could not upload image.");}
  finally{setUploading(false);}
 }
 async function save(){
  if(!product||saving)return;
  const amount=Number(price);
  if(!name.trim()||!Number.isFinite(amount)||amount<=0){setMessage("Enter a product name and a valid price.");return;}
  setSaving(true);setMessage("");
  try{
   await api("/api/admin/products/"+product.id,{method:"PATCH",body:JSON.stringify({name:name.trim(),description,price:amount,imageUrl:imageUrl.trim()||null})});
   setMessage("Product updated successfully.");
   router.replace("/admin");
  }catch(e){setMessage(e instanceof Error?e.message:"Could not save product changes.");}
  finally{setSaving(false);}
 }
 if(loading)return <View style={s.center}><ActivityIndicator size="large"/><Text style={s.note}>Loading product…</Text></View>;
 return <ScrollView style={s.page} contentContainerStyle={s.content}>
  <Link href="/admin" asChild><Text style={s.back}>← Back to Admin Studio</Text></Link>
  <Text style={s.eyebrow}>SIZESYNC / CATALOGUE</Text>
  <Text style={s.title}>Edit product</Text>
  <Text style={s.note}>Update the product details and image here. Your size chart and inventory remain unchanged.</Text>
  {product&&<View style={s.card}>
   <Text style={s.label}>Product image</Text>
   <View style={s.imageFrame}>{imageUrl?<Image key={imageUrl} source={{uri:imageUrl}} style={s.image} resizeMode="contain"/>:<Text style={s.note}>No product image selected</Text>}</View>
   <TouchableOpacity style={s.secondary} onPress={()=>void chooseImage()} disabled={uploading}><Text style={s.secondaryText}>{uploading?"Uploading image…":"Choose image from computer / device"}</Text></TouchableOpacity>
   <Text style={s.note}>The full image is shown without cropping. Supported formats: JPG, PNG and WebP.</Text>
   <Text style={s.label}>Image URL (optional)</Text>
   <TextInput style={s.input} value={imageUrl} onChangeText={setImageUrl} autoCapitalize="none" placeholder="https://…"/>
   <Text style={s.label}>Product name</Text><TextInput style={s.input} value={name} onChangeText={setName}/>
   <Text style={s.label}>Description</Text><TextInput style={[s.input,s.multiline]} value={description} onChangeText={setDescription} multiline/>
   <Text style={s.label}>Price (₹)</Text><TextInput style={s.input} value={price} onChangeText={setPrice} keyboardType="decimal-pad"/>
   <TouchableOpacity style={s.save} onPress={()=>void save()} disabled={saving}><Text style={s.saveText}>{saving?"Saving…":"Save changes"}</Text></TouchableOpacity>
   <TouchableOpacity style={s.cancel} onPress={()=>router.back()}><Text style={s.cancelText}>Cancel</Text></TouchableOpacity>
  </View>}
  {!!message&&<Text style={s.message}>{message}</Text>}
 </ScrollView>;
}
const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#FFFFFF"},content:{padding:20,paddingTop:35,paddingBottom:60,maxWidth:760,width:"100%",alignSelf:"center"},
 center:{flex:1,justifyContent:"center",alignItems:"center",gap:12,backgroundColor:"#FFFFFF"},
 back:{color:"#52634B",fontWeight:"900",fontSize:11,marginBottom:24},eyebrow:{fontSize:10,fontWeight:"900",letterSpacing:2,color:"#68785F"},
 title:{fontSize:30,fontWeight:"900",color:"#20251F",marginTop:8},note:{fontSize:12,color:"#73796F",lineHeight:19,marginTop:8},
 card:{backgroundColor:"#FFFFFF",borderWidth:1,borderColor:"#E8EAE3",borderRadius:14,padding:16,marginTop:22},
 label:{fontSize:11,fontWeight:"800",letterSpacing:.5,color:"#596057",marginTop:16,marginBottom:7},
 imageFrame:{height:300,backgroundColor:"#F5F5F5",borderRadius:10,alignItems:"center",justifyContent:"center",overflow:"hidden"},
 image:{width:"100%",height:"100%"},secondary:{padding:14,backgroundColor:"#F0EDFF",borderRadius:9,alignItems:"center",marginTop:12},
 secondaryText:{color:"#563B88",fontWeight:"800",fontSize:12},input:{backgroundColor:"#F8F7FC",borderRadius:9,padding:13,color:"#20251F",fontSize:14,minHeight:46},
 multiline:{minHeight:100,textAlignVertical:"top"},save:{backgroundColor:"#263326",padding:16,borderRadius:10,alignItems:"center",marginTop:22},
 saveText:{color:"#FFFFFF",fontWeight:"900"},cancel:{padding:14,alignItems:"center",marginTop:5},cancelText:{color:"#52634B",fontWeight:"800"},
 message:{color:"#40543A",marginTop:14,lineHeight:19}
});
