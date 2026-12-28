// Copies the compiled contracts into the site, so the demo runs exactly this bytecode.
import { readFile, writeFile, mkdir } from "node:fs/promises";

const root = new URL("..", import.meta.url);
const target = new URL("../web/src/chain/contracts.ts", root);
let out = "// Written by contracts/scripts/export.mjs. Run `npm run build` in contracts/ to refresh it.\n";
for (const [name, key] of [["PlumToken", "plumToken"], ["StakingPool", "stakingPool"]]) {
  const file = new URL(`artifacts/contracts/${name}.sol/${name}.json`, root);
  const { abi, bytecode } = JSON.parse(await readFile(file, "utf8"));
  out += `\nexport const ${key}Abi = ${JSON.stringify(abi, null, 2)} as const;\n\nexport const ${key}Bytecode =\n  "${bytecode}" as const;\n`;
}
await mkdir(new URL(".", target), { recursive: true });
await writeFile(target, out);
console.log("Wrote web/src/chain/contracts.ts");
