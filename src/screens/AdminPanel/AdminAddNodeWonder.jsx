import React, { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import {
  Zap,
  User,
  Search,
  FileText,
  Send,
  CheckCircle2,
  X,
  ChevronDown,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  Clock,
  DollarSign,
} from "lucide-react";
import { setLoading } from "../../redux/slices/loadingSlice";
import {
  adminActivateNodeWonderApi,
  getAdminManualNodeWonderHistoryApi,
  getAllUsersList,
} from "../../api/admin.api";
import { maskWalletAddress } from "../../utils/additionalFunc";
import { escapeHtml } from "../../utils/payoutForm";
import DataTable from "../../components/Screen/UserPanel/DataTable";

const AdminAddNodeWonder = () => {
  const dispatch = useDispatch();

  const [usersList, setUsersList] = useState([]);
  const [isUsersLoading, setIsUsersLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [remark, setRemark] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [historyList, setHistoryList] = useState([]);
  const [summary, setSummary] = useState({ totalAmount: 0, totalRecords: 0 });

  const dropdownRef = useRef(null);

  const fetchInitialData = async () => {
    try {
      setIsUsersLoading(true);
      const [usersRes, historyRes] = await Promise.all([
        getAllUsersList(),
        getAdminManualNodeWonderHistoryApi({ page: 1, limit: 50 }),
      ]);

      const rawUsers = Array.isArray(usersRes?.data?.users)
        ? usersRes.data.users
        : Array.isArray(usersRes?.data?.history)
        ? usersRes.data.history
        : Array.isArray(usersRes?.data)
        ? usersRes.data
        : [];
      setUsersList(rawUsers);

      if (historyRes?.success) {
        setHistoryList(Array.isArray(historyRes.data) ? historyRes.data : []);
        if (historyRes.summary) {
          setSummary(historyRes.summary);
        }
      }
    } catch (err) {
      console.error("Failed to load AdminAddNodeWonder data:", err);
    } finally {
      setIsUsersLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredUsers = usersList.filter((u) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      (u?.username || "").toLowerCase().includes(q) ||
      (u?.id || u?._id || "").toLowerCase().includes(q) ||
      (u?.account || "").toLowerCase().includes(q) ||
      (u?.email || "").toLowerCase().includes(q) ||
      (u?.mobile || "").toLowerCase().includes(q)
    );
  });

  const handleSelectUser = (user) => {
    setSelectedUser(user);
    setSearchQuery(user?.username || user?.id || "");
    setIsDropdownOpen(false);
  };

  const handleClearUser = () => {
    setSelectedUser(null);
    setSearchQuery("");
  };

  const handleManualNodeWonderSubmit = async (e) => {
    e.preventDefault();
    const identifier = (selectedUser?._id || searchQuery || "").trim();
    if (!identifier) {
      toast.error("Please search and select a user first");
      return;
    }

    const displayName = selectedUser?.username || selectedUser?.id || identifier;

    const confirm = await Swal.fire({
      title: "Purchase $100 Node Wonder Loop?",
      html: `
        <div style="text-align:left;font-size:13px;line-height:1.6;">
          <p><strong>Member:</strong> ${escapeHtml(displayName)}</p>
          <p><strong>Package:</strong> Node Wonder Loop ($100.00)</p>
          <hr style="margin:8px 0;border-color:#334155;" />
          <p style="color:#c084fc;">• Works identically to User Panel investment (same global 2:1 queue for $150 income).</p>
          <p style="color:#34d399;">• Pays 5% ($5.00) sponsor referral income &amp; checks all 72h / 24h / Cycle 5 conditions.</p>
        </div>
      `,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#9333EA",
      cancelButtonColor: "#475569",
      confirmButtonText: "Confirm $100 Purchase",
    });

    if (!confirm.isConfirmed) return;

    try {
      setSubmitting(true);
      dispatch(setLoading(true));
      const res = await adminActivateNodeWonderApi({
        userId: selectedUser?._id,
        username: selectedUser ? undefined : identifier,
        remark: remark.trim() || undefined,
      });

      if (res?.success) {
        await Swal.fire({
          icon: "success",
          title: "Node Wonder Loop Activated!",
          text:
            res.message ||
            `$100 Node Wonder Loop added successfully for ${displayName}`,
          confirmButtonColor: "#10B981",
        });
        handleClearUser();
        setRemark("");
        fetchInitialData();
      } else {
        Swal.fire({
          icon: "error",
          title: "Not Eligible / Error",
          text:
            res?.message ||
            "User did not meet Node Wonder Loop eligibility conditions.",
        });
      }
    } catch (err) {
      toast.error(err?.message || "Failed to activate Node Wonder Loop");
    } finally {
      setSubmitting(false);
      dispatch(setLoading(false));
    }
  };

  const columns = [
    {
      header: "#",
      accessor: "_id",
      cell: (_row, idx) => (
        <span className="font-mono text-xs text-slate-400">{idx + 1}</span>
      ),
    },
    {
      header: "TX ID",
      accessor: "id",
      cell: (row) => (
        <span className="font-mono text-xs font-bold text-purple-300">
          {row?.id || "—"}
        </span>
      ),
    },
    {
      header: "Member",
      accessor: "user",
      cell: (row) => (
        <div>
          <p className="text-xs font-bold text-white">
            {row?.user?.username || "—"}{" "}
            <span className="text-cyan-400 font-mono">({row?.user?.id || "—"})</span>
          </p>
          <p className="text-[11px] text-slate-400">
            {row?.user?.email || maskWalletAddress(row?.clientAddress)}
          </p>
        </div>
      ),
    },
    {
      header: "Package Amount",
      accessor: "investment",
      cell: (row) => (
        <span className="font-mono font-extrabold text-emerald-400 text-xs">
          ${Number(row?.investment || 100).toFixed(2)} USDT
        </span>
      ),
    },
    {
      header: "Queue / Cycles",
      accessor: "user.nodeWonderInfo",
      cell: (row) => (
        <div className="text-xs font-mono">
          <span className="text-purple-300">
            Status: {row?.user?.nodeWonderInfo?.status || "QUEUED"}
          </span>
          <p className="text-[10px] text-slate-400">
            Cycles Completed: {row?.user?.nodeWonderInfo?.totalCyclesCompleted || 0}
          </p>
        </div>
      ),
    },
    {
      header: "Remark",
      accessor: "remark",
      cell: (row) => (
        <span className="text-xs text-slate-300 max-w-[240px] block truncate">
          {row?.remark || "Admin Manual Node Wonder Loop"}
        </span>
      ),
    },
    {
      header: "Date",
      accessor: "createdAt",
      cell: (row) => (
        <span className="text-xs text-slate-400 font-mono">
          {new Date(row?.createdAt).toLocaleString()}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6 pt-4 pb-12 text-white">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/15 border border-purple-500/40 text-purple-300 text-xs font-mono font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>MANAGE FUNDS • MANUAL NODE WONDER LOOP</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Add Node Wonder Loop ($100) To User
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1 max-w-3xl">
            Manually purchase or reinvest the $100 Node Wonder Loop package for any eligible member. Works identically to User Panel investments — same global $150 queue, 5% referral bonus, 72h / 24h timers, and Cycle 5 direct condition.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchInitialData}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-2 self-start cursor-pointer transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Main Grid: Form + Package Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Manual Purchase Form */}
        <form
          onSubmit={handleManualNodeWonderSubmit}
          className="lg:col-span-7 p-6 rounded-3xl bg-[#071124] border border-purple-500/30 shadow-2xl space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-400" />
              <span>Manual Node Wonder Loop Purchase ($100)</span>
            </h2>
            <span className="px-2.5 py-1 rounded-lg bg-purple-500/20 border border-purple-500/40 text-purple-300 text-xs font-mono font-bold">
              $100.00 USDT
            </span>
          </div>

          {/* Searchable User Dropdown */}
          <div className="space-y-2" ref={dropdownRef}>
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-cyan-400" />
              <span>Select Member (Username / User ID / Wallet)</span>
            </label>

            <div className="relative">
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setIsDropdownOpen(true)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSelectedUser(null);
                    setIsDropdownOpen(true);
                  }}
                  placeholder={
                    isUsersLoading
                      ? "Loading members..."
                      : "Search by username, VLT ID, email or wallet..."
                  }
                  className="w-full pl-10 pr-16 py-3 rounded-xl bg-[#040916] border border-slate-700 focus:border-purple-400 text-xs sm:text-sm text-white placeholder-slate-500 outline-none transition"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={handleClearUser}
                    className="absolute right-9 text-slate-400 hover:text-rose-400 p-1 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen((prev) => !prev)}
                  className="absolute right-2.5 text-slate-400 hover:text-white p-1 cursor-pointer"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>

              {isDropdownOpen && (
                <div className="absolute z-40 mt-2 w-full rounded-2xl bg-[#040916] border border-purple-500/40 shadow-2xl overflow-hidden max-h-64 overflow-y-auto divide-y divide-slate-800/70">
                  {filteredUsers.length === 0 ? (
                    <div className="p-4 text-center text-xs text-slate-500">
                      No matching users found.
                    </div>
                  ) : (
                    filteredUsers.slice(0, 60).map((u) => (
                      <button
                        key={u._id}
                        type="button"
                        onClick={() => handleSelectUser(u)}
                        className="w-full px-4 py-2.5 text-left hover:bg-purple-950/40 flex items-center justify-between gap-2 cursor-pointer transition"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">
                            {u.username || "—"}{" "}
                            <span className="font-mono text-cyan-400">({u.id})</span>
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {u.email || maskWalletAddress(u.account)} • Cycles:{" "}
                            {u?.nodeWonderInfo?.totalCyclesCompleted || 0}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 text-[10px] font-mono">
                          <span
                            className={`px-2 py-0.5 rounded border ${
                              u?.active?.isActive
                                ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                                : "bg-rose-500/15 text-rose-300 border-rose-500/40"
                            }`}
                          >
                            {u?.active?.isActive ? "$25 Active" : "Inactive"}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-200 border border-purple-500/30">
                            {u?.nodeWonderInfo?.status || "NONE"}
                          </span>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {selectedUser && (
              <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="text-slate-300">Selected:</span>{" "}
                  <strong className="text-white">{selectedUser.username}</strong>{" "}
                  <span className="font-mono text-cyan-300">({selectedUser.id})</span>
                </div>
                <div className="flex items-center gap-2 font-mono text-[11px]">
                  <span
                    className={
                      selectedUser?.active?.isActive ? "text-emerald-400" : "text-rose-400"
                    }
                  >
                    {selectedUser?.active?.isActive ? "✓ $25 Active" : "✕ Needs $25 Active ID"}
                  </span>
                  <span className="text-purple-300">
                    • {selectedUser?.nodeWonderInfo?.status || "NONE"}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Fixed Amount ($100) */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <DollarSign className="w-3.5 h-3.5 text-emerald-400" />
              <span>Node Wonder Loop Package Amount</span>
            </label>
            <input
              type="text"
              readOnly
              value="$100.00 USDT (Fixed Official Package)"
              className="w-full px-4 py-3 rounded-xl bg-[#040916] border border-emerald-500/30 text-emerald-300 font-mono font-bold text-xs sm:text-sm outline-none cursor-not-allowed"
            />
          </div>

          {/* Admin Remark */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              <span>Remark (Optional)</span>
            </label>
            <input
              type="text"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="e.g. Admin Manual Node Wonder Loop $100 Purchase"
              className="w-full px-4 py-3 rounded-xl bg-[#040916] border border-slate-700 focus:border-purple-400 text-xs sm:text-sm text-white placeholder-slate-500 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-purple-600 via-fuchsia-600 to-amber-500 hover:brightness-110 disabled:opacity-50 text-white font-['Orbitron',monospace] font-extrabold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition shadow-lg"
          >
            <Send className="w-4 h-4" />
            <span>
              {submitting ? "Processing $100 Activation..." : "Purchase Node Wonder Loop ($100)"}
            </span>
          </button>
        </form>

        {/* Right Card: Summary & Identical User Rules */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-6 rounded-3xl bg-gradient-to-br from-[#160b2e] to-[#080414] border border-purple-500/35 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold uppercase text-purple-300">
                Official Loop Rules (Unchanged)
              </span>
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#090315] border border-slate-800">
                <span className="text-[11px] text-slate-400 block">Manual NW Added</span>
                <strong className="text-lg font-mono text-white">
                  {summary.totalRecords || historyList.length} Slots
                </strong>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#090315] border border-slate-800">
                <span className="text-[11px] text-slate-400 block">Total NW Volume</span>
                <strong className="text-lg font-mono text-emerald-400">
                  ${Number(summary.totalAmount || 0).toFixed(2)}
                </strong>
              </div>
            </div>

            <ul className="space-y-2.5 text-xs text-slate-300 leading-relaxed pt-1">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  User&apos;s <strong>$25 Lifetime Node Subscription</strong> must be active and within the <strong>72-Hour Entry Deadline</strong> (or <strong>24-Hour Reinvest Window</strong> if reinvesting).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Enters the exact same <strong>Global 2:1 Loop Queue</strong> — when any 2 IDs join globally, queued #1 receives <strong>$150 Income</strong> ($100 Reinvest + $50 Withdraw).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  Sponsor receives instant <strong>5% ($5.00)</strong> Node Wonder Referral bonus and any held 5th+ cycle payout auto-releases.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Cycle 1–4 require 0 directs; Cycle 5 payout requires 1 direct Node Wonder referral.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* History Table */}
      <DataTable
        title="Admin Manual Node Wonder Loop ($100) Purchase History"
        columns={columns}
        data={historyList}
        pageSize={10}
      />
    </div>
  );
};

export default AdminAddNodeWonder;
