import React, { useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import {
  Zap,
  Search,
  Users,
  ShieldCheck,
  RefreshCw,
  ChevronDown,
  X,
  AlertTriangle,
  PlusCircle,
  MinusCircle,
} from "lucide-react";

import { setLoading } from "../../redux/slices/loadingSlice";
import {
  getAllUsersList,
  getDigitalPowerOverviewApi,
  grantDigitalPowerLegApi,
} from "../../api/admin.api";
import { maskWalletAddress } from "../../utils/additionalFunc";
import DataTable from "../../components/Screen/UserPanel/DataTable";

const AdminDigitalPowerLeg = () => {
  const dispatch = useDispatch();

  const [usersList, setUsersList] = useState([]);
  const [holders, setHolders] = useState([]);
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState({
    activeHoldersCount: 0,
    totalActivePowerLeft: 0,
    totalActivePowerRight: 0,
    totalPowerMatchedPairs: 0,
  });

  const [selectedUser, setSelectedUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [leg, setLeg] = useState("LEFT");
  const [action, setAction] = useState("ADD"); // "ADD" | "SET" | "REMOVE"
  const [amount, setAmount] = useState("10000");
  const [remark, setRemark] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const dropdownRef = useRef(null);

  const fetchData = async () => {
    try {
      dispatch(setLoading(true));
      const [usersRes, powerRes] = await Promise.all([
        getAllUsersList(),
        getDigitalPowerOverviewApi(),
      ]);

      const rawUsers = Array.isArray(usersRes?.data?.users)
        ? usersRes.data.users
        : Array.isArray(usersRes?.data)
        ? usersRes.data
        : [];
      setUsersList(rawUsers);

      if (powerRes?.success) {
        const d = powerRes.data || {};
        setHolders(Array.isArray(d.holders) ? d.holders : []);
        setLogs(Array.isArray(d.logs) ? d.logs : []);
        if (d.summary) setSummary(d.summary);
      }
    } catch (err) {
      console.error("AdminDigitalPowerLeg fetch error:", err);
      toast.error("Failed to load Digital Power data");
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

  const filteredUsers = usersList.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (u?.username || "").toLowerCase().includes(q) ||
      (u?.id || "").toLowerCase().includes(q) ||
      (u?.referralLink || "").toLowerCase().includes(q) ||
      (u?.email || "").toLowerCase().includes(q) ||
      (u?.account || "").toLowerCase().includes(q)
    );
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const target = selectedUser?.id || selectedUser?._id || searchQuery.trim();
    if (!target) {
      toast.warning("Select a user first.");
      return;
    }
    const numAmt = Number(amount);
    if (!Number.isFinite(numAmt) || numAmt < 0 || (action !== "SET" && numAmt <= 0)) {
      toast.warning("Enter a valid power amount.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await grantDigitalPowerLegApi({
        userIdentifier: target,
        leg,
        action,
        amount: numAmt,
        remark,
      });
      if (res?.success) {
        toast.success(res.message);
        setRemark("");
        await fetchData();
        if (selectedUser && res.data) {
          setSelectedUser((prev) =>
            prev
              ? {
                  ...prev,
                  binary: {
                    ...(prev.binary || {}),
                    digitalPowerLeft: res.data.digitalPowerLeft,
                    digitalPowerRight: res.data.digitalPowerRight,
                  },
                }
              : prev
          );
        }
      } else {
        toast.error(res?.message || "Failed to update Digital Power");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickReset = async (holder, targetLeg) => {
    if (!window.confirm(`Reset ${targetLeg} Digital Power to $0 for ${holder.username}?`)) return;
    const res = await grantDigitalPowerLegApi({
      userIdentifier: holder._id,
      leg: targetLeg,
      action: "SET",
      amount: 0,
      remark: `Admin reset ${targetLeg} Digital Power to $0`,
    });
    if (res?.success) {
      toast.success(res.message);
      fetchData();
    } else {
      toast.error(res?.message || "Failed to reset power");
    }
  };

  const holderColumns = [
    {
      header: "Leader",
      accessor: "username",
      cell: (row) => (
        <div>
          <div className="font-semibold text-white">{row?.username || "—"}</div>
          <div className="text-[11px] font-mono text-cyan-300">{row?.id || "—"}</div>
        </div>
      ),
    },
    {
      header: "Left Power",
      accessor: "digitalPowerLeft",
      cell: (row) => (
        <div>
          <div className="font-mono font-bold text-cyan-300">
            ${Number(row?.digitalPowerLeft || 0).toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400">
            Real Carry: ${Number(row?.realCarryLeft || 0).toLocaleString()}
          </div>
        </div>
      ),
    },
    {
      header: "Right Power",
      accessor: "digitalPowerRight",
      cell: (row) => (
        <div>
          <div className="font-mono font-bold text-amber-300">
            ${Number(row?.digitalPowerRight || 0).toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400">
            Real Carry: ${Number(row?.realCarryRight || 0).toLocaleString()}
          </div>
        </div>
      ),
    },
    {
      header: "Matched Pairs",
      accessor: "powerPairsMatched",
      cell: (row) => (
        <div className="font-mono text-xs">
          <span className="text-emerald-400 font-bold">{row?.powerPairsMatched || 0} Power</span>
          <span className="text-slate-400 block text-[10px]">
            Total: {row?.totalPairsMatched || 0}
          </span>
        </div>
      ),
    },
    {
      header: "Quick Adjust",
      accessor: "_id",
      cell: (row) => (
        <div className="flex flex-wrap gap-1.5">
          {row.digitalPowerLeft > 0 && (
            <button
              type="button"
              onClick={() => handleQuickReset(row, "LEFT")}
              className="px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-[10px] font-bold cursor-pointer"
            >
              Reset Left
            </button>
          )}
          {row.digitalPowerRight > 0 && (
            <button
              type="button"
              onClick={() => handleQuickReset(row, "RIGHT")}
              className="px-2 py-1 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-[10px] font-bold cursor-pointer"
            >
              Reset Right
            </button>
          )}
        </div>
      ),
    },
  ];

  const logColumns = [
    {
      header: "Date",
      accessor: "createdAt",
      cell: (row) => (
        <span className="text-xs text-slate-300">
          {row?.createdAt ? new Date(row.createdAt).toLocaleString() : "—"}
        </span>
      ),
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
      header: "Leg",
      accessor: "leg",
      cell: (row) => (
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
            row?.leg === "LEFT"
              ? "bg-cyan-500/15 text-cyan-300"
              : "bg-amber-500/15 text-amber-300"
          }`}
        >
          {row?.leg}
        </span>
      ),
    },
    {
      header: "Action",
      accessor: "action",
      cell: (row) => (
        <span className="font-mono text-xs text-slate-200">
          {row?.action} (${Number(row?.amount || 0).toLocaleString()})
        </span>
      ),
    },
    {
      header: "Power Change",
      accessor: "newPower",
      cell: (row) => (
        <span className="font-mono text-xs text-emerald-400">
          ${Number(row?.previousPower || 0).toLocaleString()} → ${Number(row?.newPower || 0).toLocaleString()}
        </span>
      ),
    },
    {
      header: "Remark",
      accessor: "remark",
      cell: (row) => <span className="text-xs text-slate-400">{row?.remark || "—"}</span>,
    },
  ];

  return (
    <div className="space-y-5 mt-3 pb-10 text-white w-full overflow-x-hidden">
      {/* Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0e1e36] via-[#0b1526] to-[#080d18] border border-cyan-500/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px] font-mono font-bold uppercase mb-1.5">
            <Zap className="w-3.5 h-3.5" />
            <span>Binary Power Leg Engine • Matching Income Only</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white font-['Orbitron',monospace]">
            Digital Power Leg Management
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-3xl">
            Assign Digital Power (e.g. $10,000) to a leader&apos;s Left or Right leg. Real investments arriving on the opposite leg match against Digital Power for Binary Matching Income under the same 100-day rules.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchData}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Rules Guard Banner */}
      <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 flex items-start gap-3 text-xs text-amber-200">
        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <div className="font-bold text-amber-300 uppercase tracking-wider text-[11px]">
            Strict Digital Power Leg Rules Enforced Automatically:
          </div>
          <p className="text-slate-300 leading-relaxed">
            1) Does <strong>NOT</strong> count in Team Business, Total Investment, Deposits, 10-Level Income, Node Wonder, Bonanza Targets, or Pool Turnover. &nbsp;|&nbsp;
            2) Does <strong>NOT</strong> propagate to uplines. &nbsp;|&nbsp;
            3) Power <strong>NEVER</strong> matches Power — pairs form ONLY when Real $25 investment arrives on the opposite leg, paying <strong>ONLY Binary Matching Income (50% / 100-Day rule)</strong>.
          </p>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-[#111622] border border-slate-800 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Active Power Leaders</span>
            <Users className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-xl font-bold font-mono mt-1">{summary.activeHoldersCount || 0}</div>
        </div>
        <div className="rounded-2xl bg-[#111622] border border-cyan-500/30 p-4">
          <div className="text-xs text-cyan-300 flex items-center justify-between">
            <span>Remaining Left Power</span>
            <Zap className="w-4 h-4" />
          </div>
          <div className="text-xl font-bold font-mono text-cyan-300 mt-1">
            ${Number(summary.totalActivePowerLeft || 0).toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl bg-[#111622] border border-amber-500/30 p-4">
          <div className="text-xs text-amber-300 flex items-center justify-between">
            <span>Remaining Right Power</span>
            <Zap className="w-4 h-4" />
          </div>
          <div className="text-xl font-bold font-mono text-amber-300 mt-1">
            ${Number(summary.totalActivePowerRight || 0).toLocaleString()}
          </div>
        </div>
        <div className="rounded-2xl bg-[#111622] border border-emerald-500/30 p-4">
          <div className="text-xs text-emerald-300 flex items-center justify-between">
            <span>Power Pairs Matched</span>
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
            {summary.totalPowerMatchedPairs || 0} Pairs
          </div>
        </div>
      </div>

      {/* Assign Form + Holders List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl bg-[#111622] border border-slate-800 p-5 space-y-4"
        >
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Zap className="w-4 h-4 text-cyan-400" />
            <span>Assign / Adjust Digital Power Leg</span>
          </h2>

          {/* Searchable User Selector */}
          <div className="relative" ref={dropdownRef}>
            <label className="text-[11px] text-slate-400 block mb-1">
              Select Team Leader / Member *
            </label>
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3" />
              <input
                type="text"
                value={
                  selectedUser
                    ? `${selectedUser.username} (${selectedUser.id || selectedUser.referralLink || ""})`
                    : searchQuery
                }
                onFocus={() => setIsDropdownOpen(true)}
                onChange={(e) => {
                  setSelectedUser(null);
                  setSearchQuery(e.target.value);
                  setIsDropdownOpen(true);
                }}
                placeholder="Search NDX ID, username, wallet..."
                className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl pl-9 pr-14 py-2 text-xs text-white outline-none focus:border-cyan-500"
              />
              {selectedUser ? (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedUser(null);
                    setSearchQuery("");
                  }}
                  className="absolute right-8 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              ) : null}
              <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 pointer-events-none" />
            </div>

            {isDropdownOpen && (
              <div className="absolute z-40 mt-1 w-full max-h-60 overflow-y-auto rounded-xl bg-[#0b0e14] border border-slate-700 shadow-2xl divide-y divide-slate-800/80">
                {filteredUsers.slice(0, 40).map((u) => (
                  <button
                    key={u._id}
                    type="button"
                    onClick={() => {
                      setSelectedUser(u);
                      setSearchQuery("");
                      setIsDropdownOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-slate-800/80 transition flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">
                        {u.username}{" "}
                        <span className="font-mono text-cyan-300">({u.id || u.referralLink})</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        {maskWalletAddress(u.account)} • {u.active?.isActive ? "Active" : "Inactive"}
                      </div>
                    </div>
                    <div className="text-[10px] font-mono text-right shrink-0 text-slate-300">
                      <div>L Pwr: ${u.binary?.digitalPowerLeft || 0}</div>
                      <div>R Pwr: ${u.binary?.digitalPowerRight || 0}</div>
                    </div>
                  </button>
                ))}
                {filteredUsers.length === 0 && (
                  <div className="p-3 text-xs text-slate-400 text-center">No matching users.</div>
                )}
              </div>
            )}
          </div>

          {selectedUser && (
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono bg-[#0b0e14] border border-slate-800 rounded-xl p-3">
              <div>
                <span className="text-slate-400 block">Left Power / Real</span>
                <span className="text-cyan-300 font-bold">
                  ${selectedUser.binary?.digitalPowerLeft || 0} / ${(selectedUser.binary?.carryLeft || 0) + (selectedUser.binary?.leftVolume || 0)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Right Power / Real</span>
                <span className="text-amber-300 font-bold">
                  ${selectedUser.binary?.digitalPowerRight || 0} / ${(selectedUser.binary?.carryRight || 0) + (selectedUser.binary?.rightVolume || 0)}
                </span>
              </div>
            </div>
          )}

          {/* Leg & Action */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Target Binary Leg</label>
              <div className="grid grid-cols-2 gap-1.5">
                {["LEFT", "RIGHT"].map((side) => (
                  <button
                    key={side}
                    type="button"
                    onClick={() => setLeg(side)}
                    className={`py-2 rounded-xl text-xs font-bold cursor-pointer border transition ${
                      leg === side
                        ? side === "LEFT"
                          ? "bg-cyan-500 text-slate-950 border-cyan-400"
                          : "bg-amber-400 text-slate-950 border-amber-300"
                        : "bg-[#0b0e14] text-slate-300 border-slate-800"
                    }`}
                  >
                    {side}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Operation</label>
              <select
                value={action}
                onChange={(e) => setAction(e.target.value)}
                className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
              >
                <option value="ADD">Add Power (+)</option>
                <option value="SET">Set Exact Power (=)</option>
                <option value="REMOVE">Deduct Power (-)</option>
              </select>
            </div>
          </div>

          {/* Amount + Quick Presets */}
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Digital Power Amount ($ USD)</label>
            <input
              type="number"
              min="0"
              step="25"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-sm font-mono font-bold text-cyan-300 outline-none focus:border-cyan-500"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {[1000, 5000, 10000, 25000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(String(preset))}
                  className="px-2.5 py-1 rounded-lg bg-[#0b0e14] hover:bg-slate-800 border border-slate-800 text-[11px] font-mono text-slate-300 cursor-pointer"
                >
                  ${preset.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Remark (Optional)</label>
            <input
              type="text"
              value={remark}
              onChange={(e) => setRemark(e.target.value)}
              placeholder="e.g. Team Leader Left Power Leg ($10k)"
              className="w-full bg-[#0b0e14] border border-slate-800 rounded-xl px-3 py-2 text-xs text-white outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {action === "REMOVE" ? <MinusCircle className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
            <span>
              {submitting
                ? "Updating Power..."
                : `${action === "ADD" ? "Grant" : action === "REMOVE" ? "Deduct" : "Set"} $${Number(amount || 0).toLocaleString()} on ${leg} Leg`}
            </span>
          </button>
        </form>

        <div className="lg:col-span-7">
          <DataTable
            title="Leaders Holding Digital Power Leg"
            columns={holderColumns}
            data={holders}
            pageSize={8}
          />
        </div>
      </div>

      {/* Audit History */}
      <DataTable
        title="Digital Power Assignment Audit History"
        columns={logColumns}
        data={logs}
        pageSize={10}
      />
    </div>
  );
};

export default AdminDigitalPowerLeg;
