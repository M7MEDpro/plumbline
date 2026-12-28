import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { parseEther } from "viem";

const DAY = 86_400n;

/** Deploys the test token and the pool, then funds the pool with 90,000 PLUM over 90 days. */
export default buildModule("Plumbline", (m) => {
  const owner = m.getAccount(0);
  const reward = m.getParameter("reward", parseEther("90000"));
  const duration = m.getParameter("duration", 90n * DAY);

  const token = m.contract("PlumToken", [owner, parseEther("1000000")]);
  const pool = m.contract("StakingPool", [token, token, owner]);
  const approve = m.call(token, "approve", [pool, reward]);
  m.call(pool, "fund", [reward, duration], { after: [approve] });

  return { token, pool };
});
