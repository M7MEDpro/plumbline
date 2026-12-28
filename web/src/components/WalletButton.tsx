"use client";

import { ConnectButton } from "@rainbow-me/rainbowkit";
import { shortAddress } from "@/lib/format";

export function WalletButton() {
  return (
    <ConnectButton.Custom>
      {({ account, chain, mounted, openAccountModal, openChainModal, openConnectModal }) => {
        if (!mounted) return <button className="wallet" disabled>Connect wallet</button>;
        if (!account) return <button className="wallet" onClick={openConnectModal}>Connect wallet</button>;
        if (chain?.unsupported) return <button className="wallet" onClick={openChainModal}>Switch network</button>;
        return (
          <button className="wallet connected" onClick={openAccountModal} aria-label={`Wallet ${account.address}`}>
            {shortAddress(account.address)}
          </button>
        );
      }}
    </ConnectButton.Custom>
  );
}
