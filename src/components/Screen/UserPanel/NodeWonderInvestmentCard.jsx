import { ArrowUpRight, Zap } from "lucide-react";

const money = (value) =>
  `$${Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })
    : "—";

const BADGE_STYLES = {
  amber: "bg-amber-400/15 text-amber-300 border-amber-400/40",
  emerald: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
  rose: "bg-rose-500/15 text-rose-300 border-rose-500/40",
  slate: "bg-slate-500/15 text-slate-300 border-slate-500/40",
};

/** Status of one investment, in the user's words. */
const describeInvestment = (item) => {
  switch (item.status) {
    case "QUEUED":
      return { label: `In Queue ${item.joinedAfter}/${item.requiredIds}`, style: BADGE_STYLES.amber };
    case "PENDING_DIRECT":
      return { label: "On Hold: 1 Direct Needed", style: BADGE_STYLES.amber };
    case "COMPLETED":
      return { label: `Completed ${money(item.payoutAmount)}`, style: BADGE_STYLES.emerald };
    default:
      return { label: "Closed", style: BADGE_STYLES.rose };
  }
};

const LOOP_STATUS = {
  QUEUED: { label: "Active in Loop", style: BADGE_STYLES.emerald },
  PENDING_DIRECT: { label: "Payout On Hold", style: BADGE_STYLES.amber },
  AWAITING_REINVEST: { label: "Reinvestment Due", style: BADGE_STYLES.amber },
  CHECKED_OUT: { label: "Checked Out", style: BADGE_STYLES.rose },
};

const Figure = ({ label, value, note, valueClass = "text-white" }) => (
  <div className="rounded-xl bg-[#0b0e14] border border-slate-800/90 p-3 min-w-0">
    <div className="text-[11px] text-slate-400 truncate">{label}</div>
    <div className={`mt-1 text-base sm:text-xl font-bold font-mono truncate ${valueClass}`}>{value}</div>
    <div className="mt-0.5 text-[11px] text-slate-400">{note}</div>
  </div>
);

/**
 * The logged-in user's own Node Wonder Loop investments.
 * Shown only after the first investment. `status` is GET /node-wonder/status.
 */
const NodeWonderInvestmentCard = ({ status, onOpen }) => {
  const investment = status?.investment;
  if (!investment?.packageCount) return null;

  const active = status.activePackage;
  const loop = LOOP_STATUS[status.currentStatus] || { label: "Not in Loop", style: BADGE_STYLES.slate };
  const progress = Math.min(100, Math.max(0, Number(active?.progressPercent || 0)));

  return (
    <section
      aria-label="My Node Wonder Loop investment"
      className="rounded-2xl bg-[#111622] border border-purple-500/30 p-3.5 sm:p-5 space-y-4 min-w-0"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Zap size={16} className="text-purple-400 shrink-0" />
          <h2 className="text-sm font-bold text-white">My Node Wonder Loop Investment</h2>
          <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${loop.style}`}>
            {loop.label}
          </span>
        </div>
        <button
          type="button"
          onClick={onOpen}
          className="text-xs text-purple-300 hover:text-purple-200 transition flex items-center gap-1 cursor-pointer"
        >
          View Loop <ArrowUpRight size={12} />
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <Figure
          label="Total Invested"
          value={money(investment.totalInvested)}
          note={`${investment.packageCount} package${investment.packageCount === 1 ? "" : "s"}`}
          valueClass="text-purple-300"
        />
        <Figure
          label="Running Now"
          value={money(investment.activeInvested)}
          note={active ? `Queue #${active.queueNumber}` : "No package in queue"}
        />
        <Figure
          label="Reinvested"
          value={money(status.totalReinvestedAmount)}
          note={`${investment.reinvestCount} time${investment.reinvestCount === 1 ? "" : "s"}`}
        />
        <Figure
          label="Cycles Completed"
          value={Number(status.totalCyclesCompleted || 0)}
          note={`Gross payout ${money(status.totalQueueEarned)}`}
          valueClass="text-emerald-400"
        />
      </div>

      {active && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
            <span>
              {active.subsequentIdsCount} of {active.requiredSubsequentIds} IDs joined after you
            </span>
            <span className="text-slate-400">{active.idsAheadInQueue} ahead in queue</span>
          </div>
          <div
            role="progressbar"
            aria-label="Loop progress"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 rounded-full bg-[#0b0e14] border border-slate-800 overflow-hidden"
          >
            <div className="h-full bg-purple-500 transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      <ul>
        {investment.recent.map((item) => {
          const badge = describeInvestment(item);
          return (
            <li key={item.queueNumber} className="py-2.5 flex items-center justify-between gap-3 min-w-0 border-t border-slate-800/90 first:border-t-0">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white">
                  {item.isReinvestment ? "Reinvestment" : "First Investment"}{" "}
                  <span className="font-mono text-slate-400">Queue #{item.queueNumber}</span>
                </div>
                <div className="text-[11px] text-slate-400">{formatDate(item.investedAt)}</div>
              </div>
              <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1 sm:gap-3 shrink-0">
                <span className="text-sm font-bold font-mono text-white">{money(item.amount)}</span>
                <span className={`px-2 py-0.5 rounded-full border text-[11px] font-semibold ${badge.style}`}>
                  {badge.label}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      {investment.packageCount > investment.recent.length && (
        <p className="text-[11px] text-slate-400">
          Showing the latest {investment.recent.length} of {investment.packageCount} investments.
        </p>
      )}
    </section>
  );
};

export default NodeWonderInvestmentCard;
