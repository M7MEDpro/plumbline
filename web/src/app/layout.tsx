import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/red-hat-display";
import "@fontsource-variable/red-hat-text";
import "@rainbow-me/rainbowkit/styles.css";
import "./globals.css";
import { Providers } from "@/components/Providers";

export const metadata: Metadata = {
  title: "Plumbline (preview)",
  description: "A preview of a staking app. Stake a test token, watch rewards grow evenly, claim them. No real funds.",
};
export const viewport: Viewport = { themeColor: "#4a1534" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
