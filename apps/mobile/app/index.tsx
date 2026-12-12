import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useRouter } from "expo-router";

const categories = [
  { name: "T-shirts", tag: "THE EVERYDAY EDIT", number: "01", tone: "#E7E9DF" },
  { name: "Jeans", tag: "DENIM, REDEFINED", number: "02", tone: "#DDE4E7" },
];

export default function HomeScreen() {
  const router = useRouter();
  return (
    <ScrollView style={s.page} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <View style={s.topbar}>
        <View><Text style={s.logo}>size<Text style={s.logoAccent}>sync</Text>.</Text><Text style={s.tagline}>STYLE, IN YOUR SIZE.</Text></View>
        <View style={s.topActions}><TouchableOpacity style={s.iconLink} onPress={() => router.push("/wishlist")}><Text>♡</Text></TouchableOpacity><TouchableOpacity style={s.bag} onPress={() => router.push("/cart")}><Text style={s.bagText}>BAG ↗</Text></TouchableOpacity></View>
      </View>

      <View style={s.hero}>
        <View style={s.heroTop}><Text style={s.kicker}>THE NEW WAY TO SHOP</Text><Text style={s.edition}>VOL. 01 / 2026</Text></View>
        <Text style={s.heroTitle}>Good style.{ "\n" }Better <Text style={s.italic}>fit.</Text></Text>
        <Text style={s.heroCopy}>Clothes you love, in sizes that make sense. Discover a more personal way to shop.</Text>
        <TouchableOpacity style={s.cta} onPress={() => router.push("/shop")}><Text style={s.ctaText}>SHOP THE COLLECTION</Text><Text style={s.ctaArrow}>↗</Text></TouchableOpacity>
        <View style={s.heroFoot}><Text style={s.heroFootText}>FIND YOUR FIT, NOT JUST A SIZE</Text><Text style={s.heroFootText}>01 — 03</Text></View>
        <View style={s.orbit}><Text style={s.orbitText}>FIT{ "\n" }FIRST</Text></View>
      </View>

      <View style={s.sectionHead}><View><Text style={s.overline}>CURATED FOR YOU</Text><Text style={s.sectionTitle}>The collection</Text></View><TouchableOpacity onPress={() => router.push("/shop")}><Text style={s.viewAll}>VIEW ALL ↗</Text></TouchableOpacity></View>
      <View style={s.categoryList}>{categories.map(c=><TouchableOpacity key={c.name} style={[s.category,{backgroundColor:c.tone}]} onPress={() => router.push("/shop")}><View><Text style={s.categoryNumber}>{c.number} / CATEGORY</Text><Text style={s.categoryName}>{c.name}</Text><Text style={s.categoryTag}>{c.tag}</Text></View><Text style={s.categoryArrow}>↗</Text></TouchableOpacity>)}</View>

      <View style={s.fitCard}>
        <View style={s.fitIcon}><Text style={s.fitIconText}>↗</Text></View>
        <Text style={s.overlineLight}>THE SIZESYNC DIFFERENCE</Text>
        <Text style={s.fitTitle}>Your measurements.{ "\n" }Your perfect fit.</Text>
        <Text style={s.fitCopy}>Save your measurements and get recommendations only when a verified size chart is available. No guesswork.</Text>
        <TouchableOpacity onPress={() => router.push("/measurements")}><Text style={s.fitLink}>BUILD YOUR FIT PROFILE →</Text></TouchableOpacity>
      </View>

      <View style={s.footer}>
        <Text style={s.footerLogo}>size sync.</Text><Text style={s.footerCopy}>A little more confidence in every size.</Text>
        <View style={s.footerLinks}><TouchableOpacity onPress={() => router.push("/shop")}><Text style={s.footerLink}>Shop</Text></TouchableOpacity><TouchableOpacity onPress={() => router.push("/profile")}><Text style={s.footerLink}>Account</Text></TouchableOpacity><TouchableOpacity onPress={() => router.push("/orders")}><Text style={s.footerLink}>Orders</Text></TouchableOpacity><TouchableOpacity onPress={() => router.push("/camera")}><Text style={s.footerLink}>Fit lab</Text></TouchableOpacity></View>
        <Text style={s.copyright}>© SIZESYNC 2026 · MADE TO FIT YOU</Text>
      </View>
    </ScrollView>
  );
}

const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#F5F3ED"},content:{paddingHorizontal:22,paddingTop:26,paddingBottom:34,maxWidth:760,width:"100%",alignSelf:"center"},
 topbar:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingVertical:12,marginBottom:24},
 logo:{fontSize:28,fontWeight:"900",letterSpacing:-1.8,color:"#20251F"},logoAccent:{color:"#74846A"},tagline:{fontSize:8,letterSpacing:2.1,fontWeight:"800",color:"#7B8175",marginTop:1},
 topActions:{flexDirection:"row",alignItems:"center",gap:16},iconLink:{fontSize:25,color:"#283329"},bag:{borderWidth:1,borderColor:"#C8CBBF",paddingVertical:10,paddingHorizontal:13,borderRadius:3},bagText:{fontSize:10,letterSpacing:1.2,fontWeight:"900",color:"#283329"},
 hero:{backgroundColor:"#DDE4D7",minHeight:420,padding:25,justifyContent:"center",overflow:"hidden",position:"relative"},
 heroTop:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},kicker:{fontSize:9,letterSpacing:2,fontWeight:"900",color:"#596A53"},edition:{fontSize:8,letterSpacing:1,color:"#71806A",fontWeight:"800"},
 heroTitle:{fontSize:58,lineHeight:59,fontWeight:"900",letterSpacing:-3.5,color:"#222B22",marginTop:50},italic:{fontStyle:"italic",fontWeight:"500",color:"#66785D"},
 heroCopy:{fontSize:13,lineHeight:21,color:"#566151",maxWidth:280,marginTop:15},
 cta:{backgroundColor:"#263326",paddingVertical:16,paddingHorizontal:17,marginTop:25,alignSelf:"flex-start",flexDirection:"row",alignItems:"center",gap:24},ctaText:{fontSize:9,letterSpacing:1.4,fontWeight:"900",color:"#fff"},ctaArrow:{fontSize:16,color:"#fff"},
 heroFoot:{position:"absolute",bottom:17,left:25,right:25,flexDirection:"row",justifyContent:"space-between"},heroFootText:{fontSize:8,letterSpacing:1.2,fontWeight:"800",color:"#6B7863"},
 orbit:{position:"absolute",right:-23,bottom:75,width:122,height:122,borderRadius:61,borderWidth:1,borderColor:"#AEBBA6",alignItems:"center",justifyContent:"center",transform:[{rotate:"-13deg"}]},orbitText:{textAlign:"center",fontSize:13,fontWeight:"900",letterSpacing:2,color:"#71806A"},
 sectionHead:{flexDirection:"row",justifyContent:"space-between",alignItems:"flex-end",marginTop:38,marginBottom:16},overline:{fontSize:9,letterSpacing:2,fontWeight:"900",color:"#78836F"},sectionTitle:{fontSize:29,fontWeight:"800",letterSpacing:-1.2,color:"#242B23",marginTop:5},viewAll:{fontSize:9,letterSpacing:1,fontWeight:"900",color:"#455540",paddingBottom:5},
 categoryList:{gap:10},category:{minHeight:125,padding:20,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},categoryNumber:{fontSize:8,letterSpacing:1.5,fontWeight:"900",color:"#7B8477"},categoryName:{fontSize:31,fontWeight:"800",letterSpacing:-1.2,color:"#283128",marginTop:8},categoryTag:{fontSize:8,letterSpacing:1.5,fontWeight:"800",color:"#7A8375",marginTop:4},categoryArrow:{fontSize:27,color:"#52634B"},
 fitCard:{backgroundColor:"#263326",padding:24,marginTop:35},fitIcon:{width:35,height:35,borderWidth:1,borderColor:"#778771",borderRadius:18,alignItems:"center",justifyContent:"center",marginBottom:25},fitIconText:{color:"#DDE4D7",fontSize:18},overlineLight:{fontSize:8,letterSpacing:2,fontWeight:"900",color:"#AAB8A2"},fitTitle:{fontSize:31,lineHeight:35,fontWeight:"800",letterSpacing:-1,color:"#F4F3EC",marginTop:10},fitCopy:{fontSize:12,lineHeight:20,color:"#C4CDBE",marginTop:12,maxWidth:330},fitLink:{color:"#F1F0E9",fontSize:9,letterSpacing:1.3,fontWeight:"900",marginTop:22},
 footer:{paddingTop:36,paddingBottom:15},footerLogo:{fontSize:23,fontWeight:"900",letterSpacing:-1.5,color:"#293329"},footerCopy:{fontSize:11,color:"#82877D",marginTop:4},footerLinks:{flexDirection:"row",gap:22,marginTop:20},footerLink:{fontSize:10,fontWeight:"800",color:"#465342"},copyright:{fontSize:8,letterSpacing:1.3,color:"#999C91",marginTop:27}
});
