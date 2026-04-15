"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, ToasterProps } from "sonner";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      richColors
      style={
        {
          // Default (normal) toast
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",

          // ✅ Success → gold theme (bukan hijau)
          "--success-bg": "#fef8e7",
          "--success-border": "#b8860b",
          "--success-text": "#5c3d06",

          // ℹ️ Info → gold/warm (bukan biru)
          "--info-bg": "#fef8e7",
          "--info-border": "#b8860b",
          "--info-text": "#5c3d06",

          // ⚠️ Warning → tetap merah/oranye (dari richColors)
          // ❌ Error → tetap merah (dari richColors)
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };