"use client";

import { useHtmlTheme } from "@/hooks/use-html-theme";
import { ClerkProvider } from "@clerk/nextjs";
import { dark } from "@clerk/themes";

/* Hex mirrors of the oklch tokens in app/globals.css (Clerk derives shades from these). */
const LIGHT = {
  colorPrimary: "#1A2541",
  colorPrimaryForeground: "#F2F3F6",
  colorBackground: "#FFFFFF",
  colorForeground: "#121826",
  colorMutedForeground: "#545B69",
  colorInputBackground: "#FFFFFF",
  colorBorder: "#D7DBE2",
  colorDanger: "#C2272A",
  colorRing: "#2E69B2",
};

const DARK = {
  colorPrimary: "#F4BF3F",
  colorPrimaryForeground: "#101624",
  colorBackground: "#1B2540",
  colorForeground: "#ECEFF3",
  colorMutedForeground: "#A9B2C1",
  colorInputBackground: "#222D4B",
  colorBorder: "#36415E",
  colorDanger: "#EF675E",
  colorRing: "#92BBEA",
};

export function AppClerkProvider({ children }: { children: React.ReactNode }) {
  const theme = useHtmlTheme();
  const isDark = theme === "dark";

  return (
    <ClerkProvider
      appearance={{
        theme: isDark ? dark : undefined,
        variables: {
          ...(isDark ? DARK : LIGHT),
          borderRadius: "0.375rem",
          fontFamily:
            "var(--font-hanken), ui-sans-serif, system-ui, sans-serif",
        },
      }}
    >
      {children}
    </ClerkProvider>
  );
}
