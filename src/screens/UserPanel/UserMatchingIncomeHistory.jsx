import React, { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useLocation } from "react-router-dom";
import { Copy, Check, GitBranch, Users, Clock, Layers, Calculator, TrendingUp } from "lucide-react";

import DataTable from "../../components/Screen/UserPanel/DataTable";
import { setLoading } from "../../redux/slices/loadingSlice";
import { isToday } from "../../utils/helper";
import {
  getAllUserMatchingIncomeHistory,
  getBinaryStatusApi,
  getBinaryTreeApi,
} from "../../api/user.api";
import StatCard from "../../components/Screen/UserPanel/StatCard";
import { getIncomeTotal } from "../../api/auth.api";
import { AuthenticatedUserRouters } from "../../constants/routes";

const BinaryTreeNode = ({ node, sideLabel }) => {
  if (!node) {
    return (
      <div className="flex flex-col items-center">
        <div className="px-3 py-2 rounded-xl border border-dashed border-slate-700 bg-slate-900/40 text-center min-w-[115px]">
          <div className="text-[10px] font-mono text-slate-500 uppercase">{sideLabel} Slot</div>
          <div className="text-xs text-slate-500 mt-0.5">Available</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center">
      <div
        className={`px-3 py-2 rounded-xl border text-center min-w-[130px] shadow-sm ${
          node.isActive
            ? "bg-[#111827] border-emerald-500/40"
            : "bg-[#111827] border-amber-500/30"
        }`}
      >
        <div className="flex items-center justify-center gap-1.5">
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              node.isActive ? "bg-emerald-400" : "bg-amber-400"
            }`}
          />
          <span className="text-xs font-bold text-white truncate max-w-[100px]">
            {node.username}
          </span>
        </div>
        <div className="text-[10px] font-mono text-slate-400 mt-0.5">{node.id || "—"}</div>
        <div className="text-[10px] font-mono text-cyan-300 mt-0.5">
          L: ${node.leftVolume || 0} | R: ${node.rightVolume || 0}
        </div>
      </div>

      {(node.left || node.right) && (
        <div className="mt-3 pt-3 border-t border-slate-800 grid grid-cols-2 gap-3 sm:gap-5">
          <BinaryTreeNode node={node.left} sideLabel="LEFT" />
          <BinaryTreeNode node={node.right} sideLabel="RIGHT" />
        </div>
      )}
    </div>
  );
};

const UserMatchingIncomeHistory = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const data = location?.state;

  const [allMatchingIncomeHistory, setAllMatchingIncomeHistory] = useState([]);
  const [totalIncome, setTotalIncome] = useState({});
  const [binaryStatus, setBinaryStatus] = useState(null);
  const [binaryTree, setBinaryTree] = useState(null);
  const [copiedSide, setCopiedSide] = useState(null);
  const userInfo = useSelector((state) => state?.isLoggedUser?.data);

  const isActiveId = Boolean(
    userInfo?.active?.isActive ?? (Number(userInfo?.investment || userInfo?.activeInvestment || 0) >= 25)
  );
  const userRefCode = userInfo?.referralLink || userInfo?.id || userInfo?.username || "";

  const copyLegLink = (side) => {
    if (!isActiveId || !userRefCode) {
      toast.warning("Activate your $25 ID first to unlock Left & Right referral links!");
      return;
    }
    const url = `${window.location.origin}/register?referral=${encodeURIComponent(userRefCode)}&position=${side}`;
    navigator.clipboard.writeText(url);
    setCopiedSide(side);
    toast.success(`${side === "RIGHT" ? "Right" : "Left"} referral link copied!`);
    setTimeout(() => setCopiedSide(null), 2000);
  };

  const fetchAllData = useCallback(async () => {
    try {
      dispatch(setLoading(true));
      const [histRes, totRes, binStatusRes, binTreeRes] = await Promise.allSettled([
        getAllUserMatchingIncomeHistory(),
        getIncomeTotal(),
        getBinaryStatusApi(),
        getBinaryTreeApi({ depth: 3 }),
      ]);

      if (histRes.status === "fulfilled" && histRes.value?.success) {
        setAllMatchingIncomeHistory(histRes.value?.data?.history || []);
      } else {
        setAllMatchingIncomeHistory([]);
      }

      if (totRes.status === "fulfilled" && totRes.value?.success) {
        setTotalIncome(totRes.value?.data || {});
      }

      if (binStatusRes.status === "fulfilled" && binStatusRes.value?.success) {
        setBinaryStatus(binStatusRes.value.data);
      }

      if (binTreeRes.status === "fulfilled" && binTreeRes.value?.success) {
        setBinaryTree(binTreeRes.value.data);
      }
    } catch (err) {
      toast.error("Failed to fetch Binary Matching data");
      setAllMatchingIncomeHistory([]);
    } finally {
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const filteredIncomeHistory =
    data === "today"
      ? allMatchingIncomeHistory.filter((item) => isToday(new Date(item.createdAt)))
      : allMatchingIncomeHistory;

  const columns = [
    {
      header: "S/N",
      accessor: "_id",
      cell: (_, rowIndex) => <span className="font-medium text-white">{rowIndex + 1}</span>,
    },
    {
      header: "Transaction ID",
      accessor: "id",
      cell: (row) => <span className="font-mono text-xs text-cyan-300">{row?.id}</span>,
    },
    {
      header: "Match Batch / Day",
      accessor: "poolDate",
      cell: (row) => {
        const batchDt =
          row?.poolDate ||
          String(row?.remark || "").match(/Batch\s+(\d{4}-\d{2}-\d{2})/i)?.[1] ||
          "—";
        const pairsCount = row?.amount ? Math.round(Number(row.amount) / 25) : 0;
        return (
          <div className="flex flex-col text-xs">
            <span className="font-mono font-semibold text-amber-300">{batchDt}</span>
            <span className="text-[10px] text-slate-400">
              {pairsCount} Pairs • Day {row?.days || 1}/100
            </span>
          </div>
        );
      },
    },
    {
      header: "Matched Volume ($)",
      accessor: "amount",
      cell: (row) => (
        <span className="font-mono font-medium text-white text-nowrap">$ {Number(row?.amount || 0).toFixed(2)}</span>
      ),
    },
    {
      header: "Binary Payout ($)",
      accessor: "income",
      cell: (row) => (
        <span className="font-mono font-bold text-emerald-400 text-nowrap">$ {Number(row?.income || 0).toFixed(2)}</span>
      ),
    },
    {
      header: "Matching %",
      accessor: "percentage",
      cell: (row) => <span className="font-mono text-white">{row?.percentage || 50}%</span>,
    },
    {
      header: "Remark",
      accessor: "remark",
      cell: (row) => <span className="text-xs text-slate-300">{row?.remark || "50% Binary Matching Allocation"}</span>,
    },
    {
      header: "Status",
      accessor: "status",
      cell: (row) => (
        <span
          className={`font-medium ${
            row?.status === "Completed" ? "text-emerald-400" : "text-amber-400"
          }`}
        >
          {row?.status || "Completed"}
        </span>
      ),
    },
    {
      header: "Created At",
      accessor: "createdAt",
      cell: (row) => (
        <span className="text-slate-300 text-xs">
          {row?.createdAt ? new Date(row.createdAt).toLocaleString() : "—"}
        </span>
      ),
    },
  ];

  const myPairs = Number(binaryStatus?.myTotalPairs ?? binaryStatus?.activePairsCount ?? 0);
  const companyPairs = Number(binaryStatus?.companyEligiblePairs || 0);
  const companyNewPairsToday = Number(binaryStatus?.companyNewPairsToday ?? binaryStatus?.companyPendingPairs ?? 0);
  const companyPairHolders = Number(binaryStatus?.companyPairHoldersCount || 0);
  const todayIds = Number(binaryStatus?.todayActiveIdsCount || 0);
  const totalCompanyIds = Number(binaryStatus?.totalCompanyActiveIds || 0);
  const todayPoolVol = Number(binaryStatus?.todayPoolVolume || 0);
  const todayPool50 = Number(binaryStatus?.todayBinaryPool || 0);
  const poolPerPair = Number(binaryStatus?.poolAllocationPerPair || 0);
  const refPoolDate = binaryStatus?.refPoolDate || "";
  const refIds = Number(binaryStatus?.refActiveIdsCount || 0);
  const refNewPairsCount = Number(binaryStatus?.refNewPairsCount || 0);
  const refPoolVol = Number(binaryStatus?.refPoolVolume || 0);
  const refPool50 = Number(binaryStatus?.refBinaryPool || 0);
  const refPoolPerPair = Number(binaryStatus?.refPoolAllocationPerPair || 0);
  const estTodayPayout = Number(binaryStatus?.estimatedTodayPayout || 0);

  const cardData = [
    {
      title: "Total Income",
      value: `$ ${Number(totalIncome?.totalIncome ?? 0).toFixed(2)}`,
      icon: "https://img.icons8.com/3d-fluency/94/stack-of-coins.png",
      path: AuthenticatedUserRouters.INCOME_HISTORY,
    },
    {
      title: "Total Level Income (30%)",
      value: `$ ${Number(totalIncome?.totalLevel ?? 0).toFixed(2)}`,
      icon: "https://cdn-icons-png.flaticon.com/512/10102/10102408.png",
      path: AuthenticatedUserRouters.LEVEL_INCOME_HISTORY,
    },
    {
      title: "Total Binary Matching (50%)",
      value: `$ ${Number(binaryStatus?.totalBinaryEarned ?? totalIncome?.totalMatching ?? 0).toFixed(2)}`,
      icon: "https://img.icons8.com/3d-fluency/94/candle-sticks.png",
      path: AuthenticatedUserRouters.MATCHING_INCOME_HISTORY,
    },
    {
      title: "My Matched Pairs (1:1)",
      value: `${binaryStatus?.totalPairsMatched ?? myPairs} Pairs`,
      icon: "https://img.icons8.com/3d-fluency/94/process.png",
      path: AuthenticatedUserRouters.MATCHING_INCOME_HISTORY,
    },
  ];

  const pairBatches = Array.isArray(binaryStatus?.pairBatches) ? binaryStatus.pairBatches : [];

  return (
    <div className="space-y-5 mt-5">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {cardData.map((item) => (
          <StatCard
            key={item.title}
            title={item.title}
            value={item.value}
            iconImage={item.icon}
            path={item.path}
          />
        ))}
      </div>

      {/* Left Team vs Right Team Summary & Two Referral Links */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#111622] border border-cyan-500/30 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-cyan-300 font-bold text-sm">
              <Users className="w-4 h-4" />
              <span>Left Leg Team (LEFT)</span>
            </div>
            <button
              onClick={() => copyLegLink("LEFT")}
              className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer transition"
            >
              {copiedSide === "LEFT" ? <Check size={12} /> : <Copy size={12} />}
              <span>{copiedSide === "LEFT" ? "Left Copied" : "Copy Left Link"}</span>
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl bg-[#0b0e14] border border-slate-800">
              <div className="text-[11px] text-slate-400">Members</div>
              <div className="text-lg font-bold font-mono text-white">{binaryStatus?.leftTeamCount || 0}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#0b0e14] border border-slate-800">
              <div className="text-[11px] text-slate-400">Active</div>
              <div className="text-lg font-bold font-mono text-emerald-400">{binaryStatus?.leftActiveCount || 0}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#0b0e14] border border-slate-800">
              <div className="text-[11px] text-slate-400">Real Volume</div>
              <div className="text-lg font-bold font-mono text-cyan-300">${binaryStatus?.totalAvailableLeft || 0}</div>
            </div>
          </div>
          {Number(binaryStatus?.digitalPowerLeft || 0) > 0 && (
            <div className="px-3 py-2 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-between text-xs font-mono">
              <span className="text-cyan-300 font-semibold">Digital Power (Left Leg • Matching Only):</span>
              <span className="text-white font-bold">${Number(binaryStatus.digitalPowerLeft).toLocaleString()}</span>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#111622] border border-amber-500/30 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
              <Users className="w-4 h-4" />
              <span>Right Leg Team (RIGHT)</span>
            </div>
            <button
              onClick={() => copyLegLink("RIGHT")}
              className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold flex items-center gap-1 cursor-pointer transition"
            >
              {copiedSide === "RIGHT" ? <Check size={12} /> : <Copy size={12} />}
              <span>{copiedSide === "RIGHT" ? "Right Copied" : "Copy Right Link"}</span>
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl bg-[#0b0e14] border border-slate-800">
              <div className="text-[11px] text-slate-400">Members</div>
              <div className="text-lg font-bold font-mono text-white">{binaryStatus?.rightTeamCount || 0}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#0b0e14] border border-slate-800">
              <div className="text-[11px] text-slate-400">Active</div>
              <div className="text-lg font-bold font-mono text-emerald-400">{binaryStatus?.rightActiveCount || 0}</div>
            </div>
            <div className="p-3 rounded-xl bg-[#0b0e14] border border-slate-800">
              <div className="text-[11px] text-slate-400">Real Volume</div>
              <div className="text-lg font-bold font-mono text-amber-300">${binaryStatus?.totalAvailableRight || 0}</div>
            </div>
          </div>
          {Number(binaryStatus?.digitalPowerRight || 0) > 0 && (
            <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between text-xs font-mono">
              <span className="text-amber-300 font-semibold">Digital Power (Right Leg • Matching Only):</span>
              <span className="text-white font-bold">${Number(binaryStatus.digitalPowerRight).toLocaleString()}</span>
            </div>
          )}
        </div>
      </div>

      {/* Company-Wide 50% Binary Pool & Same-Day 100% Per-Pair Calculation */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#111622] border border-cyan-500/25 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-cyan-300 font-semibold">
            <Clock className="w-4 h-4" />
            <span>My Pairs (1:1)</span>
          </div>
          <div className="text-xl font-bold font-mono text-white">
            {binaryStatus?.totalPairsMatched ?? myPairs} Pairs{" "}
            <span className="text-xs text-slate-400">(${(binaryStatus?.totalPairsMatched ?? myPairs) * 25})</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Pending Today: <span className="text-amber-300 font-semibold">{binaryStatus?.potentialMatchingPairs || 0}</span> • Settled Total:{" "}
            <span className="text-emerald-400 font-semibold">{binaryStatus?.totalPairsMatched || 0}</span>
          </p>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-purple-500/25 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-purple-300 font-semibold">
            <Users className="w-4 h-4" />
            <span>Today&apos;s Eligible New Pairs</span>
          </div>
          <div className="text-xl font-bold font-mono text-white">
            {companyNewPairsToday} Pairs{" "}
            {companyPairHolders > 0 && (
              <span className="text-xs font-normal text-purple-300">
                ({companyPairHolders} Pending)
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400">
            Pending Today: <span className="text-amber-300 font-semibold">{binaryStatus?.companyPendingPairs || 0}</span> • Lifetime Co. Matched:{" "}
            <span className="text-purple-300 font-semibold">{binaryStatus?.companyTotalPairsMatched || 0}</span>
          </p>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-emerald-500/25 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-emerald-300 font-semibold">
            <Layers className="w-4 h-4" />
            <span>Company Active IDs ($25)</span>
          </div>
          <div className="text-xl font-bold font-mono text-white">
            {todayIds} Today <span className="text-xs text-emerald-400">(${todayPoolVol})</span>
          </div>
          <p className="text-[11px] text-slate-400">
            50% Pool Today: <span className="text-emerald-400 font-bold">${todayPool50.toFixed(2)}</span> • Total Co. IDs:{" "}
            <span className="text-white font-semibold">{totalCompanyIds}</span>
            {todayIds === 0 && refIds > 0 && (
              <span className="block text-[10px] text-slate-500 mt-0.5">
                Last Pool ({refPoolDate}): {refIds} IDs (${refPoolVol}) → 50% = ${refPool50.toFixed(2)}
              </span>
            )}
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-emerald-950/50 via-[#111622] to-[#111622] border border-emerald-500/40 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-emerald-300 font-semibold">
            <TrendingUp className="w-4 h-4" />
            <span>Same-Day Payout (11:58 PM)</span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Today (Est. 100%)</div>
              <div className="text-lg font-bold font-mono text-emerald-400">${estTodayPayout.toFixed(2)}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Total Credited</div>
              <div className="text-lg font-bold font-mono text-cyan-300">
                ${Number(binaryStatus?.totalBinaryEarned || 0).toFixed(2)}
              </div>
            </div>
          </div>
          <p className="text-[11px] text-slate-400">
            Rate Today:{" "}
            <span className="text-emerald-300 font-mono">${poolPerPair.toFixed(4)}/pair</span> (100% paid same day)
          </p>
        </div>
      </div>

      {/* Formula Breakdown Banner */}
      <div className="rounded-2xl bg-[#0e1420] border border-cyan-500/20 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-300 uppercase tracking-wider">
            <Calculator className="w-4 h-4" />
            <span>Per-Day New Business Pool (50%) → New Pairs Only → 100% Same-Day Payout</span>
          </div>
          <p className="text-xs text-slate-300 font-mono leading-relaxed">
            Today Pool: ({todayIds} IDs × $25 = ${todayPoolVol}) × 50% = <span className="text-emerald-400 font-bold">${todayPool50.toFixed(2)}</span> ÷{" "}
            <span className="text-purple-300 font-bold">{companyNewPairsToday} New Pairs Today</span> ={" "}
            <span className="text-cyan-300 font-bold">${poolPerPair.toFixed(4)}/pair (100% Same-Day)</span>
          </p>
          {todayIds === 0 && refIds > 0 && (
            <p className="text-[11px] text-amber-300/90 font-mono">
              Latest Closed Pool ({refPoolDate}): ({refIds} IDs × $25 = ${refPoolVol}) × 50% = ${refPool50.toFixed(2)} ÷ {refNewPairsCount || companyPairs} New Pairs = ${refPoolPerPair.toFixed(4)}/pair (Paid Same Day)
            </p>
          )}
          <p className="text-[11px] text-slate-400">
            New pairs formed each day share 50% of that day&apos;s new company investment and receive 100% payout the same night at 11:58 PM IST.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="px-3 py-2 rounded-xl bg-[#111622] border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 uppercase">Matched Pairs</div>
            <div className="text-sm font-bold font-mono text-emerald-400">
              {binaryStatus?.totalPairsMatched || 0} Pairs
            </div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-[#111622] border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 uppercase">Pair Batches</div>
            <div className="text-sm font-bold font-mono text-white">
              {pairBatches.length} Batches
            </div>
          </div>
        </div>
      </div>

      {/* Per-Batch Same-Day Match-Day Payout Breakdown */}
      {pairBatches.length > 0 && (
        <div className="rounded-2xl bg-[#111622] border border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                <span>My Pair Batches (100% Same-Day Match-Day Payout)</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Each day&apos;s newly matched pairs share only that day&apos;s 50% new business pool and receive 100% payout on that same day.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-400">
              Total Credited: ${Number(binaryStatus?.totalBinaryEarned || 0).toFixed(2)}
            </span>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0b0e14] border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
                  <th className="py-2 px-3">Match Date</th>
                  <th className="py-2 px-3">My Pairs</th>
                  <th className="py-2 px-3">Match-Day 50% Pool ÷ New Pairs</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3 text-right">Same-Day Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {pairBatches.map((batch) => (
                  <tr key={batch.batchId || batch._id} className="hover:bg-slate-900/50 transition">
                    <td className="py-2 px-3 font-mono text-slate-200">
                      {batch.poolDate || (batch.matchDate ? new Date(batch.matchDate).toLocaleDateString() : "—")}
                    </td>
                    <td className="py-2 px-3 font-mono font-bold text-cyan-300">
                      {batch.pairsCount} Pairs
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-300">
                      ${Number(batch.todayCompanyPool || 0).toFixed(2)} ÷ {batch.companyNewPairsOnDate || 0} New Pairs = ${Number(batch.poolPerPairTotal || 0).toFixed(4)}/p
                    </td>
                    <td className="py-2 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${
                          batch.status === "COMPLETED"
                            ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                            : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                        }`}
                      >
                        {batch.status === "COMPLETED" ? "Paid (Same-Day)" : "Pending Today"}
                      </span>
                    </td>
                    <td className="py-2 px-3 font-mono font-bold text-right text-emerald-400">
                      ${Number(batch.lockedTotalPayout || 0).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Left / Right Binary Tree Visualization */}
      {binaryTree && (
        <div className="rounded-2xl bg-[#111622] border border-slate-800 p-5 space-y-4 overflow-x-auto">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-cyan-400" />
              <span>Your Binary Tree (Left Team vs Right Team)</span>
            </h3>
            <span className="text-[11px] text-slate-400 font-mono">Depth: 3 Levels</span>
          </div>
          <div className="min-w-[540px] flex justify-center py-2">
            <BinaryTreeNode node={binaryTree} sideLabel="ROOT" />
          </div>
        </div>
      )}

      <DataTable
        title="Binary Matching Income History (Same-Day 50% Pool)"
        columns={columns}
        data={filteredIncomeHistory}
        pageSize={10}
      />
    </div>
  );
};

export default UserMatchingIncomeHistory;
