import React, { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { useLocation } from "react-router-dom";
import { Copy, Check, GitBranch, Users, Clock, Layers } from "lucide-react";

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
      icon: "https://img.icons8.com/3d-fluency/94/sales-performance.png",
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
      icon: "https://img.icons8.com/3d-fluency/94/combo-chart.png",
      path: AuthenticatedUserRouters.MATCHING_INCOME_HISTORY,
    },
    {
      title: "Active 100-Day Pairs",
      value: `${binaryStatus?.activePairsCount || 0} Pairs`,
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
              <div className="text-[11px] text-slate-400">Volume</div>
              <div className="text-lg font-bold font-mono text-cyan-300">${binaryStatus?.totalAvailableLeft || 0}</div>
            </div>
          </div>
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
              <div className="text-[11px] text-slate-400">Volume</div>
              <div className="text-lg font-bold font-mono text-amber-300">${binaryStatus?.totalAvailableRight || 0}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Binary Matching Rule & 100-Day Pair Batches */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#111622] border border-slate-800 p-4 space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Layers className="w-4 h-4 text-emerald-400" />
            <span>1:1 Binary Matching (50% Daily)</span>
          </div>
          <div className="text-lg font-bold font-mono text-white">
            Today&apos;s Matching: ${Number(binaryStatus?.todayBinaryPool || 0).toFixed(2)}
          </div>
          <p className="text-[11px] text-slate-400">Low $0.12 – Highest $0.30 • Distributed nightly at 11:58 PM IST for up to 100 days.</p>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-slate-800 p-4 space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Clock className="w-4 h-4 text-cyan-400" />
            <span>Total Pairs Matched</span>
          </div>
          <div className="text-lg font-bold font-mono text-white">
            {binaryStatus?.totalPairsMatched || 0} Pairs (${binaryStatus?.matchedVolume || 0})
          </div>
          <p className="text-[11px] text-slate-400">Unmatched stronger leg volume carries forward automatically.</p>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-slate-800 p-4 space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <GitBranch className="w-4 h-4 text-amber-400" />
            <span>100-Day Pair Batches</span>
          </div>
          <div className="text-lg font-bold font-mono text-white">
            {pairBatches.length} Batches Tracked
          </div>
          <p className="text-[11px] text-slate-400">
            {pairBatches.length > 0
              ? `Latest: ${pairBatches[pairBatches.length - 1].pairsCount} pair(s) — Day ${pairBatches[pairBatches.length - 1].daysPaid || 0}/100`
              : "Match 1 Left + 1 Right ($25 each) to start 100-day payouts."}
          </p>
        </div>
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
