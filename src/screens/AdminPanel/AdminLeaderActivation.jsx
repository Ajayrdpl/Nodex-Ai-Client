import React, { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useLocation } from "react-router-dom";
import Swal from "sweetalert2";
import { toast } from "react-toastify";
import {
  Crown,
  Search,
  UserCheck,
  ShieldCheck,
  Users,
  DollarSign,
  CheckCircle2,
  X,
  ChevronDown,
  FileText,
  Sparkles,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { setLoading } from "../../redux/slices/loadingSlice";
import {
  adminActivateLeaderIdApi,
  getAdminActivatedLeadersApi,
  getAllUsersList,
} from "../../api/admin.api";
import { maskWalletAddress } from "../../utils/additionalFunc";
import { escapeHtml } from "../../utils/payoutForm";
import DataTable from "../../components/Screen/UserPanel/DataTable";

const AdminLeaderActivation = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const preselectedUser = location?.state?.user || null;

  const [usersList, setUsersList] = useState([]);
  const [leadersHistory, setLeadersHistory] = useState([]);
  const [summary, setSummary] = useState({
    totalActivatedLeaders: 0,
    totalSelfActivationDisplayValue: 0,
    totalRealTeamBusinessGenerated: 0,
  });

  const [selectedUser, setSelectedUser] = useState(preselectedUser);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [remark, setRemark] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const dropdownRef = useRef(null);

  const fetchData = async () => {
    try {
      dispatch(setLoading(true));
      const [usersRes, leadersRes] = await Promise.all([
        getAllUsersList(),
        getAdminActivatedLeadersApi(),
      ]);

      const rawUsers = Array.isArray(usersRes?.data?.users)
        ? usersRes.data.users
        : Array.isArray(usersRes?.data)
        ? usersRes.data
        : [];
      setUsersList(rawUsers);

      if (leadersRes?.success) {
        setLeadersHistory(Array.isArray(leadersRes.data) ? leadersRes.data : []);
        if (leadersRes.summary) {
          setSummary(leadersRes.summary);
        }
      }
    } catch (err) {
      console.error("AdminLeaderActivation fetch error:", err);
      toast.error("Failed to load users or leader activations");
    } finally {
      dispatch(setLoading(false));
    }
  };

  useEffect(() => {
    fetchData();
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

  const inactiveUsers = usersList.filter((u) => !u?.active?.isActive);
  const filteredUsers = inactiveUsers.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (u?.username || "").toLowerCase().includes(q) ||
      (u?.id || "").toLowerCase().includes(q) ||
      (u?.email || "").toLowerCase().includes(q) ||
      (u?.account || "").toLowerCase().includes(q)
    );
  });

  const handleActivateLeader = async (e) => {
    e.preventDefault();
    if (!selectedUser?._id) {
      toast.warning("Please select an inactive user to activate as a Leader.");
      return;
    }

    const confirm = await Swal.fire({
      title: `Activate Leader ID ($25)?`,
      html: `
        <div style="text-align:left;font-size:13px;line-height:1.6;">
          <p><strong>User:</strong> ${escapeHtml(selectedUser.username || "—")} (${escapeHtml(selectedUser.id || "—")})</p>
          <p><strong>Display Package:</strong> $25 Lifetime Node Subscription</p>
          <hr style="margin:8px 0;border-color:#334155;" />
          <p style="color:#fbbf24;">• Does <strong>NOT</strong> count business or pay commission/matching for Sponsor or any Upline.</p>
          <p style="color:#34d399;">• Leader can immediately build their team &amp; earn all incomes (10-Level, 50% Binary Matching, Booster) on real $25 investments in their own team.</p>
        </div>
      `,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#10B981",
      cancelButtonColor: "#475569",
      confirmButtonText: "Yes, Activate Leader ($25)",
    });

    if (!confirm.isConfirmed) return;

    try {
      setSubmitting(true);
      dispatch(setLoading(true));
      const res = await adminActivateLeaderIdApi({
        userId: selectedUser._id,
        remark: remark.trim() || undefined,
      });

      if (res?.success) {
        await Swal.fire({
          icon: "success",
          title: "Leader ID Activated!",
          text: res.message || "Leader ID activated with $25 (zero upline business counted).",
          confirmButtonColor: "#10B981",
        });
        setSelectedUser(null);
        setRemark("");
        setSearchQuery("");
        fetchData();
      } else {
        toast.error(res?.message || "Failed to activate leader ID");
      }
    } catch (err) {
      toast.error(err?.message || "Server error while activating leader ID");
    } finally {
      setSubmitting(false);
      dispatch(setLoading(false));
    }
  };

  const columns = [
    {
      header: "#",
      accessor: "_id",
      cell: (_row, idx) => <span className="text-slate-400 font-mono text-xs">{idx + 1}</span>,
    },
    {
      header: "Leader ID",
      accessor: "id",
      cell: (row) => (
        <span className="font-mono font-bold text-cyan-300 text-xs">{row?.id || "—"}</span>
      ),
      searchValue: (row) => `${row?.id || ""} ${row?.username || ""}`,
    },
    {
      header: "Username / Email",
      accessor: "username",
      cell: (row) => (
        <div>
          <p className="text-white font-semibold text-xs">{row?.username || "—"}</p>
          <p className="text-slate-400 text-[11px]">{row?.email || "—"}</p>
        </div>
      ),
    },
    {
      header: "Sponsor",
      accessor: "sponsor",
      cell: (row) =>
        row?.sponsor ? (
          <div className="text-xs">
            <p className="text-slate-200 font-medium">{row.sponsor.username || "—"}</p>
            <p className="text-[11px] text-slate-400 font-mono">{row.sponsor.id || ""}</p>
          </div>
        ) : (
          <span className="text-xs text-slate-500">Root / None</span>
        ),
    },
    {
      header: "ID Status ($25 Display)",
      accessor: "investment",
      cell: (row) => (
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-[11px] font-bold">
            <Crown className="w-3 h-3 text-amber-400" />
            ${Number(row?.investment || 25).toFixed(0)} Leader Active
          </span>
          <p className="text-[10px] text-amber-300/90 font-mono">
            Upline Counted: $0.00
          </p>
        </div>
      ),
    },
    {
      header: "Own Team / Real Business",
      accessor: "realTeamBusiness",
      cell: (row) => (
        <div className="text-xs space-y-0.5">
          <p className="text-emerald-400 font-bold font-mono">
            ${Number(row?.realTeamBusiness || 0).toFixed(2)} Real Vol
          </p>
          <p className="text-[11px] text-slate-400">
            Directs: {row?.directsCount ?? 0} • Team: {row?.totalTeam ?? 0}
          </p>
        </div>
      ),
    },
    {
      header: "Activated On",
      accessor: "adminActivatedAt",
      cell: (row) => (
        <div className="text-xs text-slate-300">
          <p>
            {row?.adminActivatedAt
              ? new Date(row.adminActivatedAt).toLocaleDateString()
              : "—"}
          </p>
          <p className="text-[10px] text-slate-500 truncate max-w-[180px]">
            {row?.adminActivationRemark || ""}
          </p>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 pt-4 pb-12 text-white">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/15 border border-purple-500/40 text-purple-300 text-xs font-mono font-bold mb-2">
            <Crown className="w-3.5 h-3.5 text-amber-400" />
            <span>LEADER ID ACTIVATION MODULE • ZERO UPLINE BUSINESS</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Admin Leader ID Activation ($25)
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm mt-1 max-w-3xl">
            Activate leader accounts with the $25 package view. The leader builds their own real team and earns full Level, Binary Matching &amp; Booster income on real $25 team investments — while their own admin-activated $25 is NOT counted as business for their sponsor or any upline.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchData}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-2 self-start cursor-pointer transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[#111622] border border-purple-500/30">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Total Admin-Activated Leaders</span>
            <Crown className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-white mt-2 font-mono">
            {summary.totalActivatedLeaders ?? leadersHistory.length}
          </p>
          <p className="text-[11px] text-purple-300 mt-1">
            Each displays $25 Active ID
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#111622] border border-amber-500/30">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Upline Business Counted</span>
            <ShieldCheck className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-black text-amber-300 mt-2 font-mono">$0.00</p>
          <p className="text-[11px] text-slate-400 mt-1">
            Zero sponsor/upline commissions or pool volume added
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-[#111622] border border-emerald-500/30">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Real Team Business Generated</span>
            <DollarSign className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-black text-emerald-400 mt-2 font-mono">
            ${Number(summary.totalRealTeamBusinessGenerated || 0).toFixed(2)}
          </p>
          <p className="text-[11px] text-emerald-300/80 mt-1">
            100% real downline investments count normally
          </p>
        </div>
      </div>

      {/* Rules Alert */}
      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/35 flex items-start gap-3">
        <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-slate-200 space-y-1 leading-relaxed">
          <p className="font-bold text-amber-300">How Leader ID Activation ($25) Works vs Add Fund:</p>
          <ul className="list-disc pl-4 space-y-0.5 text-slate-300">
            <li><strong>Add Fund Module</strong> stays unchanged for real fund/package investments that pay uplines.</li>
            <li><strong>Leader Activation ($25)</strong> marks the selected leader&apos;s ID as <strong>$25 Active</strong> without generating Direct, Level, Binary Volume, or Pool turnover for their Sponsor or Uplines.</li>
            <li>When the Leader brings their <strong>own real team ($25 investments)</strong>, the Leader receives <strong>100% same incomes</strong> (10-Level 30%, Binary 1:1 50%, Community Booster, Node Wonder Referral).</li>
          </ul>
        </div>
      </div>

      {/* Activation Form */}
      <form
        onSubmit={handleActivateLeader}
        className="p-6 rounded-2xl bg-[#111622] border border-slate-800 space-y-5"
      >
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <UserCheck className="w-5 h-5 text-emerald-400" />
          <h2 className="text-base font-bold text-white">Activate Leader Account ($25)</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* User Selector Dropdown */}
          <div className="space-y-2" ref={dropdownRef}>
            <label className="text-xs font-semibold text-slate-300 block">
              Select Inactive User / Leader <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setIsDropdownOpen((prev) => !prev)}
                className="w-full px-4 py-3 rounded-xl bg-[#0b0e14] border border-slate-700 hover:border-cyan-500/50 text-left flex items-center justify-between gap-2 text-sm cursor-pointer transition"
              >
                {selectedUser ? (
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                      {selectedUser.id}
                    </span>
                    <span className="font-semibold text-white truncate">
                      {selectedUser.username}
                    </span>
                    <span className="text-xs text-slate-400 truncate">
                      ({selectedUser.email || maskWalletAddress(selectedUser.account)})
                    </span>
                  </div>
                ) : (
                  <span className="text-slate-400 text-xs">
                    Search &amp; select an inactive user ({inactiveUsers.length} inactive)...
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
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                </div>
              </button>

              {isDropdownOpen && (
                <div className="absolute z-40 mt-2 w-full rounded-xl bg-[#0b0e14] border border-slate-700 shadow-2xl overflow-hidden">
                  <div className="p-2.5 border-b border-slate-800 flex items-center gap-2">
                    <Search className="w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search username, ID, email, wallet..."
                      className="w-full bg-transparent text-xs text-white placeholder-slate-500 outline-none"
                      autoFocus
                    />
                  </div>
                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/60">
                    {filteredUsers.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500">
                        No inactive users matching &quot;{searchQuery}&quot;.
                      </div>
                    ) : (
                      filteredUsers.slice(0, 50).map((u) => (
                        <button
                          key={u._id}
                          type="button"
                          onClick={() => {
                            setSelectedUser(u);
                            setIsDropdownOpen(false);
                          }}
                          className="w-full px-3.5 py-2.5 text-left hover:bg-slate-800/70 flex items-center justify-between gap-2 transition cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-white truncate">
                              {u.username}{" "}
                              <span className="font-mono text-cyan-400">({u.id})</span>
                            </p>
                            <p className="text-[11px] text-slate-400 truncate">
                              {u.email || maskWalletAddress(u.account)} • Sponsor:{" "}
                              {u?.sponsor?.username || "None"}
                            </p>
                          </div>
                          <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30 shrink-0">
                            Inactive
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Fixed $25 Package Box */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300 block">
              Activation Package (Displayed on Leader Account)
            </label>
            <div className="px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <div>
                  <p className="text-xs font-bold text-white">
                    Lifetime Node Subscription ($25)
                  </p>
                  <p className="text-[11px] text-emerald-300">
                    Zero upline business • Leader earns on real downline $25
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 font-black text-xs font-mono">
                $25
              </span>
            </div>
          </div>
        </div>

        {/* Remark */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-slate-400" />
            <span>Admin Remark (Optional)</span>
          </label>
          <input
            type="text"
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            placeholder="e.g. Top Leader Onboarding ID Activation ($25 — Zero Upline Business)"
            className="w-full px-4 py-2.5 rounded-xl bg-[#0b0e14] border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting || !selectedUser}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs sm:text-sm flex items-center gap-2 cursor-pointer transition shadow-lg"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {submitting ? "Activating Leader ID..." : "Activate Leader ID ($25)"}
            </span>
          </button>
        </div>
      </form>

      {/* Activated Leaders Table */}
      <DataTable
        title="Admin-Activated Leader Accounts ($25 • Zero Upline Business)"
        columns={columns}
        data={leadersHistory}
        pageSize={10}
      />
    </div>
  );
};

export default AdminLeaderActivation;
