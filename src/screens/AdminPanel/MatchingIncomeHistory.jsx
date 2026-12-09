import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Layers,
  RefreshCw,
  Search,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";

import DataTable from "../../components/Screen/UserPanel/DataTable";
import { setLoading } from "../../redux/slices/loadingSlice";
import {
  getAdminBinaryPairsOverviewApi,
  getAllMatchingIncomeHistory,
  getIncomeTotalForAdmin,
  reconcileBinaryHistoryAdminApi,
} from "../../api/admin.api";
import { useLocation } from "react-router-dom";
import { isToday } from "../../utils/helper";
import StatCard from "../../components/Screen/UserPanel/StatCard";
import { AuthenticatedAdminRouters } from "../../constants/routes";

const MatchingIncomeHistory = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const data = location?.state;

  const [allMatchingIncomeHistory, setAllMatchingIncomeHistory] = useState([]);
  const [totalIncome, setTotalIncome] = useState({});
  const [pairsOverview, setPairsOverview] = useState({ summary: null, users: [] });
  const [pairFilter, setPairFilter] = useState("ELIGIBLE");
  const [pairSearch, setPairSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("ALL"); // ALL | TODAY | YESTERDAY | CUSTOM
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [pairPage, setPairPage] = useState(1);
  const [pairPageSize, setPairPageSize] = useState(10);
  const [loadingPairs, setLoadingPairs] = useState(false);
  const [reconciling, setReconciling] = useState(false);

  const handleReconcileBinaryHistory = async () => {
    try {
      setReconciling(true);
      const res = await reconcileBinaryHistoryAdminApi();
      if (res?.success) {
        const d = res.data || {};
        toast.success(
          `Reconciled ${d.reconciledUsersCount || 0} users ($${Number(d.totalOldBinary || 0).toFixed(2)} → $${Number(d.totalCorrectedBinary || 0).toFixed(2)})`
        );
        await Promise.all([fetchAllMatchingIncomeHistory(), fetchCardData()]);
      } else {
        toast.error(res?.message || "Failed to reconcile binary history");
      }
    } catch (err) {
      toast.error("Failed to reconcile binary history");
    } finally {
      setReconciling(false);
    }
  };

  const fetchBinaryPairsOverview = useCallback(
    async (opts = {}) => {
      const nextRange = opts.range ?? dateFilter;
      const nextFrom = opts.fromDate ?? fromDate;
      const nextTo = opts.toDate ?? toDate;
      try {
        setLoadingPairs(true);
        const params = { range: nextRange };
        if (nextRange === "CUSTOM" && nextFrom) {
          params.fromDate = nextFrom;
          if (nextTo) params.toDate = nextTo;
        }
        const pairsRes = await getAdminBinaryPairsOverviewApi(params);
        if (pairsRes?.success) {
          setPairsOverview(pairsRes?.data || { summary: null, users: [] });
        }
      } catch (err) {
        toast.error("Failed to fetch Binary Pairs overview");
      } finally {
        setLoadingPairs(false);
      }
    },
    [dateFilter, fromDate, toDate]
  );

  const fetchAllMatchingIncomeHistory = async () => {
    try {
      dispatch(setLoading(true));
      const [historyRes] = await Promise.all([
        getAllMatchingIncomeHistory(),
        fetchBinaryPairsOverview({ range: dateFilter, fromDate, toDate }),
      ]);

      if (historyRes?.success) {
        setAllMatchingIncomeHistory(historyRes?.data?.history || []);
      } else {
        toast.error(historyRes?.message || "Something went wrong");
        setAllMatchingIncomeHistory([]);
      }
    } catch (err) {
      toast.error("Failed to fetch Matching Income history");
      setAllMatchingIncomeHistory([]);
    } finally {
      dispatch(setLoading(false));
    }
  };

  useEffect(() => {
    fetchAllMatchingIncomeHistory();
  }, []);

  const handleDatePresetChange = (preset) => {
    setDateFilter(preset);
    setPairPage(1);
    if (preset !== "CUSTOM") {
      setFromDate("");
      setToDate("");
      fetchBinaryPairsOverview({ range: preset, fromDate: "", toDate: "" });
    } else if (fromDate) {
      fetchBinaryPairsOverview({ range: "CUSTOM", fromDate, toDate });
    }
  };

  const handleApplyCustomDates = (nextFrom = fromDate, nextTo = toDate) => {
    if (!nextFrom) {
      toast.warning("Select From Date (fdate) first");
      return;
    }
    setDateFilter("CUSTOM");
    setPairPage(1);
    fetchBinaryPairsOverview({ range: "CUSTOM", fromDate: nextFrom, toDate: nextTo || nextFrom });
  };

  const binarySummary = pairsOverview?.summary || {};
  const isPeriodFiltered = Boolean(binarySummary?.isDateFiltered);
  const binaryUsers = Array.isArray(pairsOverview?.users) ? pairsOverview.users : [];
  const eligibleUsersOnly = useMemo(
    () =>
      binaryUsers.filter((u) =>
        isPeriodFiltered
          ? Number(u.periodPairs || 0) > 0 || Number(u.periodBinaryEarned || 0) > 0
          : Number(u.totalPairsMatched || 0) > 0 || Number(u.eligiblePairs || 0) > 0 || Number(u.pendingPairs || 0) > 0
      ),
    [binaryUsers, isPeriodFiltered]
  );

  const displayedBinaryUsers = useMemo(() => {
    const base = pairFilter === "ELIGIBLE" ? eligibleUsersOnly : binaryUsers;
    const q = pairSearch.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (u) =>
        String(u.username || "").toLowerCase().includes(q) ||
        String(u.id || "").toLowerCase().includes(q) ||
        String(u.email || "").toLowerCase().includes(q)
    );
  }, [binaryUsers, eligibleUsersOnly, pairFilter, pairSearch]);

  const totalPairPages = Math.max(1, Math.ceil(displayedBinaryUsers.length / pairPageSize));
  const safePairPage = Math.min(pairPage, totalPairPages);
  const paginatedBinaryUsers = useMemo(() => {
    const startIdx = (safePairPage - 1) * pairPageSize;
    return displayedBinaryUsers.slice(startIdx, startIdx + pairPageSize);
  }, [displayedBinaryUsers, safePairPage, pairPageSize]);

  const displayedEligiblePairsSum = useMemo(
    () =>
      displayedBinaryUsers.reduce(
        (sum, u) =>
          sum +
          Number(
            (isPeriodFiltered
              ? u.periodPairs
              : Number(u.totalPairsMatched || 0) + Number(u.pendingPairs || 0)) || 0
          ),
        0
      ),
    [displayedBinaryUsers, isPeriodFiltered]
  );

  const filteredIncomeHistory =
    data === "today"
      ? allMatchingIncomeHistory.filter((item) =>
          isToday(new Date(item.createdAt))
        )
      : allMatchingIncomeHistory;

  const columns = [
    {
      header: "S/N",
      accessor: "_id",
      cell: (_, rowIndex) => (
        <span className="font-medium text-white">{rowIndex + 1}</span>
      ),
    },
    {
      header: "Transaction ID",
      accessor: "id",
      cell: (row) => <span className="font-medium text-white">{row?.id}</span>,
    },
    {
      header: "User",
      accessor: "user.username",
      cell: (row) => (
        <div className="flex flex-col">
          <span className="font-medium text-white">{row?.user?.username || "—"}</span>
          <span className="text-[11px] font-mono text-cyan-300">{row?.user?.id || "—"}</span>
        </div>
      ),
    },
    {
      header: "Matched Volume",
      accessor: "amount",
      cell: (row) => (
        <span className="font-medium text-white text-nowrap">
          $ {Number(row?.amount || 0).toFixed(2)}
        </span>
      ),
    },
    {
      header: "Matching Income",
      accessor: "income",
      cell: (row) => (
        <span className="font-semibold text-emerald-400 text-nowrap">
          $ {Number(row?.income || 0).toFixed(2)}
        </span>
      ),
    },
    {
      header: "Match Date",
      accessor: "poolDate",
      cell: (row) => {
        const batchDt =
          row?.poolDate ||
          String(row?.remark || "").match(/Batch\s+(\d{4}-\d{2}-\d{2})/i)?.[1] ||
          String(row?.remark || "").match(/\((\d{4}-\d{2}-\d{2})\)/i)?.[1] ||
          "—";
        const pairsCount = row?.amount ? Math.round(Number(row.amount) / 25) : 0;
        return (
          <div className="flex flex-col text-xs">
            <span className="font-mono font-semibold text-amber-300">{batchDt}</span>
            <span className="text-[10px] text-slate-400">
              {pairsCount} Pairs • 100% Same-Day
            </span>
          </div>
        );
      },
    },
    {
      header: "Remark",
      accessor: "remark",
      cell: (row) => (
        <span className="text-[11px] text-slate-300 max-w-xs block leading-snug">
          {row?.remark || "—"}
        </span>
      ),
    },
    {
      header: "Status",
      accessor: "status",
      cell: (row) => (
        <span
          className={`font-medium ${
            row?.status === "Completed" ? "text-green-500" : "text-yellow-400"
          }`}
        >
          {row?.status}
        </span>
      ),
    },
    {
      header: "Created At",
      accessor: "createdAt",
      cell: (row) => (
        <span className="text-slate-300">
          {new Date(row?.createdAt).toLocaleString()}
        </span>
      ),
      searchValue: (row) => {
        return new Date(row?.createdAt)?.toLocaleDateString();
      },
    },
  ];

  const computedMatchingFromList = allMatchingIncomeHistory.reduce(
    (sum, item) => sum + Number(item?.income || 0),
    0
  );

  const cardData = [
    {
      title: "Total Income",
      value: `$ ${Number(totalIncome?.totalIncome ?? 0).toFixed(2)}`,
      icon: "https://img.icons8.com/3d-fluency/94/stack-of-coins.png",
      path: AuthenticatedAdminRouters.INCOME_HISTORY,
    },
    {
      title: "Total Node Wonder",
      value: `$ ${Number(totalIncome?.totalNodeWonder ?? totalIncome?.currentIncome ?? 0).toFixed(2)}`,
      icon: "https://img.icons8.com/3d-fluency/94/receive-cash.png",
      path: AuthenticatedAdminRouters.ADMIN_NODE_WONDER_INCOME,
    },
    {
      title: "Total Level Income",
      value: `$ ${Number(totalIncome?.totalLevel ?? totalIncome?.levelIncomeTotal ?? 0).toFixed(2)}`,
      icon: "https://cdn-icons-png.flaticon.com/512/10102/10102408.png",
      path: AuthenticatedAdminRouters.LEVEL_INCOME_HISTORY,
    },
    {
      title: "Total Community & Bonanza",
      value: `$ ${Number(totalIncome?.totalCommunity ?? totalIncome?.globalAchieverIncomeTotal ?? 0).toFixed(2)}`,
      icon: "https://img.icons8.com/3d-fluency/94/medal.png",
      path: AuthenticatedAdminRouters.GLOBAL_ACHIEVERS,
    },
    {
      title: "Total Matching Income",
      value: `$ ${Number(totalIncome?.totalMatching ?? totalIncome?.matchingIncomeTotal ?? computedMatchingFromList).toFixed(2)}`,
      icon: "https://img.icons8.com/3d-fluency/94/candle-sticks.png",
      path: AuthenticatedAdminRouters.MATCHING_INCOME_HISTORY,
    },
    {
      title: "Total Node Wonder Referral",
      value: `$ ${Number(totalIncome?.totalNodeWonderReferral ?? totalIncome?.referralIncomeTotal ?? 0).toFixed(2)}`,
      icon: "https://img.icons8.com/3d-fluency/94/group.png",
      path: AuthenticatedAdminRouters.ADMIN_NODE_WONDER_REFERRAL,
    },
  ];

  const fetchCardData = async (page = 1) => {
    try {
      dispatch(setLoading(true));
      const response = await getIncomeTotalForAdmin();
      if (response?.success) {
        setTotalIncome(response || {});
      } else {
        toast.error(response?.message || "Something went wrong");
        setTotalIncome({});
      }
    } catch (err) {
      toast.error("Failed to fetch income history");
    } finally {
      dispatch(setLoading(false));
    }
  };

  useEffect(() => {
    fetchCardData();
  }, []);

  return (
    <div className="space-y-5 mt-5">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cardData.map((item) => (
          <StatCard
            key={item.title}
            title={item.title}
            value={item.value}
            iconImage={item.icon}
            change={item.change}
            changeType={item.changeType}
            path={item.path}
          />
        ))}
      </div>

      {/* Company Eligible Pairs & User-by-User Binary Pair Breakdown */}
      <div className="rounded-2xl bg-[#111622] border border-cyan-500/25 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-5 h-5 text-cyan-400" />
              <span>Company Binary Eligible Pairs — User-Wise Breakdown</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Each $25 activation propagates up the binary tree across multiple levels. Each day&apos;s 50% new-business pool is divided across that day&apos;s new matched pairs and paid 100% on the same day.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleReconcileBinaryHistory}
              disabled={reconciling}
              className="px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 hover:bg-amber-500/25 text-xs font-semibold text-amber-300 flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{reconciling ? "Reconciling..." : "Reconcile Past Payouts"}</span>
            </button>
            <button
              onClick={() => {
                fetchAllMatchingIncomeHistory();
                fetchCardData();
              }}
              className="self-start lg:self-auto px-3 py-2 rounded-xl bg-[#0b0e14] border border-slate-700 hover:border-cyan-400 text-xs font-semibold text-cyan-300 flex items-center gap-1.5 cursor-pointer transition"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh Pairs</span>
            </button>
          </div>
        </div>

        {/* 4 Summary Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#0b0e14] border border-purple-500/30 p-3.5">
            <div className="text-[11px] text-purple-300 font-semibold flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              <span>
                {isPeriodFiltered
                  ? `Pairs Matched (${binarySummary.startIstDate}${
                      binarySummary.endIstDate && binarySummary.endIstDate !== binarySummary.startIstDate
                        ? ` → ${binarySummary.endIstDate}`
                        : ""
                    })`
                  : "Total Matched & Pending Pairs"}
              </span>
            </div>
            <div className="text-xl font-bold font-mono text-white mt-1">
              {(isPeriodFiltered
                ? binarySummary.periodMatchedPairs
                : Number(binarySummary.companyTotalPairsMatched || 0) + Number(binarySummary.companyPendingPairs || 0)) || 0} Pairs
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {isPeriodFiltered ? (
                <>
                  System Pending Today:{" "}
                  <span className="text-purple-300 font-semibold">{binarySummary.companyEligiblePairs || 0} Pairs</span>
                </>
              ) : (
                <>
                  Settled (Paid): <span className="text-emerald-400 font-semibold">{binarySummary.companyTotalPairsMatched || 0}</span> • Pending Today:{" "}
                  <span className="text-amber-300 font-semibold">{binarySummary.companyPendingPairs || 0}</span>
                </>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-[#0b0e14] border border-cyan-500/30 p-3.5">
            <div className="text-[11px] text-cyan-300 font-semibold flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              <span>{isPeriodFiltered ? "Period Achievers" : "Pair Achievers (Multi-Level)"}</span>
            </div>
            <div className="text-xl font-bold font-mono text-white mt-1">
              {(isPeriodFiltered ? binarySummary.periodAchieversCount : binarySummary.companyPairHoldersCount) || 0} Users
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Active System Achievers:{" "}
              <span className="text-white font-semibold">{binarySummary.companyPairHoldersCount || 0}</span> / {binarySummary.totalUsersCount || 0} users
            </div>
          </div>

          <div className="rounded-xl bg-[#0b0e14] border border-emerald-500/30 p-3.5">
            <div className="text-[11px] text-emerald-300 font-semibold flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>{isPeriodFiltered ? "Period 50% Binary Pool" : "50% Daily Binary Pool"}</span>
            </div>
            <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
              ${Number((isPeriodFiltered ? binarySummary.periodBinaryPool : binarySummary.todayBinaryPool) || 0).toFixed(2)}{" "}
              <span className="text-xs font-normal text-slate-400">
                ({(isPeriodFiltered ? binarySummary.periodActiveIdsCount : binarySummary.todayActiveIdsCount) || 0} IDs)
              </span>
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              {isPeriodFiltered ? (
                <>
                  Period Payout:{" "}
                  <span className="text-emerald-300 font-semibold">
                    ${Number(binarySummary.periodBinaryEarnedTotal || 0).toFixed(2)}
                  </span>
                </>
              ) : Number(binarySummary.todayActiveIdsCount || 0) === 0 && binarySummary.refPoolDate ? (
                `Last (${binarySummary.refPoolDate}): ${binarySummary.refActiveIdsCount} IDs → $${Number(binarySummary.refBinaryPool || 0).toFixed(2)} ($${Number(binarySummary.refPoolAllocationPerPair || binarySummary.refDailyPerPairRate || 0).toFixed(4)}/pair)`
              ) : (
                `Rate: $${Number(binarySummary.poolAllocationPerPair || binarySummary.dailyPerPairRate || 0).toFixed(4)} / pair (Same-Day)`
              )}
            </div>
          </div>

          <div className="rounded-xl bg-[#0b0e14] border border-amber-500/30 p-3.5">
            <div className="text-[11px] text-amber-300 font-semibold flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5" />
              <span>Lifetime Matched Volume</span>
            </div>
            <div className="text-xl font-bold font-mono text-white mt-1">
              {binarySummary.companyTotalPairsMatched || 0} Pairs
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Total Earned: <span className="text-emerald-400 font-semibold">${Number(binarySummary.companyTotalBinaryEarned || 0).toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Binary Remaining Withdrawable vs Withdrawn & Pending Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#0b0e14] border border-cyan-500/25 p-3">
            <div className="text-[10px] uppercase tracking-wider text-cyan-300 font-semibold">
              Remaining Binary (User Wallets)
            </div>
            <div className="text-lg font-bold font-mono text-white mt-0.5">
              ${Number(totalIncome?.binaryRemainingWithdrawable ?? 0).toFixed(2)}
            </div>
            <div className="text-[10px] text-slate-400">Ready to withdraw by users</div>
          </div>
          <div className="rounded-xl bg-[#0b0e14] border border-emerald-500/25 p-3">
            <div className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">
              Direct Binary Withdrawn (Paid)
            </div>
            <div className="text-lg font-bold font-mono text-emerald-400 mt-0.5">
              ${Number(totalIncome?.binaryWithdrawnCompleted ?? 0).toFixed(2)}
            </div>
            <div className="text-[10px] text-slate-400">Completed Binary withdrawals</div>
          </div>
          <div className="rounded-xl bg-[#0b0e14] border border-amber-500/25 p-3">
            <div className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
              Binary Pending Withdrawals
            </div>
            <div className="text-lg font-bold font-mono text-amber-300 mt-0.5">
              ${Number(totalIncome?.binaryPendingWithdrawal ?? 0).toFixed(2)}
            </div>
            <div className="text-[10px] text-slate-400">
              {Number(totalIncome?.binaryPendingCount ?? 0)} pending request(s)
            </div>
          </div>
          <div className="rounded-xl bg-[#0b0e14] border border-purple-500/25 p-3">
            <div className="text-[10px] uppercase tracking-wider text-purple-300 font-semibold">
              Binary Spent / General Withdraw
            </div>
            <div className="text-lg font-bold font-mono text-purple-300 mt-0.5">
              ${Number(totalIncome?.binaryUtilizedTotal ?? 0).toFixed(2)}
            </div>
            <div className="text-[10px] text-slate-400">Used from combined Income wallet</div>
          </div>
        </div>

        {/* Date Filter (All / Today / Yesterday / From-To Date) */}
        <div className="rounded-xl bg-[#0b0e14] border border-slate-800 p-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold flex items-center gap-1.5 mr-1">
              <Calendar className="w-3.5 h-3.5 text-cyan-400" />
              <span>Date Filter (IST):</span>
            </span>
            {[
              { key: "ALL", label: "All Matched & Pending" },
              { key: "TODAY", label: `Today (${binarySummary.todayIstDate || "IST"})` },
              { key: "YESTERDAY", label: `Yesterday (${binarySummary.yesterdayIstDate || "IST"})` },
            ].map((btn) => (
              <button
                key={btn.key}
                onClick={() => handleDatePresetChange(btn.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                  dateFilter === btn.key
                    ? "bg-emerald-500 text-slate-950"
                    : "bg-[#111622] text-slate-300 border border-slate-800 hover:border-slate-700"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <label className="text-[11px] text-slate-400">From:</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                const v = e.target.value;
                setFromDate(v);
                if (v) {
                  setDateFilter("CUSTOM");
                  setPairPage(1);
                  fetchBinaryPairsOverview({ range: "CUSTOM", fromDate: v, toDate: toDate || v });
                } else {
                  handleDatePresetChange("ALL");
                }
              }}
              className="px-2.5 py-1 rounded-lg bg-[#111622] border border-slate-800 focus:border-cyan-500 outline-none text-xs text-white"
            />
            <label className="text-[11px] text-slate-400">To:</label>
            <input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(e) => {
                const v = e.target.value;
                setToDate(v);
                if (fromDate && v) {
                  setDateFilter("CUSTOM");
                  setPairPage(1);
                  fetchBinaryPairsOverview({ range: "CUSTOM", fromDate, toDate: v });
                }
              }}
              className="px-2.5 py-1 rounded-lg bg-[#111622] border border-slate-800 focus:border-cyan-500 outline-none text-xs text-white"
            />
            <button
              onClick={() => handleApplyCustomDates()}
              className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer transition"
            >
              Apply Date
            </button>
            {dateFilter !== "ALL" && (
              <button
                onClick={() => handleDatePresetChange("ALL")}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs cursor-pointer transition"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => {
                setPairFilter("ELIGIBLE");
                setPairPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                pairFilter === "ELIGIBLE"
                  ? "bg-cyan-500 text-slate-950"
                  : "bg-[#0b0e14] text-slate-300 border border-slate-800 hover:border-slate-700"
              }`}
            >
              {isPeriodFiltered
                ? `Matched / Paid in Period (${eligibleUsersOnly.length} Users • ${binarySummary.periodMatchedPairs || 0} Pairs)`
                : `Matched & Pending (${eligibleUsersOnly.length} Users • ${Number(binarySummary.companyTotalPairsMatched || 0) + Number(binarySummary.companyPendingPairs || 0)} Pairs)`}
            </button>
            <button
              onClick={() => {
                setPairFilter("ALL");
                setPairPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                pairFilter === "ALL"
                  ? "bg-cyan-500 text-slate-950"
                  : "bg-[#0b0e14] text-slate-300 border border-slate-800 hover:border-slate-700"
              }`}
            >
              {isPeriodFiltered ? `All Period Records (${binaryUsers.length})` : `All Binary Activity (${binaryUsers.length})`}
            </button>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              value={pairPageSize}
              onChange={(e) => {
                setPairPageSize(Number(e.target.value));
                setPairPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[#0b0e14] border border-slate-800 text-xs text-slate-200 outline-none"
            >
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
            </select>

            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pairSearch}
                onChange={(e) => {
                  setPairSearch(e.target.value);
                  setPairPage(1);
                }}
                placeholder="Search username or ID..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#0b0e14] border border-slate-800 focus:border-cyan-500 outline-none text-xs text-white placeholder:text-slate-500"
              />
            </div>
          </div>
        </div>

        {/* User-Wise Binary Pairs Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#0b0e14] border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2.5 px-3">#</th>
                <th className="py-2.5 px-3">User / ID</th>
                <th className="py-2.5 px-3">
                  {isPeriodFiltered ? "Period Matched Pairs" : "Matched & Pending Pairs"}
                </th>
                <th className="py-2.5 px-3">
                  {isPeriodFiltered ? "Period Batches" : "Same-Day Batches Breakdown"}
                </th>
                <th className="py-2.5 px-3">Carry L / R ($)</th>
                <th className="py-2.5 px-3">All-Time Matched</th>
                <th className="py-2.5 px-3 text-right">
                  {isPeriodFiltered ? "Period Earned ($)" : "Binary Earned ($)"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loadingPairs ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-cyan-300">
                    Loading user-wise binary pairs...
                  </td>
                </tr>
              ) : paginatedBinaryUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-400">
                    No users match the selected date or binary filter.
                  </td>
                </tr>
              ) : (
                paginatedBinaryUsers.map((u, idx) => {
                  const rowPairs = isPeriodFiltered
                    ? Number(u.periodPairs || 0)
                    : Number(u.totalPairsMatched || 0) + Number(u.pendingPairs || 0);
                  const rowEarned = isPeriodFiltered
                    ? Number(u.periodBinaryEarned || 0)
                    : Number(u.totalBinaryEarned || 0);
                  const serialNo = (safePairPage - 1) * pairPageSize + idx + 1;

                  return (
                    <tr key={u._id || u.id} className="hover:bg-slate-900/50 transition">
                      <td className="py-2.5 px-3 font-mono text-slate-400">{serialNo}</td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-semibold text-white">{u.username || "—"}</span>
                          {u.isAdminLeader && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[10px] text-amber-300 font-semibold">
                              Admin Leader
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-cyan-300">{u.id}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 font-mono font-bold text-purple-200">
                          {rowPairs} {rowPairs === 1 ? "Pair" : "Pairs"}
                        </span>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Batch: {u.activeBatchPairs} • Pending: {u.pendingPairs}
                          {isPeriodFiltered && (
                            <span className="text-slate-500"> • Total Active: {u.eligiblePairs}</span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        {Array.isArray(u.activeBatches) && u.activeBatches.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {u.activeBatches.map((batch) => (
                              <span
                                key={batch.batchId}
                                className="px-2 py-0.5 rounded bg-[#0b0e14] border border-slate-700 text-[10px] font-mono text-slate-200"
                              >
                                {batch.pairsCount}p ({batch.poolDate || (batch.matchDate ? new Date(batch.matchDate).toLocaleDateString() : "—")} • {batch.status === "COMPLETED" ? "Paid" : "Pending"})
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-500 text-[11px]">
                            {isPeriodFiltered ? "No new pairs matched on date" : "No active batches"}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-300">
                        <div>
                          L: <span className="text-cyan-300">${u.availableLeft}</span> | R:{" "}
                          <span className="text-amber-300">${u.availableRight}</span>
                        </div>
                        {(u.digitalPowerLeft > 0 || u.digitalPowerRight > 0) && (
                          <div className="text-[10px] text-amber-300 mt-0.5">
                            Power L: ${u.digitalPowerLeft} | R: ${u.digitalPowerRight}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-300">
                        {u.totalPairsMatched} Pairs{" "}
                        <span className="text-slate-500">(${u.matchedVolume})</span>
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-right text-emerald-400">
                        <div>${rowEarned.toFixed(2)}</div>
                        {isPeriodFiltered && (
                          <div className="text-[10px] font-normal text-slate-400">
                            All-time: ${Number(u.totalBinaryEarned || 0).toFixed(2)}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
            {displayedBinaryUsers.length > 0 && (
              <tfoot>
                <tr className="bg-[#0b0e14] border-t border-slate-700 font-bold text-xs">
                  <td colSpan={2} className="py-2.5 px-3 text-slate-300">
                    Filtered Total ({displayedBinaryUsers.length} Users)
                  </td>
                  <td className="py-2.5 px-3 font-mono text-purple-300">
                    {displayedEligiblePairsSum} {isPeriodFiltered ? "Period Pairs" : "Eligible Pairs"}
                  </td>
                  <td colSpan={4} className="py-2.5 px-3 text-right font-mono text-slate-400">
                    Total Co. Matched + Pending:{" "}
                    {Number(binarySummary.companyTotalPairsMatched || 0) + Number(binarySummary.companyPendingPairs || 0)} Pairs
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Pagination Controls */}
        {displayedBinaryUsers.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-slate-400">
            <div>
              Showing{" "}
              <span className="text-white font-semibold">
                {(safePairPage - 1) * pairPageSize + 1}
              </span>
              –
              <span className="text-white font-semibold">
                {Math.min(safePairPage * pairPageSize, displayedBinaryUsers.length)}
              </span>{" "}
              of <span className="text-white font-semibold">{displayedBinaryUsers.length}</span> users
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => setPairPage((p) => Math.max(1, p - 1))}
                disabled={safePairPage <= 1}
                className="px-2.5 py-1 rounded-lg bg-[#0b0e14] border border-slate-800 text-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>

              {Array.from({ length: totalPairPages }, (_, i) => i + 1)
                .filter(
                  (p) =>
                    p === 1 ||
                    p === totalPairPages ||
                    Math.abs(p - safePairPage) <= 1
                )
                .reduce((acc, p, idx, arr) => {
                  if (idx > 0 && p - arr[idx - 1] > 1) acc.push("ellipsis-" + p);
                  acc.push(p);
                  return acc;
                }, [])
                .map((item) =>
                  typeof item === "string" ? (
                    <span key={item} className="px-1.5 text-slate-500">
                      ...
                    </span>
                  ) : (
                    <button
                      key={item}
                      onClick={() => setPairPage(item)}
                      className={`px-2.5 py-1 rounded-lg font-mono cursor-pointer transition ${
                        safePairPage === item
                          ? "bg-cyan-500 text-slate-950 font-bold"
                          : "bg-[#0b0e14] border border-slate-800 text-slate-300 hover:border-slate-700"
                      }`}
                    >
                      {item}
                    </button>
                  )
                )}

              <button
                onClick={() => setPairPage((p) => Math.min(totalPairPages, p + 1))}
                disabled={safePairPage >= totalPairPages}
                className="px-2.5 py-1 rounded-lg bg-[#0b0e14] border border-slate-800 text-slate-200 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed flex items-center gap-1"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <DataTable
        title="Matching Income History"
        columns={columns}
        data={filteredIncomeHistory}
        pageSize={10}
      />
    </div>
  );
};

export default MatchingIncomeHistory;
