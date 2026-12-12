import { ScrollView, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";

const categories = [
  { name: "T-shirts", tag: "YOUR EVERYDAY MAIN CHARACTER", number: "01", tone: "#D9FF52", sticker: "EASY DOES IT" },
  { name: "Jeans", tag: "DENIM THAT GETS YOU", number: "02", tone: "#B9B2FF", sticker: "GOOD FIT ONLY" },
];

export default function HomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const wide = width >= 760;
  return (
    <ScrollView style={s.page} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      <View style={s.topbar}>
        <TouchableOpacity onPress={() => router.push("/")}><Text style={s.logo}>size<span>sync</span>.</Text><Text style={s.tagline}>YOUR FIT. YOUR RULES.</Text></TouchableOpacity>
        <View style={s.topActions}>
          <TouchableOpacity onPress={() => router.push("/shop")}><Text style={s.nav}>SHOP</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/measurements")}><Text style={s.nav}>FIT PROFILE</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => router.push("/wishlist")}><Text style={s.nav}>♡ SAVED</Text></TouchableOpacity>
          <TouchableOpacity style={s.bag} onPress={() => router.push("/cart")}><Text style={s.bagText}>BAG ↗</Text></TouchableOpacity>
        </View>
      </View>

      <View style={[s.hero, wide && s.heroWide]}>
        <View style={s.heroMain}>
          <View style={s.pill}><View style={s.dot}/><Text style={s.kicker}>THE FIT CHECK IS IN</Text></View>
          <Text style={[s.heroTitle, wide && s.heroTitleWide]}>Wear what{"\n"}<Text style={s.heroItalic}>hits.</Text> Not what{"\n"}almost fits.</Text>
          <Text style={s.heroCopy}>Your style is personal. Your size should be too. Shop the pieces you love, with fit guidance that actually makes sense.</Text>
          <TouchableOpacity style={s.cta} onPress={() => router.push("/shop")}><Text style={s.ctaText}>FIND YOUR NEXT FIT</Text><Text style={s.ctaArrow}>↗</Text></TouchableOpacity>
          <Text style={s.heroNote}>NO SIZE GUESSING. JUST GOOD OUTFITS.</Text>
        </View>
        <View style={[s.heroArt, !wide && s.heroArtMobile]}>
          <View style={s.artCircle}><Text style={s.artCircleText}>SIZE{"\n"}IS A{"\n"}DETAIL.</Text></View>
          <View style={s.artSticker}><Text style={s.artStickerText}>FIT CHECK ✓</Text></View>
          <Text style={s.artBig}>OWN{"\n"}YOUR{"\n"}FIT.</Text>
          <Text style={s.artSmall}>A LITTLE LESS GUESSWORK.{"\n"}A LOT MORE YOU.</Text>
        </View>
      </View>

      <View style={s.ticker}><Text style={s.tickerText}>GOOD FIT ENERGY  ✳  GOOD FIT ENERGY  ✳  GOOD FIT ENERGY  ✳</Text></View>

      <View style={s.sectionHead}><View><Text style={s.overline}>THE CURRENT OBSESSION</Text><Text style={s.sectionTitle}>Pick your vibe<Text style={s.logoAccent}>.</Text></Text></View><TouchableOpacity onPress={() => router.push("/shop")}><Text style={s.viewAll}>ALL THE GOOD STUFF ↗</Text></TouchableOpacity></View>
      <View style={[s.categoryList, wide && s.categoryListWide]}>{categories.map(c=><TouchableOpacity key={c.name} style={[s.category,{backgroundColor:c.tone},wide && s.categoryWide]} onPress={() => router.push("/shop")}><View style={s.categoryTop}><Text style={s.categoryNumber}>{c.number} / THE EDIT</Text><Text style={s.sticker}>{c.sticker}</Text></View><Text style={s.categoryName}>{c.name}<Text style={s.categoryArrow}> ↗</Text></Text><Text style={s.categoryTag}>{c.tag}</Text></TouchableOpacity>)}</View>

      <View style={[s.fitCard,wide && s.fitCardWide]}>
        <View style={s.fitLeft}><Text style={s.overlineLight}>THE SIZESYNC DIFFERENCE</Text><Text style={s.fitTitle}>Your body isn't{"\n"}a size chart.</Text></View>
        <View style={s.fitRight}><Text style={s.fitCopy}>Save your measurements and get recommendations when a verified product size chart is available. Real info. Better decisions. Zero random size guesses.</Text><TouchableOpacity style={s.fitButton} onPress={() => router.push("/measurements")}><Text style={s.fitLink}>BUILD YOUR FIT PROFILE ↗</Text></TouchableOpacity></View>
        <Text style={s.fitStamp}>MADE TO{"\n"}FIT YOU</Text>
      </View>

      <View style={s.footer}><View><Text style={s.footerLogo}>size sync.</Text><Text style={s.footerCopy}>Dress like you mean it.</Text></View><View style={s.footerLinks}><TouchableOpacity onPress={() => router.push("/shop")}><Text style={s.footerLink}>Shop</Text></TouchableOpacity><TouchableOpacity onPress={() => router.push("/profile")}><Text style={s.footerLink}>Account</Text></TouchableOpacity><TouchableOpacity onPress={() => router.push("/orders")}><Text style={s.footerLink}>Orders</Text></TouchableOpacity><TouchableOpacity onPress={() => router.push("/camera")}><Text style={s.footerLink}>Fit lab</Text></TouchableOpacity></View><Text style={s.copyright}>© SIZESYNC 2026</Text></View>
    </ScrollView>
  );
}

