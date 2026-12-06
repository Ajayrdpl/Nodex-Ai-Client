import React, { useEffect, useState, useCallback } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import {
  Gift,
  Trophy,
  Clock,
  CheckCircle2,
  XCircle,
  Calendar,
  RefreshCw,
  Send,
  Sparkles,
} from "lucide-react";

import { setLoading } from "../../redux/slices/loadingSlice";
import DataTable from "../../components/Screen/UserPanel/DataTable";
import StatCard from "../../components/Screen/UserPanel/StatCard";
import {
  getAllUserGlobalAchievers,
  getCommunityPoolStatsApi,
  submitBonanzaClaimApi,
} from "../../api/user.api";
import { AuthenticatedUserRouters } from "../../constants/routes";

const TARGET_TYPE_LABELS = {
  BINARY_PAIRS: "Binary Matched Pairs",
  DIRECT_REFERRALS: "Active Direct Referrals",
  TEAM_BUSINESS: "Team Business ($)",
  NODE_WONDER_DIRECTS: "Node Wonder Directs",
  CUSTOM: "Custom Admin Target",
};

const formatRewardText = (item) => {
  const cash = Number(item?.rewardAmount || 0);
  const label = (item?.rewardLabel || "").trim();
  if (item?.rewardType === "CASH") return `$${cash.toFixed(2)} Cash (Manual)`;
  if (item?.rewardType === "REWARD") return `${label || "Special Gift Reward"} (Manual)`;
  return `$${cash.toFixed(2)}${label ? ` + ${label}` : ""} (Manual)`;
};

