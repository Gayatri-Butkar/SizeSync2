import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import AppHeader from "../components/AppHeader";\nimport { ThemeProvider, useAppTheme } from "../lib/theme";

export default function RootLayout() {
  return <>
    <StatusBar style="dark" />
    <Stack screenOptions={{
      header: () => <AppHeader />,
      contentStyle: { backgroundColor: isDark ? "#111018" : "#FFFFFF" },
      animation: "fade"
    }} />
  </>;
}