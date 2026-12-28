const brass = "#f3b63f";
const pale = "#c995ae";

/** Each drawing shows its rule: a full measure, a closed side, a line that only goes up, an open side. */
const rules = [
  {
    title: "It never owes more than it has",
    text: "Rewards are paid in before they are promised. The contract releases that amount and stops.",
    art: <><path d="M22 10v52h52V10" stroke={pale} /><path d="M28 30h40v26H28z" fill={brass} stroke="none" /><path d="M14 30h68" stroke={brass} strokeDasharray="1 7" /></>,
  },
  {
    title: "The owner can’t touch your stake",
    text: "There is no function that lets the owner take tokens out, staked or not.",
    art: <><circle cx="48" cy="36" r="25" stroke={pale} /><circle cx="48" cy="36" r="12" fill={brass} stroke="none" /><path d="M4 36h12M80 36h12" stroke={pale} strokeDasharray="1 7" /></>,
  },
  {
    title: "Rewards can’t be slowed down",
    text: "While a period runs, new funding can only keep the pace or raise it.",
    art: <><path d="M12 62h72" stroke={pale} /><path d="M12 62 48 42" stroke={brass} /><path d="M48 42 84 10" stroke={brass} /><path d="M48 42l36-20" stroke={pale} strokeDasharray="1 7" /></>,
  },
  {
    title: "You can leave at any second",
    text: "No lock and no fee. What you earned stays yours to claim, even after you unstake everything.",
    art: <><path d="M56 10H18v52h38" stroke={pale} /><path d="M38 36h46M72 24l12 12-12 12" stroke={brass} /></>,
  },
];

export function Promises() {
  return (
    <section className="promises" id="promises">
      <div className="wrap">
        <h2>What the contract holds to</h2>
        <dl>
          {rules.map(({ title, text, art }) => (
            <div key={title}>
              <svg viewBox="0 0 96 72" width="96" height="72" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{art}</svg>
              <dt>{title}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
