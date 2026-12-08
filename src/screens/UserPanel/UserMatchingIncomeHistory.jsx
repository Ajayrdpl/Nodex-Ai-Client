import React, { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useLocation } from "react-router-dom";
import { Copy, Check, GitBranch, Users, Clock, Layers, Calendar, Calculator, TrendingUp } from "lucide-react";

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

  const [scheduleFilter, setScheduleFilter] = useState("ALL");
  const [schedulePage, setSchedulePage] = useState(1);
  const schedulePageSize = 10;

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
      title: "My Eligible Pairs (100-Day)",
      value: `${binaryStatus?.myTotalPairs ?? binaryStatus?.activePairsCount ?? 0} Pairs`,
      icon: "https://img.icons8.com/3d-fluency/94/process.png",
      path: AuthenticatedUserRouters.MATCHING_INCOME_HISTORY,
    },
  ];

  const pairBatches = Array.isArray(binaryStatus?.pairBatches) ? binaryStatus.pairBatches : [];
  const fullSchedule = Array.isArray(binaryStatus?.schedule100Days)
    ? binaryStatus.schedule100Days
    : [];

  const filteredSchedule = fullSchedule.filter((row) => {
    if (scheduleFilter === "PAID") return row.status === "PAID";
    if (scheduleFilter === "UPCOMING") return row.status !== "PAID";
    return true;
  });

  const totalSchedulePages = Math.max(1, Math.ceil(filteredSchedule.length / schedulePageSize));
  const safeSchedulePage = Math.min(schedulePage, totalSchedulePages);
  const paginatedSchedule = filteredSchedule.slice(
    (safeSchedulePage - 1) * schedulePageSize,
    safeSchedulePage * schedulePageSize
  );

  const myPairs = Number(binaryStatus?.myTotalPairs ?? binaryStatus?.activePairsCount ?? 0);
  const companyPairs = Number(binaryStatus?.companyEligiblePairs || 0);
  const companyNewPairsToday = Number(binaryStatus?.companyNewPairsToday ?? binaryStatus?.companyPendingPairs ?? 0);
  const companyPairHolders = Number(binaryStatus?.companyPairHoldersCount || 0);
  const todayIds = Number(binaryStatus?.todayActiveIdsCount || 0);
  const totalCompanyIds = Number(binaryStatus?.totalCompanyActiveIds || 0);
  const todayPoolVol = Number(binaryStatus?.todayPoolVolume || 0);
  const todayPool50 = Number(binaryStatus?.todayBinaryPool || 0);
  const poolPerPair = Number(binaryStatus?.poolAllocationPerPair || 0);
  const dailyRatePerPair = Number(binaryStatus?.dailyPerPairRate || 0);
  const lockedActiveDailyPayout = Number(binaryStatus?.lockedActiveDailyPayout || 0);
  const refPoolDate = binaryStatus?.refPoolDate || "";
  const refIds = Number(binaryStatus?.refActiveIdsCount || 0);
  const refNewPairsCount = Number(binaryStatus?.refNewPairsCount || 0);
  const refPoolVol = Number(binaryStatus?.refPoolVolume || 0);
  const refPool50 = Number(binaryStatus?.refBinaryPool || 0);
  const refPoolPerPair = Number(binaryStatus?.refPoolAllocationPerPair || 0);
  const refDailyRate = Number(binaryStatus?.refDailyPerPairRate || 0);
  const estTodayPayout = Number(binaryStatus?.estimatedTodayPayout || 0);
  const estTomorrowPayout = Number(binaryStatus?.estimatedTomorrowPayout || 0);
  const est100DayTotal = Number(binaryStatus?.estimated100DayTotal || 0);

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

      {/* Company-Wide 50% Binary Pool & 100-Day Per-Pair Calculation */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl bg-[#111622] border border-cyan-500/25 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-cyan-300 font-semibold">
            <Clock className="w-4 h-4" />
            <span>My Total Pairs (1:1)</span>
          </div>
          <div className="text-xl font-bold font-mono text-white">
            {myPairs} Pairs <span className="text-xs text-slate-400">(${myPairs * 25})</span>
          </div>
          <p className="text-[11px] text-slate-400">
            Active: <span className="text-emerald-400 font-semibold">{binaryStatus?.activePairsCount || 0}</span> • Pending Today:{" "}
            <span className="text-amber-300 font-semibold">{binaryStatus?.potentialMatchingPairs || 0}</span> • Matched Total: {binaryStatus?.totalPairsMatched || 0}
          </p>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-purple-500/25 p-4 space-y-1.5">
          <div className="flex items-center gap-2 text-xs text-purple-300 font-semibold">
            <Users className="w-4 h-4" />
            <span>Company Total Eligible Pairs</span>
          </div>
          <div className="text-xl font-bold font-mono text-white">
            {companyPairs} Pairs{" "}
            {companyPairHolders > 0 && (
              <span className="text-xs font-normal text-purple-300">
                ({companyPairHolders} Achievers)
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400">
            Batches: <span className="text-purple-300 font-semibold">{binaryStatus?.companyActiveBatchPairs || 0}</span> • Pending Today:{" "}
            <span className="text-amber-300 font-semibold">{binaryStatus?.companyPendingPairs || 0}</span> • Multi-level upline pairs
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
            <span>Today &amp; Tomorrow Payout</span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Today (Est.)</div>
              <div className="text-lg font-bold font-mono text-emerald-400">${estTodayPayout.toFixed(2)}</div>
            </div>
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Tomorrow (Est.)</div>
              <div className="text-lg font-bold font-mono text-cyan-300">${estTomorrowPayout.toFixed(2)}</div>
            </div>
          </div>
          <p className="text-[11px] text-slate-400">
            Locked Active Daily: <span className="text-emerald-300 font-mono">${lockedActiveDailyPayout.toFixed(2)}/day</span> (100 days per batch)
          </p>
        </div>
      </div>

      {/* Formula Breakdown Banner */}
      <div className="rounded-2xl bg-[#0e1420] border border-cyan-500/20 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-cyan-300 uppercase tracking-wider">
            <Calculator className="w-4 h-4" />
            <span>Per-Day New Business Pool (50%) → New Pairs Only → 100-Day Locked Payout</span>
          </div>
          <p className="text-xs text-slate-300 font-mono leading-relaxed">
            Today Pool: ({todayIds} IDs × $25 = ${todayPoolVol}) × 50% = <span className="text-emerald-400 font-bold">${todayPool50.toFixed(2)}</span> ÷{" "}
            <span className="text-purple-300 font-bold">{companyNewPairsToday} New Pairs Today</span> ={" "}
            <span className="text-amber-300 font-bold">${poolPerPair.toFixed(4)}/pair</span> ÷ 100 Days ={" "}
            <span className="text-cyan-300 font-bold">${dailyRatePerPair.toFixed(4)}/day/pair</span>
          </p>
          {todayIds === 0 && refIds > 0 && (
            <p className="text-[11px] text-amber-300/90 font-mono">
              Latest Closed Pool ({refPoolDate}): ({refIds} IDs × $25 = ${refPoolVol}) × 50% = ${refPool50.toFixed(2)} ÷ {refNewPairsCount || companyPairs} New Pairs = ${refPoolPerPair.toFixed(4)}/pair ÷ 100d = ${refDailyRate.toFixed(4)}/day/pair
            </p>
          )}
          <p className="text-[11px] text-slate-400">
            Old matched pairs keep their locked 100-day daily rate (<span className="text-emerald-400 font-semibold">${lockedActiveDailyPayout.toFixed(2)}/day</span>) and do not dilute new business pools • Remaining 100-Day Value:{" "}
            <span className="text-white font-semibold">${est100DayTotal.toFixed(2)}</span>
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="px-3 py-2 rounded-xl bg-[#111622] border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 uppercase">Paid Days</div>
            <div className="text-sm font-bold font-mono text-emerald-400">
              {binaryStatus?.paidDaysCount || 0} / 100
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

      {/* Per-Batch 100-Day Locked Payout Breakdown */}
      {pairBatches.length > 0 && (
        <div className="rounded-2xl bg-[#111622] border border-slate-800 p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                <span>My Pair Batches (100-Day Locked Match-Day Rates)</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Each day&apos;s newly matched pairs share only that day&apos;s 50% new business pool and lock their daily rate for 100 days.
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-400">
              Total Daily Locked: ${lockedActiveDailyPayout.toFixed(2)} / day
            </span>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0b0e14] border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400">
                  <th className="py-2 px-3">Match Date</th>
                  <th className="py-2 px-3">My Pairs</th>
                  <th className="py-2 px-3">Match-Day 50% Pool ÷ New Pairs</th>
                  <th className="py-2 px-3">Daily Rate/Pair</th>
                  <th className="py-2 px-3">Daily Payout</th>
                  <th className="py-2 px-3">Days Paid</th>
                  <th className="py-2 px-3 text-right">100-Day Total</th>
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
                    <td className="py-2 px-3 font-mono text-amber-300">
                      ${Number(batch.dailyPerPairRate || 0).toFixed(4)}/d
                    </td>
                    <td className="py-2 px-3 font-mono font-bold text-emerald-400">
                      ${Number(batch.lockedDailyPayout || 0).toFixed(2)}/day
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-300">
                      {batch.daysPaid || 0} / {batch.maxDays || 100}
                    </td>
                    <td className="py-2 px-3 font-mono font-bold text-right text-white">
                      ${Number(batch.lockedTotalPayout || 0).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 100-Day Day-by-Day Payout Schedule (Today, Tomorrow & 100-Day Projection) */}
      <div className="rounded-2xl bg-[#111622] border border-slate-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-400" />
              <span>100-Day Daily Payout Schedule (Today &amp; Upcoming Day-by-Day)</span>
            </h3>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Nightly 11:58 PM IST payout per matched pair divided equally across 100 days. Future days update daily based on company joinings.
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { key: "ALL", label: `All (${fullSchedule.length})` },
              { key: "PAID", label: `Paid (${binaryStatus?.paidRecordsCount ?? binaryStatus?.paidDaysCount ?? 0})` },
              { key: "UPCOMING", label: "Today & Upcoming" },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => {
                  setScheduleFilter(tab.key);
                  setSchedulePage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                  scheduleFilter === tab.key
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-[#0b0e14] text-slate-300 border border-slate-800 hover:border-slate-700"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {paginatedSchedule.length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-400 bg-[#0b0e14] rounded-xl border border-slate-800/80">
            Match at least 1 Left ($25) + 1 Right ($25) pair to activate your 100-day daily payout schedule.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 px-3">Day</th>
                    <th className="py-2.5 px-3">Date (IST)</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">My Pairs</th>
                    <th className="py-2.5 px-3">Co. Pairs</th>
                    <th className="py-2.5 px-3">50% Pool</th>
                    <th className="py-2.5 px-3">Rate / Pair (÷100)</th>
                    <th className="py-2.5 px-3 text-right">Day Payout</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {paginatedSchedule.map((row) => {
                    const badgeClass =
                      row.status === "PAID"
                        ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
                        : row.status === "TODAY"
                        ? "bg-cyan-500/15 text-cyan-300 border-cyan-500/40"
                        : row.status === "TOMORROW"
                        ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                        : "bg-slate-800/70 text-slate-300 border-slate-700";

                    const statusLabel =
                      row.status === "PAID"
                        ? "Paid"
                        : row.status === "TODAY"
                        ? "Today (11:58 PM)"
                        : row.status === "TOMORROW"
                        ? "Tomorrow (Est.)"
                        : "Projected";

                    return (
                      <tr key={row.rowKey || `${row.status}-${row.day}-${row.poolDate || ""}`} className="hover:bg-slate-900/50 transition">
                        <td className="py-2.5 px-3 font-mono font-bold text-white">
                          <div>Day {row.day}/100</div>
                          {row.status === "PAID" && row.poolDate && (
                            <div className="text-[10px] font-normal text-amber-300">
                              Batch {row.poolDate} (Day {row.batchDay || row.day}/100)
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-slate-300">{row.date}</td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${badgeClass}`}>
                            {statusLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-cyan-300">{row.myPairs}</td>
                        <td className="py-2.5 px-3 font-mono text-purple-300">{row.companyPairs}</td>
                        <td className="py-2.5 px-3 font-mono text-slate-300">
                          ${Number(row.poolAmount || 0).toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-amber-300">
                          ${Number(row.dailyPerPairRate || 0).toFixed(4)}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-right text-emerald-400">
                          ${Number(row.payoutAmount || 0).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalSchedulePages > 1 && (
              <div className="flex items-center justify-between pt-2 text-xs text-slate-400">
                <span>
                  Page {safeSchedulePage} of {totalSchedulePages} ({filteredSchedule.length} days)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={safeSchedulePage <= 1}
                    onClick={() => setSchedulePage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1 rounded-lg bg-[#0b0e14] border border-slate-800 text-slate-300 disabled:opacity-40 cursor-pointer"
                  >
                    Prev
                  </button>
                  <button
                    disabled={safeSchedulePage >= totalSchedulePages}
                    onClick={() => setSchedulePage((p) => Math.min(totalSchedulePages, p + 1))}
                    className="px-3 py-1 rounded-lg bg-[#0b0e14] border border-slate-800 text-slate-300 disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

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
        title="Binary Matching Income History (100 Days Allocation)"
        columns={columns}
        data={filteredIncomeHistory}
        pageSize={10}
      />
    </div>
  );
};

export default UserMatchingIncomeHistory;
