import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Link } from "expo-router";
const categories = ["T-shirts", "Shirts", "Jeans", "Dresses"];
export default function HomeScreen() {
  return <ScrollView style={s.page} contentContainerStyle={s.content}>
    <View style={s.header}><Text style={s.logo}>SizeSync</Text><Text style={s.action}>♡   Bag</Text></View>
    <View style={s.hero}><Text style={s.eyebrow}>STYLE THAT FITS</Text><Text style={s.heroTitle}>Find your fit.{"\n"}Feel confident.</Text><Text style={s.copy}>Discover everyday essentials and shop with size confidence.</Text>
      <Link href="/shop" asChild><TouchableOpacity style={s.button}><Text style={s.buttonText}>Explore collection</Text></TouchableOpacity></Link>
    </View>
    <Text style={s.heading}>Shop by category</Text>
    <View style={s.grid}>{categories.map((name) => <Link key={name} href="/shop" asChild><TouchableOpacity style={s.category}><Text style={s.categoryText}>{name}</Text><Text style={s.arrow}>↗</Text></TouchableOpacity></Link>)}</View>
    <View style={s.promise}><Text style={s.promiseTitle}>Your size, more confidently.</Text><Text style={s.promiseCopy}>Get recommendations only when a product has a suitable verified size chart.</Text></View>
  </ScrollView>;
}
const s = StyleSheet.create({
 page:{flex:1,backgroundColor:"#F7F5F0"},content:{padding:22,paddingTop:58,paddingBottom:50},
 header:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:28},
 logo:{color:"#20251F",fontSize:25,fontWeight:"800",letterSpacing:-1},action:{color:"#454A43",fontSize:14,fontWeight:"600"},
 hero:{backgroundColor:"#DCE5D7",borderRadius:24,padding:25,minHeight:310,justifyContent:"center"},
 eyebrow:{color:"#596B53",fontSize:11,fontWeight:"800",letterSpacing:2,marginBottom:15},
 heroTitle:{color:"#20251F",fontSize:42,lineHeight:47,fontWeight:"800",letterSpacing:-1.8},
 copy:{color:"#596057",fontSize:14,lineHeight:21,marginTop:13,maxWidth:270},
 button:{backgroundColor:"#263326",paddingVertical:14,paddingHorizontal:18,borderRadius:12,alignSelf:"flex-start",marginTop:22},
 buttonText:{color:"#FFFFFF",fontWeight:"700",fontSize:13},heading:{color:"#20251F",fontSize:21,fontWeight:"800",marginTop:30,marginBottom:14},
 grid:{flexDirection:"row",flexWrap:"wrap",gap:10},category:{backgroundColor:"#FFFFFF",borderRadius:14,padding:17,width:"48%",minHeight:76,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
 categoryText:{color:"#30372E",fontWeight:"700",fontSize:14},arrow:{color:"#788472",fontSize:18},
 promise:{backgroundColor:"#263326",padding:21,borderRadius:18,marginTop:26},promiseTitle:{color:"#FFFFFF",fontSize:18,fontWeight:"800"},
 promiseCopy:{color:"#D5DED1",fontSize:13,lineHeight:20,marginTop:8}
});
