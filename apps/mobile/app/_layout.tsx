import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import AppHeader from "../components/AppHeader";
import { ThemeProvider, useAppTheme } from "../lib/theme";

function AppStack() {
  const { isDark } = useAppTheme();
  return <>
    <StatusBar style={isDark ? "light" : "dark"} />
    <Stack screenOptions={{
      header: () => <AppHeader />,
      contentStyle: { backgroundColor: isDark ? "#111018" : "#FFFFFF" },
      animation: "fade"
    }} />
  </>;
}

export default function RootLayout() {
  return <ThemeProvider><AppStack /></ThemeProvider>;
}
