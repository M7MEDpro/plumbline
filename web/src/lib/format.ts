import { formatUnits, parseUnits } from "viem";

/** Cuts, never rounds up, so nobody sees more than they have. */
export function tokens(value: bigint, places = 2): string {
  const [whole, part = ""] = formatUnits(value, 18).split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, ",");
  return places === 0 ? grouped : `${grouped}.${part.padEnd(places, "0").slice(0, places)}`;
}

/** Like `tokens`, without zeros that say nothing. */
export function shortTokens(value: bigint, places = 2): string {
  if (value > 0n && value < 10n ** BigInt(18 - places)) return `under ${(10 ** -places).toFixed(places)}`;
  const text = tokens(value, places);
  return places === 0 ? text : text.replace(/\.?0+$/, "");
}

/** Reads what someone typed. Null when it isn't an amount. */
export function readAmount(text: string): bigint | null {
  const clean = text.trim().replace(/,/g, "");
  if (!/^(\d+\.?\d{0,18}|\.\d{1,18})$/.test(clean)) return null;
  return parseUnits(clean as `${number}`, 18);
}

export function percent(part: bigint, whole: bigint): string {
  if (whole === 0n || part === 0n) return "0%";
  const value = Number((part * 1_000_000n) / whole) / 10_000;
  return value < 0.01 ? "under 0.01%" : `${value.toLocaleString("en", { maximumFractionDigits: 2 })}%`;
}

export const day = (seconds: number) =>
  new Date(seconds * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

export const clock = (seconds: number) =>
  new Date(seconds * 1000).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function ago(seconds: number): string {
  if (seconds < 60) return "just now";
  const [count, unit] = seconds < 3600 ? [seconds / 60, "minute"] : seconds < 86_400 ? [seconds / 3600, "hour"] : [seconds / 86_400, "day"];
  const whole = Math.floor(count);
  return `${whole} ${unit}${whole === 1 ? "" : "s"} ago`;
}

export const shortAddress = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`;