const UserGlobalAchievers = () => {
  const dispatch = useDispatch();
  const [campaigns, setCampaigns] = useState([]);
  const [claimsHistory, setClaimsHistory] = useState([]);
  const [summary, setSummary] = useState({
    activeTargetsCount: 0,
    pendingCount: 0,
    approvedCount: 0,
    totalApprovedCash: 0,
  });
  const [poolStats, setPoolStats] = useState({});
  const [refreshing, setRefreshing] = useState(false);
  const [claimingId, setClaimingId] = useState(null);
  const [noteByCampaign, setNoteByCampaign] = useState({});

  const fetchAllData = useCallback(
    async (isManual = false) => {
      try {
        if (isManual) setRefreshing(true);
        else dispatch(setLoading(true));

        const [bonanzaRes, poolRes] = await Promise.allSettled([
          getAllUserGlobalAchievers(),
          getCommunityPoolStatsApi(),
        ]);

        if (bonanzaRes.status === "fulfilled" && bonanzaRes.value?.success) {
          const d = bonanzaRes.value.data || {};
          setCampaigns(Array.isArray(d.campaigns) ? d.campaigns : []);
          setClaimsHistory(Array.isArray(d.history) ? d.history : []);
          setSummary(
            d.summary || {
              activeTargetsCount: 0,
              pendingCount: 0,
              approvedCount: 0,
              totalApprovedCash: 0,
            }
          );
        } else {
          setCampaigns([]);
          setClaimsHistory([]);
        }

        if (poolRes.status === "fulfilled" && poolRes.value?.success) {
          setPoolStats(poolRes.value.data || {});
        }
      } catch (err) {
        console.error("UserGlobalAchievers fetch error:", err);
      } finally {
        dispatch(setLoading(false));
        setRefreshing(false);
      }
    },
    [dispatch]
  );

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

  const handleClaim = async (campaign) => {
    try {
      setClaimingId(campaign._id);
      const res = await submitBonanzaClaimApi({
        campaignId: campaign._id,
        userNote: noteByCampaign[campaign._id] || "",
      });
      if (res?.success) {
        toast.success(
          res.message || "Reward request submitted! Pending Admin approval."
        );
        fetchAllData(true);
      } else {
        toast.error(res?.message || "Failed to submit claim request");
      }
    } catch {
      toast.error("Failed to submit claim request");
    } finally {
      setClaimingId(null);
    }
  };

  const cardData = [
    {
      title: "Approved Bonanza Rewards",
      value: `$ ${Number(summary.totalApprovedCash || 0).toFixed(2)}`,
      iconImage: "https://img.icons8.com/3d-fluency/94/trophy.png",
      subText: `${summary.approvedCount || 0} Manually Approved`,
      path: AuthenticatedUserRouters.GLOBAL_ACHIEVERS,
      highlight: true,
    },
    {
      title: "Pending Approval Requests",
      value: `${summary.pendingCount || 0} Pending`,
      iconImage: "https://img.icons8.com/3d-fluency/94/hourglass.png",
      subText: "Awaiting Admin Manual Release",
      path: AuthenticatedUserRouters.GLOBAL_ACHIEVERS,
    },
    {
      title: "Active Bonanza Targets",
      value: `${campaigns.length} Campaigns`,
      iconImage: "https://img.icons8.com/3d-fluency/94/medal.png",
      subText: "Set by Admin",
      path: AuthenticatedUserRouters.GLOBAL_ACHIEVERS,
    },
    {
      title: "20% Community Pool (Info)",
      value: `$ ${Number(poolStats?.cumulativeCommunityPool ?? 0).toFixed(2)}`,
      iconImage: "https://img.icons8.com/3d-fluency/94/stack-of-coins.png",
      subText: `Today: $${Number(poolStats?.todayCommunityPool ?? 0).toFixed(2)}`,
      path: AuthenticatedUserRouters.GLOBAL_ACHIEVERS,
    },
  ];

  const columns = [
    {
      header: "S/N",
      accessor: "_id",
      cell: (_, rowIndex) => (
        <span className="font-medium text-slate-400">{rowIndex + 1}</span>
      ),
    },
    {
      header: "Bonanza Target",
      accessor: "targetTitle",
      cell: (row) => (
        <div>
          <div className="font-semibold text-white">{row?.targetTitle || row?.reward?.title}</div>
          <div className="text-[11px] text-slate-400 font-mono">
            {TARGET_TYPE_LABELS[row?.targetType] || row?.targetType || "Target"}
          </div>
        </div>
      ),
    },
    {
      header: "Progress",
      accessor: "achievedValue",
      cell: (row) => (
        <span className="font-mono text-cyan-300">
          {row?.achievedValue ?? 0} / {row?.targetValue ?? 0}
        </span>
      ),
    },
    {
      header: "Reward (Manual)",
      accessor: "rewardAmount",
      cell: (row) => (
        <span className="font-semibold text-amber-300">{formatRewardText(row)}</span>
      ),
    },
    {
      header: "Status",
      accessor: "status",
      cell: (row) => {
        const st = row?.status || "Pending";
        const cls =
          st === "Approved"
            ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
            : st === "Rejected"
            ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
            : "bg-amber-500/15 text-amber-300 border-amber-500/30";
        return (
          <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${cls}`}>
            {st === "Approved" ? "Approved (Delivered Manually)" : st}
          </span>
        );
      },
    },
    {
      header: "Admin Remark",
      accessor: "adminNote",
      cell: (row) => (
        <span className="text-xs text-slate-300">{row?.adminNote || "—"}</span>
      ),
    },
    {
      header: "Date",
      accessor: "createdAt",
      cell: (row) => (
        <span className="text-xs text-slate-400">
          {row?.createdAt ? new Date(row.createdAt).toLocaleString() : "—"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5 mt-3 pb-10 text-white w-full overflow-x-hidden">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0e1b33] via-[#0b1324] to-[#080d18] border border-amber-500/30 p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-[10px] font-mono font-bold uppercase">
              <Sparkles className="w-3.5 h-3.5" />
              <span>20% Program • Admin Target &amp; Manual Reward</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white font-['Orbitron',monospace]">
              Community Booster &amp; Bonanza Rewards
            </h1>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Targets and rewards are decided by Admin (not auto-calculated into wallet income). Complete an active target below and submit a reward request — it stays <strong>Pending</strong> until Admin verifies and releases your manual cash or gift reward.
            </p>
          </div>
          <button
            type="button"
            onClick={() => fetchAllData(true)}
            disabled={refreshing}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cardData.map((item) => (
          <StatCard key={item.title} {...item} />
        ))}
      </div>

      {/* Active Admin Bonanza Targets */}
      <div className="rounded-2xl bg-[#111622] border border-slate-800 p-4 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Active Admin Bonanza Targets ({campaigns.length})</span>
          </h2>
        </div>

        {campaigns.length === 0 ? (
          <div className="p-8 rounded-xl bg-[#0b0e14] border border-slate-800 text-center text-xs text-slate-400">
            No active Bonanza target campaigns announced by Admin right now. Check back soon!
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {campaigns.map((camp) => {
              const targetLabel = TARGET_TYPE_LABELS[camp.targetType] || camp.targetType;
              const startStr = camp.startDate ? new Date(camp.startDate).toLocaleDateString() : "—";
              const endStr = camp.endDate ? new Date(camp.endDate).toLocaleDateString() : "—";
              const canClaim =
                !camp.claimStatus &&
                !camp.isExpired &&
                (camp.isAchieved || camp.targetType === "CUSTOM");

              return (
                <div
                  key={camp._id}
                  className="rounded-2xl bg-[#0b0e14] border border-slate-800 p-4 sm:p-5 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                          {targetLabel}
                        </span>
                        <h3 className="text-base font-bold text-white mt-1.5">{camp.title}</h3>
                      </div>
                      <span className="px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 text-xs font-bold shrink-0">
                        <Gift className="w-3.5 h-3.5 inline mr-1" />
                        {formatRewardText(camp)}
                      </span>
                    </div>

                    {camp.description && (
                      <p className="text-xs text-slate-400">{camp.description}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 font-mono">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        {startStr} → {endStr}
                      </span>
                      {camp.isExpired && (
                        <span className="text-rose-400 font-bold">Expired</span>
                      )}
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-slate-400">Your Progress</span>
                        <span className="text-white font-bold">
                          {camp.currentValue || 0} / {camp.targetValue} ({camp.progressPercent || 0}%)
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${
                            camp.isAchieved ? "bg-emerald-400" : "bg-gradient-to-r from-cyan-400 to-amber-400"
                          }`}
                          style={{ width: `${camp.progressPercent || 0}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Action / Status Footer */}
                  <div className="pt-2 border-t border-slate-800/80 space-y-2">
                    {camp.claimStatus === "Approved" ? (
                      <div className="flex items-center gap-2 text-xs text-emerald-400 font-bold">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Approved by Admin (Manual Reward Delivered)</span>
                      </div>
                    ) : camp.claimStatus === "Pending" ? (
                      <div className="flex items-center gap-2 text-xs text-amber-300 font-bold">
                        <Clock className="w-4 h-4 shrink-0" />
                        <span>Request Submitted • Pending Admin Approval</span>
                      </div>
                    ) : camp.claimStatus === "Rejected" ? (
                      <div className="flex items-center gap-2 text-xs text-rose-400 font-semibold">
                        <XCircle className="w-4 h-4 shrink-0" />
                        <span>Rejected: {camp.claimAdminNote || "Not eligible"}</span>
                      </div>
                    ) : canClaim ? (
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={noteByCampaign[camp._id] || ""}
                          onChange={(e) =>
                            setNoteByCampaign((prev) => ({
                              ...prev,
                              [camp._id]: e.target.value,
                            }))
                          }
                          placeholder="Optional note / claim remark for Admin"
                          className="flex-1 min-w-0 bg-[#111622] border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white outline-none focus:border-amber-400"
                        />
                        <button
                          type="button"
                          disabled={claimingId === camp._id}
                          onClick={() => handleClaim(camp)}
                          className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>
                            {claimingId === camp._id ? "Submitting..." : "Claim Reward"}
                          </span>
                        </button>
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-400">
                        Complete {Math.max(0, camp.targetValue - (camp.currentValue || 0))} more to unlock your claim request.
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Claims & Approval History Table */}
      <DataTable
        title="My Bonanza Reward Requests & Admin Approvals"
        columns={columns}
        data={claimsHistory}
        pageSize={10}
      />
    </div>
  );
};

export default UserGlobalAchievers;
