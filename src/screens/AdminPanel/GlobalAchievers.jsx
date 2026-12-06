import React, { useEffect, useState, useCallback } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import {
  Trophy,
  PlusCircle,
  CheckCircle2,
  XCircle,
  Clock,
  Gift,
  Trash2,
  RefreshCw,
  Send,
  X,
} from "lucide-react";

import {
  getAllGlobalAchievers,
  createBonanzaCampaignApi,
  updateBonanzaCampaignApi,
  deleteBonanzaCampaignApi,
  reviewBonanzaClaimApi,
  adminManualGrantBonanzaApi,
} from "../../api/admin.api";
import { setLoading } from "../../redux/slices/loadingSlice";
import DataTable from "../../components/Screen/UserPanel/DataTable";

const TARGET_TYPE_OPTIONS = [
  { value: "BINARY_PAIRS", label: "Binary Matched Pairs (e.g. 100 Pairs)" },
  { value: "DIRECT_REFERRALS", label: "Active Direct Referrals" },
  { value: "TEAM_BUSINESS", label: "Team Business Volume ($)" },
  { value: "NODE_WONDER_DIRECTS", label: "Node Wonder Directs ($100)" },
  { value: "CUSTOM", label: "Custom Admin Target" },
];

const GlobalAchievers = () => {
  const dispatch = useDispatch();
  const [activeTab, setActiveTab] = useState("requests"); // "requests" | "targets" | "grant"
  const [statusFilter, setStatusFilter] = useState("Pending");

  const [claims, setClaims] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [summary, setSummary] = useState({
    totalCampaigns: 0,
    activeCampaigns: 0,
    pendingCount: 0,
    approvedCount: 0,
    totalApprovedCash: 0,
  });

  // Create Target Form
  const todayStr = new Date().toISOString().split("T")[0];
  const nextMonthDate = new Date();
  nextMonthDate.setMonth(nextMonthDate.getMonth() + 1);
  const nextMonthStr = nextMonthDate.toISOString().split("T")[0];

  const [targetForm, setTargetForm] = useState({
    title: "",
    description: "",
    targetType: "BINARY_PAIRS",
    targetValue: "100",
    rewardType: "CASH",
    rewardAmount: "500",
    rewardLabel: "",
    startDate: todayStr,
    endDate: nextMonthStr,
  });

  // Manual Grant Form
  const [grantForm, setGrantForm] = useState({
    userIdentifier: "",
    campaignId: "",
    targetTitle: "Community Booster & Bonanza Reward",
    rewardType: "CASH",
    rewardAmount: "100",
    rewardLabel: "",
    adminNote: "",
  });

  // Approve / Reject Modal State
  const [reviewClaim, setReviewClaim] = useState(null);
  const [reviewPayload, setReviewPayload] = useState({
    rewardAmount: "",
    rewardLabel: "",
    adminNote: "",
  });

  const loadOverview = useCallback(async () => {
    try {
      dispatch(setLoading(true));
      const res = await getAllGlobalAchievers();
      if (res?.success) {
        const d = res.data || {};
        setClaims(Array.isArray(d.history) ? d.history : []);
        setCampaigns(Array.isArray(d.campaigns) ? d.campaigns : []);
        setSummary(
          d.summary || {
            totalCampaigns: 0,
            activeCampaigns: 0,
            pendingCount: 0,
            approvedCount: 0,
            totalApprovedCash: 0,
          }
        );
      }
    } catch (err) {
      toast.error("Failed to load Bonanza requests & targets");
    } finally {
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleCreateCampaign = async (e) => {
    e.preventDefault();
    try {
      dispatch(setLoading(true));
      const res = await createBonanzaCampaignApi(targetForm);
      if (res?.success) {
        toast.success(res.message || "Bonanza target created!");
        setTargetForm((prev) => ({
          ...prev,
          title: "",
          description: "",
          rewardLabel: "",
        }));
        loadOverview();
      } else {
        toast.error(res?.message || "Failed to create Bonanza target");
      }
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleToggleCampaign = async (camp) => {
    const res = await updateBonanzaCampaignApi(camp._id, { isActive: !camp.isActive });
    if (res?.success) {
      toast.success(`Target ${!camp.isActive ? "activated" : "paused"}`);
      loadOverview();
    } else {
      toast.error(res?.message || "Failed to update status");
    }
  };

  const handleDeleteCampaign = async (campId) => {
    if (!window.confirm("Delete this Bonanza target campaign?")) return;
    const res = await deleteBonanzaCampaignApi(campId);
    if (res?.success) {
      toast.success("Bonanza target deleted");
      loadOverview();
    } else {
      toast.error(res?.message || "Failed to delete");
    }
  };

  const openApproveModal = (claim) => {
    setReviewClaim(claim);
    setReviewPayload({
      rewardAmount: String(claim?.rewardAmount ?? 0),
      rewardLabel: claim?.rewardLabel || "",
      adminNote: claim?.adminNote || "Approved & delivered manually by Admin",
    });
  };

  const handleReviewSubmit = async (action) => {
    if (!reviewClaim) return;
    const res = await reviewBonanzaClaimApi(reviewClaim._id, {
      action,
      rewardAmount: reviewPayload.rewardAmount,
      rewardLabel: reviewPayload.rewardLabel,
      adminNote: reviewPayload.adminNote,
    });
    if (res?.success) {
      toast.success(res.message);
      setReviewClaim(null);
      loadOverview();
    } else {
      toast.error(res?.message || "Action failed");
    }
  };

  const handleQuickReject = async (claim) => {
    const note = window.prompt("Optional rejection reason:", "Target not verified") ?? "";
    const res = await reviewBonanzaClaimApi(claim._id, {
      action: "REJECT",
      adminNote: note,
    });
    if (res?.success) {
      toast.success("Request rejected");
      loadOverview();
    } else {
      toast.error(res?.message || "Rejection failed");
    }
  };

  const handleManualGrant = async (e) => {
    e.preventDefault();
    try {
      dispatch(setLoading(true));
      const res = await adminManualGrantBonanzaApi(grantForm);
      if (res?.success) {
        toast.success(res.message);
        setGrantForm((prev) => ({
          ...prev,
          userIdentifier: "",
          adminNote: "",
        }));
        loadOverview();
      } else {
        toast.error(res?.message || "Failed to record manual reward");
      }
    } finally {
      dispatch(setLoading(false));
    }
  };

  const filteredClaims = claims.filter((c) => {
    if (statusFilter === "ALL") return true;
    return c.status === statusFilter;
  });

  const requestColumns = [
    {
      header: "S/N",
      accessor: "_id",
      cell: (_, idx) => <span className="text-slate-400">{idx + 1}</span>,
    },
    {
      header: "User",
      accessor: "user.username",
      cell: (row) => (
        <div>
          <div className="font-semibold text-white">{row?.user?.username || "—"}</div>
          <div className="text-[11px] font-mono text-cyan-300">{row?.user?.id || "—"}</div>
        </div>
      ),
    },
    {
      header: "Target",
      accessor: "targetTitle",
      cell: (row) => (
        <div>
          <div className="font-semibold text-white">{row?.targetTitle || row?.reward?.title}</div>
          <div className="text-[11px] font-mono text-slate-400">
            Achieved: {row?.achievedValue ?? 0} / {row?.targetValue ?? 0}
          </div>
        </div>
      ),
    },
    {
      header: "Reward (Manual)",
      accessor: "rewardAmount",
      cell: (row) => (
        <span className="font-semibold text-amber-300">{row?.rewardPaid || `$${row?.rewardAmount || 0}`}</span>
      ),
    },
    {
      header: "User Note",
      accessor: "userNote",
      cell: (row) => <span className="text-xs text-slate-300">{row?.userNote || "—"}</span>,
    },
    {
      header: "Status",
      accessor: "status",
      cell: (row) => (
        <span
          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
            row?.status === "Approved"
              ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
              : row?.status === "Rejected"
              ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
              : "bg-amber-500/15 text-amber-300 border-amber-500/30"
          }`}
        >
          {row?.status}
        </span>
      ),
    },
    {
      header: "Action",
      accessor: "_id",
      cell: (row) =>
        row?.status === "Pending" ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openApproveModal(row)}
              className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold cursor-pointer"
            >
              Approve
            </button>
            <button
              type="button"
              onClick={() => handleQuickReject(row)}
              className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-[11px] font-bold cursor-pointer"
            >
              Reject
            </button>
          </div>
        ) : (
          <span className="text-[11px] text-slate-400 font-mono">
            {row?.adminNote || "Reviewed"}
          </span>
        ),
    },
  ];

  return (
    <div className="space-y-5 mt-3 pb-10 text-white w-full overflow-x-hidden">
      {/* Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#131c33] via-[#0d1424] to-[#090d18] border border-amber-500/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[10px] font-mono font-bold uppercase text-amber-300 tracking-wider">
            20% Community Booster &amp; Bonanza Management
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white font-['Orbitron',monospace] mt-1">
            Admin Bonanza Targets &amp; Manual Approvals
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Create monthly or custom targets (e.g., 100 Pairs), review user achievement claims, and manually approve cash or gift rewards (zero automatic wallet calculation).
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-[#111622] border border-slate-800 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Active Targets</span>
            <Trophy className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-xl font-bold font-mono mt-1">{summary.activeCampaigns || 0}</div>
        </div>
        <div className="rounded-2xl bg-[#111622] border border-amber-500/30 p-4">
          <div className="text-xs text-amber-300 flex items-center justify-between">
            <span>Pending Requests</span>
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-xl font-bold font-mono text-amber-300 mt-1">{summary.pendingCount || 0}</div>
        </div>
        <div className="rounded-2xl bg-[#111622] border border-emerald-500/30 p-4">
          <div className="text-xs text-emerald-300 flex items-center justify-between">
            <span>Approved Rewards</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-xl font-bold font-mono text-emerald-400 mt-1">{summary.approvedCount || 0}</div>
        </div>
        <div className="rounded-2xl bg-[#111622] border border-purple-500/30 p-4">
          <div className="text-xs text-purple-300 flex items-center justify-between">
            <span>Manual Cash Approved</span>
            <Gift className="w-4 h-4" />
          </div>
          <div className="text-xl font-bold font-mono text-white mt-1">
            ${Number(summary.totalApprovedCash || 0).toFixed(2)}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: "requests", label: `Pending & Claims (${claims.length})` },
          { id: "targets", label: `Set Bonanza Targets (${campaigns.length})` },
          { id: "grant", label: "Direct Manual Grant" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
              activeTab === tab.id
                ? "bg-amber-400 text-slate-950"
                : "bg-[#111622] border border-slate-800 text-slate-300 hover:border-slate-700"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Requests Table */}
      {activeTab === "requests" && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {["Pending", "Approved", "Rejected", "ALL"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  statusFilter === st
                    ? "bg-cyan-500 text-slate-950"
                    : "bg-[#111622] border border-slate-800 text-slate-400"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <DataTable
            title="Bonanza Target Achievement Requests"
            columns={requestColumns}
            data={filteredClaims}
            pageSize={10}
          />
        </div>
      )}

      {/* TAB 2: Create & Manage Bonanza Targets */}
      {activeTab === "targets" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleCreateCampaign}
            className="lg:col-span-5 rounded-2xl bg-[#111622] border border-slate-800 p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
              <PlusCircle className="w-4 h-4" />
              <span>Create New Bonanza Target</span>
            </h3>

            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Target Title *</label>
              <input
                required
                type="text"
                value={targetForm.title}
                onChange={(e) => setTargetForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. 1-Month 100 Pair Bonanza"
                className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Metric Type</label>
                <select
                  value={targetForm.targetType}
                  onChange={(e) => setTargetForm((p) => ({ ...p, targetType: e.target.value }))}
                  className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  {TARGET_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Target Value *</label>
                <input
                  required
                  type="number"
                  min="1"
                  value={targetForm.targetValue}
                  onChange={(e) => setTargetForm((p) => ({ ...p, targetValue: e.target.value }))}
                  className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Start Date</label>
                <input
                  required
                  type="date"
                  value={targetForm.startDate}
                  onChange={(e) => setTargetForm((p) => ({ ...p, startDate: e.target.value }))}
                  className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">End Date (Deadline)</label>
                <input
                  required
                  type="date"
                  value={targetForm.endDate}
                  onChange={(e) => setTargetForm((p) => ({ ...p, endDate: e.target.value }))}
                  className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Reward Type</label>
                <select
                  value={targetForm.rewardType}
                  onChange={(e) => setTargetForm((p) => ({ ...p, rewardType: e.target.value }))}
                  className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-2 py-2 text-xs text-white outline-none"
                >
                  <option value="CASH">Cash ($)</option>
                  <option value="REWARD">Gift Reward</option>
                  <option value="BOTH">Cash + Gift</option>
                </select>
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Cash ($)</label>
                <input
                  type="number"
                  min="0"
                  value={targetForm.rewardAmount}
                  onChange={(e) => setTargetForm((p) => ({ ...p, rewardAmount: e.target.value }))}
                  className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Gift Name</label>
                <input
                  type="text"
                  value={targetForm.rewardLabel}
                  onChange={(e) => setTargetForm((p) => ({ ...p, rewardLabel: e.target.value }))}
                  placeholder="e.g. iPhone"
                  className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-2.5 py-2 text-xs text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Description</label>
              <textarea
                rows={2}
                value={targetForm.description}
                onChange={(e) => setTargetForm((p) => ({ ...p, description: e.target.value }))}
                placeholder="Explain target conditions for users..."
                className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold cursor-pointer"
            >
              Publish Bonanza Target
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl bg-[#111622] border border-slate-800 p-5 space-y-3">
            <h3 className="text-sm font-bold text-white">Existing Targets ({campaigns.length})</h3>
            {campaigns.length === 0 ? (
              <p className="text-xs text-slate-400 py-8 text-center">No Bonanza targets created yet.</p>
            ) : (
              <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1 custom-scrollbar">
                {campaigns.map((camp) => (
                  <div
                    key={camp._id}
                    className="p-3.5 rounded-xl bg-[#0b0e14] border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-white">{camp.title}</span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                            camp.isActive
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {camp.isActive ? "Active" : "Paused"}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        Target: {camp.targetValue} ({camp.targetType}) • Reward: ${camp.rewardAmount || 0}{" "}
                        {camp.rewardLabel ? `+ ${camp.rewardLabel}` : ""}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {new Date(camp.startDate).toLocaleDateString()} →{" "}
                        {new Date(camp.endDate).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleToggleCampaign(camp)}
                        className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        {camp.isActive ? "Pause" : "Activate"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCampaign(camp._id)}
                        className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 cursor-pointer"
                        title="Delete Target"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: Direct Manual Grant */}
      {activeTab === "grant" && (
        <form
          onSubmit={handleManualGrant}
          className="max-w-xl rounded-2xl bg-[#111622] border border-slate-800 p-5 space-y-3"
        >
          <h3 className="text-sm font-bold text-emerald-300 flex items-center gap-2">
            <Send className="w-4 h-4" />
            <span>Direct Manual Bonanza Reward Entry</span>
          </h3>
          <p className="text-xs text-slate-400">
            Directly approve and display a manual Bonanza cash/gift reward for any user without modifying automated calculations.
          </p>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">User ID / NDX Code / Username / Wallet *</label>
            <input
              required
              type="text"
              value={grantForm.userIdentifier}
              onChange={(e) => setGrantForm((p) => ({ ...p, userIdentifier: e.target.value }))}
              placeholder="e.g. NDX-2376865 or Abaan"
              className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Link to Target (Optional)</label>
              <select
                value={grantForm.campaignId}
                onChange={(e) => setGrantForm((p) => ({ ...p, campaignId: e.target.value }))}
                className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
              >
                <option value="">Custom / Manual</option>
                {campaigns.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Reward Type</label>
              <select
                value={grantForm.rewardType}
                onChange={(e) => setGrantForm((p) => ({ ...p, rewardType: e.target.value }))}
                className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
              >
                <option value="CASH">Cash ($)</option>
                <option value="REWARD">Gift Reward</option>
                <option value="BOTH">Cash + Gift</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Manual Cash Amount ($)</label>
              <input
                type="number"
                min="0"
                value={grantForm.rewardAmount}
                onChange={(e) => setGrantForm((p) => ({ ...p, rewardAmount: e.target.value }))}
                className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Gift / Reward Name</label>
              <input
                type="text"
                value={grantForm.rewardLabel}
                onChange={(e) => setGrantForm((p) => ({ ...p, rewardLabel: e.target.value }))}
                placeholder="e.g. Goa Tour / Laptop"
                className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Admin Remark</label>
            <input
              type="text"
              value={grantForm.adminNote}
              onChange={(e) => setGrantForm((p) => ({ ...p, adminNote: e.target.value }))}
              placeholder="Delivered manually via USDT / Gift"
              className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
          >
            Approve &amp; Record Manual Reward
          </button>
        </form>
      )}

      {/* Approve Modal */}
      {reviewClaim && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setReviewClaim(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#111622] border border-emerald-500/40 p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Approve Manual Bonanza Reward</h3>
              <button
                type="button"
                onClick={() => setReviewClaim(null)}
                className="p-1 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-slate-300 space-y-1 bg-[#0b0e14] p-3 rounded-xl border border-slate-800">
              <div>
                User: <strong className="text-white">{reviewClaim.user?.username}</strong> ({reviewClaim.user?.id})
              </div>
              <div>Target: {reviewClaim.targetTitle}</div>
              <div>
                Progress: <span className="text-cyan-300 font-mono">{reviewClaim.achievedValue} / {reviewClaim.targetValue}</span>
              </div>
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Final Manual Cash Amount ($)</label>
              <input
                type="number"
                min="0"
                value={reviewPayload.rewardAmount}
                onChange={(e) => setReviewPayload((p) => ({ ...p, rewardAmount: e.target.value }))}
                className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Gift / Reward Item</label>
              <input
                type="text"
                value={reviewPayload.rewardLabel}
                onChange={(e) => setReviewPayload((p) => ({ ...p, rewardLabel: e.target.value }))}
                placeholder="Optional gift reward"
                className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Admin Delivery Note</label>
              <input
                type="text"
                value={reviewPayload.adminNote}
                onChange={(e) => setReviewPayload((p) => ({ ...p, adminNote: e.target.value }))}
                className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleReviewSubmit("REJECT")}
                className="px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 text-xs font-bold cursor-pointer"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => handleReviewSubmit("APPROVE")}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                Confirm &amp; Approve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GlobalAchievers;
