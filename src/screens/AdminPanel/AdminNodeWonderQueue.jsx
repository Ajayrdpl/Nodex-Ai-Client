import React, { useEffect, useState, useCallback, useRef } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { escapeHtml } from "../../utils/payoutForm";
import {
  Layers,
  Sparkles,
  RefreshCw,
  Search,
  Users,
  DollarSign,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  ArrowRight,
  ShieldCheck,
  Zap,
  ChevronDown,
  X,
  UserCheck,
  Rocket,
} from "lucide-react";

import DataTable from "../../components/Screen/UserPanel/DataTable";
import StatCard from "../../components/Screen/UserPanel/StatCard";
import { setLoading } from "../../redux/slices/loadingSlice";
import {
  getAdminNodeWonderQueueApi,
  adminActivateNodeWonderApi,
  getAllUsersList,
} from "../../api/admin.api";
import Pagination from "../../components/Screen/UserPanel/Pagination";

const AdminNodeWonderQueue = () => {
  const dispatch = useDispatch();

  const [queueList, setQueueList] = useState([]);
  const [stats, setStats] = useState({
    totalEntries: 0,
    totalQueued: 0,
    totalCompleted: 0,
    totalPayoutDistributed: 0,
  });
  const [statusFilter, setStatusFilter] = useState("ALL"); // ALL, QUEUED, COMPLETED
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [copiedId, setCopiedId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Admin $100 Node Wonder Loop Investment / Activation states
  const [usersList, setUsersList] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [isUserDropdownOpen, setIsUserDropdownOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [activating, setActivating] = useState(false);
  const dropdownRef = useRef(null);

  const fetchData = useCallback(
    async (isManual = false) => {
      try {
        if (isManual) setRefreshing(true);
        else dispatch(setLoading(true));

        const params = {
          page,
          limit: 20,
          search: searchQuery.trim(),
        };
        if (statusFilter !== "ALL") {
          params.status = statusFilter;
        }

        const res = await getAdminNodeWonderQueueApi(params);

        if (res?.success && res?.data) {
          setQueueList(res.data.records || []);
          if (res.data.stats) {
            setStats(res.data.stats);
          }
          setTotalPages(res.pagination?.totalPages || 1);
        } else {
          setQueueList([]);
        }
      } catch (error) {
        console.error("getAdminNodeWonderQueue error:", error);
        toast.error("Failed to fetch Node Wonder queue");
      } finally {
        dispatch(setLoading(false));
        setRefreshing(false);
      }
    },
    [dispatch, page, searchQuery, statusFilter]
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const fetchUsers = useCallback(async () => {
    try {
      const res = await getAllUsersList();
      const rawUsers = Array.isArray(res?.data?.users)
        ? res.data.users
        : Array.isArray(res?.data)
        ? res.data
        : [];
      setUsersList(rawUsers);
    } catch (err) {
      console.error("Failed to fetch users list:", err);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsUserDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const filteredUsers = usersList.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      (u?.username || "").toLowerCase().includes(q) ||
      (u?.id || "").toLowerCase().includes(q) ||
      (u?.email || "").toLowerCase().includes(q) ||
      (u?.account || "").toLowerCase().includes(q)
    );
  });

  const handleAdminNodeWonderActivate = async () => {
    if (!selectedUser?._id) {
      toast.warning("Please select a user first.");
      return;
    }

    const confirm = await Swal.fire({
      title: "Invest / Activate $100 Node Wonder Loop?",
      html: `
        <div style="text-align:left;font-size:13px;line-height:1.6;">
          <p><strong>User:</strong> ${escapeHtml(selectedUser.username || "—")} (${escapeHtml(selectedUser.id || "—")})</p>
          <p><strong>Package:</strong> $100 Node Wonder Loop</p>
          <hr style="margin:8px 0;border-color:#334155;" />
          <p style="color:#c084fc;">• Enters the EXACT same global 2:1 FIFO queue ($150 cycle payout).</p>
          <p style="color:#34d399;">• Pays 5% ($5.00) referral bonus to sponsor &amp; enforces all 72h / 24h / Cycle 5 rules.</p>
        </div>
      `,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#9333EA",
      cancelButtonColor: "#475569",
      confirmButtonText: "Activate $100 Entry",
    });

    if (!confirm.isConfirmed) return;

    try {
      setActivating(true);
      dispatch(setLoading(true));
      const res = await adminActivateNodeWonderApi({ userId: selectedUser._id });
      if (res?.success) {
        await Swal.fire({
          icon: "success",
          title: "Node Wonder Loop $100 Activated!",
          text: res.message,
          confirmButtonColor: "#10B981",
        });
        setSelectedUser(null);
        setUserSearch("");
        await Promise.all([fetchData(true), fetchUsers()]);
      } else {
        Swal.fire({
          icon: "error",
          title: "Condition Check Failed",
          text: res?.message || "User is not eligible for Node Wonder Loop entry.",
        });
      }
    } catch (err) {
      toast.error(err?.message || "Failed to activate Node Wonder Loop");
    } finally {
      setActivating(false);
      dispatch(setLoading(false));
    }
  };

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const statCards = [
    {
      title: "Total Queue Entries",
      value: `${stats.totalEntries || 0} Slots`,
      icon: "https://img.icons8.com/3d-fluency/94/process.png",
      subText: "$100 Package Activations",
      highlight: true,
    },
    {
      title: "Active Queued Entries",
      value: `${stats.totalQueued || 0} In Queue`,
      icon: "https://img.icons8.com/3d-fluency/94/clock.png",
      subText: "Awaiting Subsequent IDs",
    },
    {
      title: "Completed ($150 Paid)",
      value: `${stats.totalCompleted || 0} Cycles`,
      icon: "https://img.icons8.com/3d-fluency/94/checkmark.png",
      subText: "Auto-disabled upon payout",
    },
    {
      title: "Total Payouts Released",
      value: `$ ${Number(stats.totalPayoutDistributed || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/bullish.png",
      subText: "Distributed To Queued Users",
    },
  ];

  const columns = [
    {
      header: "Queue #",
      accessor: "queueNumber",
      cell: (row) => (
        <span className="font-extrabold text-purple-400 font-mono text-sm">
          #{row?.queueNumber || "0"}
        </span>
      ),
    },
    {
      header: "Member User",
      accessor: "user",
      cell: (row) => {
        const u = row?.user || {};
        return (
          <div className="flex flex-col">
            <span className="font-bold text-white font-mono flex items-center gap-1">
              <span>@{u.username || "USER"}</span>
              {u.account && <span className="text-[10px] text-purple-300 font-mono">({u.account})</span>}
            </span>
            <span className="text-[10.5px] text-slate-400 font-mono">
              {u.email || "Node Wonder Member"}
            </span>
          </div>
        );
      },
    },
    {
      header: "Cost",
      accessor: "packageAmount",
      cell: () => (
        <span className="font-bold text-white font-mono text-xs">
          $100.00
        </span>
      ),
    },
    {
      header: "Subsequent IDs (2 Required)",
      accessor: "subsequentIdsCount",
      cell: (row) => {
        const count = row?.subsequentIdsCount || 0;
        return (
          <div className="flex items-center gap-2">
            <div className="w-16 bg-slate-800 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  count >= 2 ? "bg-emerald-400" : count === 1 ? "bg-amber-400" : "bg-slate-600"
                }`}
                style={{ width: `${Math.min(100, (count / 2) * 100)}%` }}
              />
            </div>
            <span className="font-mono text-xs font-bold text-white">
              {count} / 2
            </span>
          </div>
        );
      },
    },
    {
      header: "Payout",
      accessor: "payoutAmount",
      cell: (row) => (
        <span className="font-extrabold text-emerald-400 font-mono text-sm">
          ${Number(row?.payoutAmount || 150).toFixed(2)} USDT
        </span>
      ),
    },
    {
      header: "Status",
      accessor: "status",
      cell: (row) => {
        const status = row?.status || "QUEUED";
        const isComp = status === "COMPLETED";
        const isQueued = status === "QUEUED";
        return (
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold font-mono border ${
              isComp
                ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                : isQueued
                ? "bg-purple-500/20 text-purple-300 border-purple-500/40"
                : "bg-slate-700/40 text-slate-400 border-slate-600"
            }`}
          >
            {status}
          </span>
        );
      },
    },
    {
      header: "Joined Date",
      accessor: "createdAt",
      cell: (row) => (
        <span className="text-xs text-slate-400 font-mono">
          {new Date(row?.createdAt).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6 pt-3 pb-12 text-white">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-[#170830] via-[#0d041c] to-[#06020c] border border-purple-500/30">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-xs font-mono font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>ADMIN CONSOLE • NODE WONDER LOOP</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-['Orbitron',monospace] tracking-wider">
            Node Wonder Loop Monitor
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1 max-w-2xl font-mono">
            Company-wide sequential queue tracking. Every 2 subsequent IDs pay $150.00 and auto-disable the queued slot.
          </p>
        </div>

        <button
          onClick={() => fetchData(true)}
          disabled={refreshing}
          className="px-4 py-2.5 rounded-xl bg-[#1a0c36] hover:bg-[#25124d] border border-purple-500/30 text-purple-300 text-xs font-mono font-bold flex items-center gap-2 cursor-pointer transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          <span>Refresh Queue</span>
        </button>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, idx) => (
          <StatCard key={idx} {...card} />
        ))}
      </div>

      {/* Admin $100 Node Wonder Loop Activation Panel (Same Global Rules & $150 Payout Engine) */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-[#140a2b] via-[#0d051f] to-[#080314] border border-purple-500/40 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-purple-500/20 pb-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-purple-300">
              <Rocket className="w-3.5 h-3.5 text-amber-400" />
              <span>Admin $100 Node Wonder Loop Investment</span>
            </div>
            <h2 className="text-lg font-extrabold text-white mt-0.5 font-['Orbitron',monospace]">
              Activate / Reinvest $100 From Admin (Same Global $150 Queue)
            </h2>
          </div>
          <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[11px] font-mono font-bold self-start">
            All User Conditions Enforced
          </span>
        </div>

        <p className="text-xs text-slate-300 font-mono leading-relaxed">
          Runs identical business rules to User Panel investment: requires <strong>$25 Active ID</strong>, validates <strong>72h entry window</strong> &amp; <strong>24h reinvest window</strong>, enforces <strong>Cycle 1–4 / Cycle 5 (1 Direct)</strong> condition, pays <strong>5% ($5.00)</strong> sponsor referral bonus, and triggers global <strong>2:1 ($150)</strong> queue progression.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-7 space-y-1.5" ref={dropdownRef}>
            <label className="text-xs font-mono font-bold text-slate-300 block">
              Select Active User / Member
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsUserDropdownOpen((prev) => !prev)}
                className="w-full px-4 py-3 rounded-xl bg-[#070210] border border-purple-500/35 hover:border-purple-400 text-left flex items-center justify-between gap-2 text-xs font-mono cursor-pointer transition"
              >
                {selectedUser ? (
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40 font-bold">
                      {selectedUser.id}
                    </span>
                    <span className="text-white font-bold truncate">{selectedUser.username}</span>
                    <span className="text-slate-400 truncate">
                      • {selectedUser.active?.isActive ? "$25 Active" : "Inactive ID"} •{" "}
                      {selectedUser.nodeWonderInfo?.status || "NONE"} (Cycles:{" "}
                      {selectedUser.nodeWonderInfo?.totalCyclesCompleted || 0})
                    </span>
                  </div>
                ) : (
                  <span className="text-slate-400">
                    Search user by username, ID, email or wallet...
                  </span>
                )}
                <div className="flex items-center gap-1.5 shrink-0">
                  {selectedUser && (
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedUser(null);
                      }}
                      className="text-slate-400 hover:text-rose-400 p-0.5"
                    >
                      <X className="w-4 h-4" />
                    </span>
                  )}
                  <ChevronDown className="w-4 h-4 text-purple-300" />
                </div>
              </button>

              {isUserDropdownOpen && (
                <div className="absolute z-40 mt-2 w-full rounded-xl bg-[#080214] border border-purple-500/40 shadow-2xl overflow-hidden">
                  <div className="p-2.5 border-b border-slate-800 flex items-center gap-2">
                    <Search className="w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search username, VLT ID, email, wallet..."
                      className="w-full bg-transparent text-xs font-mono text-white placeholder-slate-500 outline-none"
                      autoFocus
                    />
                  </div>
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/70">
                    {filteredUsers.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500 font-mono">
                        No users found.
                      </div>
                    ) : (
                      filteredUsers.slice(0, 50).map((u) => {
                        const isIdAct = Boolean(u?.active?.isActive);
                        const nwSt = u?.nodeWonderInfo?.status || "NONE";
                        return (
                          <button
                            key={u._id}
                            type="button"
                            onClick={() => {
                              setSelectedUser(u);
                              setIsUserDropdownOpen(false);
                            }}
                            className="w-full px-3.5 py-2.5 text-left hover:bg-purple-950/50 flex items-center justify-between gap-2 transition cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate font-mono">
                                {u.username}{" "}
                                <span className="text-purple-300">({u.id})</span>
                              </p>
                              <p className="text-[11px] text-slate-400 truncate font-mono">
                                {u.email || u.account || "—"} • Cycles:{" "}
                                {u?.nodeWonderInfo?.totalCyclesCompleted || 0}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px]">
                              <span
                                className={`px-2 py-0.5 rounded border ${
                                  isIdAct
                                    ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                                    : "bg-rose-500/15 text-rose-300 border-rose-500/40"
                                }`}
                              >
                                {isIdAct ? "$25 Active" : "Inactive"}
                              </span>
                              <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-200 border border-purple-500/30">
                                {nwSt}
                              </span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <button
              type="button"
              onClick={handleAdminNodeWonderActivate}
              disabled={activating || !selectedUser}
              className="w-full py-3 px-5 rounded-xl bg-gradient-to-r from-purple-600 via-fuchsia-600 to-amber-500 hover:brightness-110 disabled:opacity-50 text-white font-['Orbitron',monospace] font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition shadow-lg"
            >
              <Zap className="w-4 h-4" />
              <span>
                {activating ? "Processing $100 Entry..." : "Activate / Reinvest $100 Loop"}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Filter / Search Bar & Table */}
      <div className="p-6 rounded-3xl bg-[#090312] border border-purple-500/20 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="inline-flex rounded-xl bg-[#120624] p-1 border border-slate-800 font-mono text-xs">
            {["ALL", "QUEUED", "PENDING_DIRECT", "COMPLETED"].map((st) => (
              <button
                key={st}
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  statusFilter === st
                    ? "bg-purple-600 text-white font-bold"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search user, account, email..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 bg-[#120624] border border-slate-800 rounded-xl text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-purple-500 transition-colors"
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={queueList}
          emptyText="No Node Wonder queue entries found for the selected filter."
        />

        {totalPages > 1 && (
          <div className="pt-2">
            <Pagination
              currentPage={page}
              totalPages={totalPages}
              onPageChange={(p) => setPage(p)}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminNodeWonderQueue;