const s=StyleSheet.create({
 page:{flex:1,backgroundColor:"#F8F7F2"},content:{paddingHorizontal:"5%",paddingTop:22,paddingBottom:50,width:"100%",maxWidth:1500,alignSelf:"center"},
 topbar:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",paddingVertical:12,marginBottom:26,flexWrap:"wrap",gap:18},
 logo:{fontSize:32,fontWeight:"900",letterSpacing:-2,color:"#171717"},tagline:{fontSize:8,letterSpacing:2.2,fontWeight:"900",color:"#77766E",marginTop:1},
 topActions:{flexDirection:"row",alignItems:"center",gap:wideGap},nav:{fontSize:10,letterSpacing:1,fontWeight:"900",color:"#222"},bag:{backgroundColor:"#D9FF52",paddingVertical:12,paddingHorizontal:18,borderRadius:30},bagText:{fontSize:10,letterSpacing:1,fontWeight:"900",color:"#171717"},
 hero:{backgroundColor:"#C1B8FF",minHeight:550,padding:28,justifyContent:"space-between",overflow:"hidden",borderRadius:8},
 heroWide:{flexDirection:"row",alignItems:"stretch",padding:58,minHeight:570},
 heroMain:{flex:1,justifyContent:"center",zIndex:2},pill:{alignSelf:"flex-start",backgroundColor:"#F8F7F2",paddingVertical:9,paddingHorizontal:13,borderRadius:30,flexDirection:"row",alignItems:"center",gap:8},dot:{width:7,height:7,borderRadius:4,backgroundColor:"#7BCB38"},kicker:{fontSize:9,letterSpacing:1.5,fontWeight:"900",color:"#222"},
 heroTitle:{fontSize:53,lineHeight:53,fontWeight:"900",letterSpacing:-3,color:"#171717",marginTop:25},heroTitleWide:{fontSize:76,lineHeight:76},heroItalic:{fontStyle:"italic",color:"#F8F7F2"},
 heroCopy:{fontSize:14,lineHeight:22,color:"#353044",maxWidth:450,marginTop:18},cta:{backgroundColor:"#171717",paddingVertical:17,paddingHorizontal:20,marginTop:25,alignSelf:"flex-start",borderRadius:3,flexDirection:"row",alignItems:"center",gap:30},ctaText:{fontSize:10,letterSpacing:1.2,fontWeight:"900",color:"#fff"},ctaArrow:{fontSize:17,color:"#D9FF52"},heroNote:{fontSize:8,letterSpacing:1.5,fontWeight:"900",color:"#514B6A",marginTop:25},
 heroArt:{flex:0.9,minHeight:300,justifyContent:"center",alignItems:"center",position:"relative"},heroArtMobile:{minHeight:235,marginTop:12},artCircle:{width:190,height:190,borderRadius:100,backgroundColor:"#D9FF52",alignItems:"center",justifyContent:"center",transform:[{rotate:"10deg"}]},artCircleText:{fontSize:24,lineHeight:24,fontWeight:"900",letterSpacing:-1,color:"#171717",textAlign:"center"},artSticker:{position:"absolute",top:18,right:10,backgroundColor:"#F8F7F2",padding:12,borderRadius:30,transform:[{rotate:"8deg"}]},artStickerText:{fontSize:10,fontWeight:"900",letterSpacing:1,color:"#171717"},artBig:{position:"absolute",fontSize:49,lineHeight:44,fontWeight:"900",letterSpacing:-3,color:"#171717",left:0,bottom:6,transform:[{rotate:"-8deg"}]},artSmall:{position:"absolute",right:0,bottom:0,fontSize:8,lineHeight:12,letterSpacing:1,fontWeight:"900",color:"#514B6A",textAlign:"right"},
 ticker:{backgroundColor:"#171717",padding:14,marginTop:18,overflow:"hidden"},tickerText:{color:"#D9FF52",fontSize:10,fontWeight:"900",letterSpacing:2,textAlign:"center"},
 sectionHead:{flexDirection:"row",justifyContent:"space-between",alignItems:"flex-end",marginTop:55,marginBottom:20,flexWrap:"wrap",gap:12},overline:{fontSize:9,letterSpacing:2,fontWeight:"900",color:"#77766E"},sectionTitle:{fontSize:40,fontWeight:"900",letterSpacing:-2,color:"#171717",marginTop:5},viewAll:{fontSize:9,letterSpacing:1,fontWeight:"900",color:"#171717",paddingBottom:7},
 categoryList:{gap:13},categoryListWide:{flexDirection:"row"},category:{minHeight:190,padding:23,justifyContent:"space-between",borderRadius:5,flex:1},categoryWide:{minHeight:245},categoryTop:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},categoryNumber:{fontSize:9,letterSpacing:1.5,fontWeight:"900",color:"#53564A"},sticker:{fontSize:8,letterSpacing:1,fontWeight:"900",color:"#171717",backgroundColor:"#F8F7F2",padding:8,borderRadius:20},categoryName:{fontSize:39,fontWeight:"900",letterSpacing:-2,color:"#171717",marginTop:35},categoryTag:{fontSize:9,letterSpacing:1.4,fontWeight:"900",color:"#53564A",marginTop:3},categoryArrow:{fontSize:25},
 fitCard:{backgroundColor:"#171717",padding:26,marginTop:45,borderRadius:5,overflow:"hidden"},fitCardWide:{flexDirection:"row",alignItems:"center",padding:48,gap:40},fitLeft:{flex:1},fitRight:{flex:1},overlineLight:{fontSize:9,letterSpacing:2,fontWeight:"900",color:"#D9FF52"},fitTitle:{fontSize:39,lineHeight:40,fontWeight:"900",letterSpacing:-2,color:"#F8F7F2",marginTop:12},fitCopy:{fontSize:13,lineHeight:22,color:"#C7C6BE",marginTop:12,maxWidth:480},fitButton:{alignSelf:"flex-start",backgroundColor:"#D9FF52",padding:14,marginTop:20,borderRadius:3},fitLink:{color:"#171717",fontSize:9,letterSpacing:1,fontWeight:"900"},fitStamp:{position:"absolute",right:22,top:16,fontSize:9,lineHeight:11,fontWeight:"900",letterSpacing:1,color:"#57574F"},
 footer:{paddingTop:42,paddingBottom:15,flexDirection:"row",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:20},footerLogo:{fontSize:25,fontWeight:"900",letterSpacing:-1.5,color:"#171717"},footerCopy:{fontSize:11,color:"#77766E",marginTop:4},footerLinks:{flexDirection:"row",gap:22,flexWrap:"wrap"},footerLink:{fontSize:10,fontWeight:"900",color:"#333"},copyright:{fontSize:8,letterSpacing:1.3,color:"#999C91"}
});
