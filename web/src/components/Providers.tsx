"use client";

import { lightTheme, RainbowKitProvider } from "@rainbow-me/rainbowkit";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { useState, type ReactNode } from "react";
import { WagmiProvider } from "wagmi";
import { config } from "@/chain/config";

const base = lightTheme({ accentColor: "#4a1534", accentColorForeground: "#fff", borderRadius: "medium", overlayBlur: "none" });
const theme = {
  ...base,
  colors: { ...base.colors, modalText: "#2b1021", modalTextSecondary: "#6d5563", modalBackground: "#fff", modalBackdrop: "rgba(43, 16, 33, 0.55)" },
  fonts: { body: "var(--text)" },
};

export function Providers({ children }: { children: ReactNode }) {
  const [queries] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: 1 } } }));
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queries}>
        <RainbowKitProvider theme={theme} modalSize="compact" appInfo={{ appName: "Plumbline" }}>
          <MotionConfig reducedMotion="user">{children}</MotionConfig>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
