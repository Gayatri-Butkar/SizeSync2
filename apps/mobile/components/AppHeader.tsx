import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { router, usePathname } from "expo-router";
import { api, clearToken, getToken } from "../lib/api";\nimport { useAppTheme } from "../lib/theme";

type User = { name: string; role: string };
const links = [{ label: "HOME", path: "/" }, { label: "SHOP", path: "/shop" }, { label: "FIT PROFILE", path: "/measurements" }, { label: "SAVED", path: "/wishlist" }, { label: "BAG", path: "/cart" }, { label: "ACCOUNT", path: "/profile" }];

export default function AppHeader() {
  const pathname = usePathname();\n  const { isDark, toggle } = useAppTheme();
  const [user, setUser] = useState<User | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    let active = true;
    void (async () => {
      const token = await getToken();
      if (!token) { if (active) { setUser(null); setSignedIn(false); } return; }
      try { const data = await api<{ user: User }>("/api/auth/me"); if (active) { setUser(data.user); setSignedIn(true); } }
      catch { if (active) { setUser(null); setSignedIn(false); } }
    })();
    return () => { active = false; };
  }, [pathname]);
  async function logout() {
    try { await api("/api/auth/logout", { method: "POST" }); } catch {}
    await clearToken(); setUser(null); setSignedIn(false); router.replace("/");
  }
  return <View style={[s.wrap,isDark&&s.wrapDark]}>
    <View style={s.top}>
      <TouchableOpacity onPress={() => router.push("/")}><Text style={[s.logo,isDark&&s.logoDark]}>size<Text style={s.logoAccent}>sync</Text><Text style={s.period}>.</Text></Text><Text style={[s.tagline,isDark&&s.mutedDark]}>YOUR FIT. YOUR RULES.</Text></TouchableOpacity>
      <View style={s.accountActions}><TouchableOpacity onPress={()=>void toggle()} style={[s.themeButton,isDark&&s.themeButtonDark]}><Text style={[s.themeText,isDark&&s.themeTextDark]}>{isDark?"☀":"☾"}</Text></TouchableOpacity>
        {signedIn ? <><Text style={[s.hello,isDark&&s.mutedDark]}>HI, {(user?.name ?? "THERE").split(" ")[0].toUpperCase()}</Text><TouchableOpacity onPress={logout} style={s.logout}><Text style={s.logoutText}>LOG OUT ↗</Text></TouchableOpacity></> : <><TouchableOpacity onPress={() => router.push("/login")}><Text style={[s.signIn,isDark&&s.logoDark]}>SIGN IN</Text></TouchableOpacity><TouchableOpacity onPress={() => router.push("/register")} style={s.join}><Text style={s.joinText}>JOIN SIZESYNC</Text></TouchableOpacity></>}
      </View>
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.nav}>
      {links.map(link => <TouchableOpacity key={link.path} onPress={() => router.push(link.path as never)} style={[s.navItem,isDark&&s.navItemDark,pathname === link.path && (isDark?s.navActiveDark:s.navActive)]}><Text style={[s.navText,isDark&&s.navTextDark,pathname === link.path && s.navTextActive]}>{link.label}</Text></TouchableOpacity>)}
      {user?.role === "ADMIN" && <TouchableOpacity onPress={() => router.push("/admin")} style={[s.navItem,isDark&&s.navItemDark,pathname === "/admin" && s.navActive]}><Text style={[s.navText,isDark&&s.navTextDark,pathname === "/admin" && s.navTextActive]}>ADMIN STUDIO</Text></TouchableOpacity>}
      <TouchableOpacity onPress={() => router.push("/camera")} style={[s.navItem,isDark&&s.navItemDark]}><Text style={[s.navText,isDark&&s.navTextDark]}>CAMERA FIT LAB</Text></TouchableOpacity>
    </ScrollView>
  </View>;
}
const s = StyleSheet.create({
  wrap:{backgroundColor:"#FFFFFF",borderBottomWidth:1,borderBottomColor:"#ECECF2",paddingTop:10,paddingHorizontal:20},wrapDark:{backgroundColor:"#171521",borderBottomColor:"#373244"},logoDark:{color:"#F4F1FF"},mutedDark:{color:"#B8B4C8"},navItemDark:{},navActiveDark:{backgroundColor:"#302C40"},navTextDark:{color:"#B8B4C8"},
  top:{maxWidth:1500,width:"100%",alignSelf:"center",minHeight:58,flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:12},
  logo:{fontSize:29,fontWeight:"900",letterSpacing:-1.8,color:"#17151F"},logoAccent:{color:"#7665E8"},period:{color:"#B7F34A"},
  tagline:{fontSize:7,fontWeight:"900",letterSpacing:1.8,color:"#858292",marginTop:-1},
  accountActions:{flexDirection:"row",alignItems:"center",gap:12},themeButton:{width:34,height:34,borderRadius:17,backgroundColor:"#F0EDFF",alignItems:"center",justifyContent:"center"},themeButtonDark:{backgroundColor:"#302C40"},themeText:{fontSize:18,fontWeight:"900",color:"#6252C8"},themeTextDark:{color:"#D7D0FF"},hello:{fontSize:9,fontWeight:"900",letterSpacing:1,color:"#777386"},
  logout:{backgroundColor:"#F1EEFF",paddingVertical:10,paddingHorizontal:13,borderRadius:20},logoutText:{fontSize:9,fontWeight:"900",letterSpacing:.7,color:"#5F50C8"},
  signIn:{fontSize:10,fontWeight:"900",color:"#282535",letterSpacing:1},join:{backgroundColor:"#B7F34A",paddingVertical:10,paddingHorizontal:14,borderRadius:20},joinText:{fontSize:9,fontWeight:"900",letterSpacing:.7,color:"#191824"},
  nav:{maxWidth:1500,width:"100%",alignSelf:"center",gap:5,paddingTop:7,paddingBottom:9},
  navItem:{paddingVertical:9,paddingHorizontal:13,borderRadius:18},navActive:{backgroundColor:"#F0EDFF"},navText:{fontSize:9,fontWeight:"900",letterSpacing:.8,color:"#777386"},navTextActive:{color:"#6554D6"}
});