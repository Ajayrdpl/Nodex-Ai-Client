import React, { useEffect, useState, useCallback } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import {
  ArrowDownLeft,
  Clock,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  RefreshCw,
  Search,
  DollarSign,
  ExternalLink,
} from "lucide-react";

import DataTable from "../../components/Screen/UserPanel/DataTable";
import { setLoading } from "../../redux/slices/loadingSlice";
import {
  getAdminNodeWonderWithdrawalHistoryApi,
  approveWithdrawal,
  rejectWithdrawal,
} from "../../api/admin.api";
import { maskWalletAddress } from "../../utils/additionalFunc";
import { escapeHtml, isValidPayoutHash, PAYOUT_HASH_ERROR } from "../../utils/payoutForm";

const AdminNodeWonderWithdrawalHistory = () => {
  const dispatch = useDispatch();

  const [withdrawals, setWithdrawals] = useState([]);
  const [summary, setSummary] = useState({
    totalRequested: 0,
    totalPending: 0,
    totalCompleted: 0,
    totalCancelled: 0,
    totalFee: 0,
    totalNetPaid: 0,
    totalRecords: 0,
  });
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(
    async (isManual = false) => {
      try {
        if (isManual) setRefreshing(true);
        else dispatch(setLoading(true));

        const res = await getAdminNodeWonderWithdrawalHistoryApi({
          page: 1,
          limit: 200,
          status: statusFilter,
          search: searchQuery.trim(),
        });

        if (res?.success) {
          const list = Array.isArray(res?.data?.history)
            ? res.data.history
            : Array.isArray(res?.data?.withdrawals)
            ? res.data.withdrawals
            : Array.isArray(res?.data)
            ? res.data
            : [];
          setWithdrawals(list);
          if (res?.summary || res?.data) {
            setSummary({
              totalRequested: Number(res?.summary?.totalRequested ?? res?.data?.totalRequested ?? 0),
              totalPending: Number(res?.summary?.totalPending ?? res?.data?.totalPending ?? 0),
              totalCompleted: Number(res?.summary?.totalCompleted ?? res?.data?.totalCompleted ?? 0),
              totalCancelled: Number(res?.summary?.totalCancelled ?? res?.data?.totalCancelled ?? 0),
              totalFee: Number(res?.summary?.totalFee ?? res?.data?.totalFee ?? 0),
              totalNetPaid: Number(res?.summary?.totalNetPaid ?? res?.data?.totalNetPaid ?? 0),
              totalRecords: Number(res?.summary?.totalRecords ?? list.length),
            });
          }
        } else {
          setWithdrawals([]);
        }
      } catch (err) {
        toast.error("Failed to fetch Node Wonder withdrawal history");
      } finally {
        dispatch(setLoading(false));
        setRefreshing(false);
      }
    },
    [dispatch, statusFilter, searchQuery]
  );

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCopy = (text, id) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Copied to clipboard!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleApprove = async (row) => {
    const gross = Number(row?.investment || row?.requestedAmount || 0);
    const fee = Number(row?.gasFee ?? gross * 0.1);
    const net = Number(row?.exchangeAmount ?? row?.netAmount ?? gross - fee);
    const wallet = row?.clientAddress || row?.user?.account || "";

    const { value: formValues } = await Swal.fire({
      title: "Approve Node Wonder Withdrawal",
      html: `
        <div style="text-align:left;font-size:12px;color:#cbd5e1;">
          <p><strong>User:</strong> ${escapeHtml(row?.user?.username || "—")} (${escapeHtml(row?.user?.id || "—")})</p>
          <p><strong>Gross:</strong> $${gross.toFixed(2)} | <strong>10% Fee:</strong> $${fee.toFixed(2)} | <strong style="color:#34d399;">Net Payout: $${net.toFixed(2)}</strong></p>
          <p style="word-break:break-all;"><strong>Wallet:</strong> ${escapeHtml(wallet)}</p>
        </div>
        <input id="nw-tx-hash" class="swal2-input" placeholder="Transaction Hash (Optional)" />
        <input id="nw-tx-remark" class="swal2-input" placeholder="Admin Remark (Optional)" />
      `,
      background: "#0f172a",
      color: "#f8fafc",
      showCancelButton: true,
      confirmButtonText: "Confirm Approve & Paid",
      confirmButtonColor: "#10b981",
      preConfirm: () => {
        const txHash = document.getElementById("nw-tx-hash")?.value.trim() || "";
        if (!isValidPayoutHash(txHash)) {
          Swal.showValidationMessage(PAYOUT_HASH_ERROR);
          return false;
        }
        return { txHash, remark: document.getElementById("nw-tx-remark")?.value || "" };
      },
    });

    if (!formValues) return;

    const res = await approveWithdrawal(
      {
        id: row._id,
        withdrawalId: row._id,
        status: "Approved",
        txHash: formValues.txHash,
        remark: formValues.remark,
      },
      formValues.txHash
    );
    if (res?.success) {
      toast.success(res.message || "Node Wonder withdrawal approved!");
      fetchData(true);
    } else {
      toast.error(res?.message || "Failed to approve withdrawal");
    }
  };

  const handleReject = async (row) => {
    const { isConfirmed, value: reason } = await Swal.fire({
      title: "Reject & Refund Withdrawal?",
      input: "text",
      inputPlaceholder: "Optional rejection reason",
      background: "#0f172a",
      color: "#f8fafc",
      showCancelButton: true,
      confirmButtonText: "Reject & Refund",
      confirmButtonColor: "#ef4444",
    });
    if (!isConfirmed) return;

    const res = await rejectWithdrawal(row._id, reason || "Rejected by Admin");
    if (res?.success) {
      toast.success(res.message || "Withdrawal rejected and refunded!");
      fetchData(true);
    } else {
      toast.error(res?.message || "Failed to reject withdrawal");
    }
  };

  const columns = [
    {
      header: "S/N",
      accessor: "_id",
      cell: (_, idx) => <span className="text-slate-400">{idx + 1}</span>,
    },
    {
      header: "Request ID",
      accessor: "id",
      cell: (row) => (
        <div className="flex items-center gap-1.5 font-mono text-xs text-cyan-300 font-semibold">
          <span>{row?.id || row?._id?.slice(-8)}</span>
          <button
            type="button"
            onClick={() => handleCopy(row?.id || row?._id, row?._id)}
            className="text-slate-500 hover:text-cyan-300 cursor-pointer"
          >
            {copiedId === row?._id ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
          </button>
        </div>
      ),
    },
    {
      header: "User",
      accessor: "user.username",
      cell: (row) => (
        <div>
          <div className="font-semibold text-white">{row?.user?.username || "—"}</div>
          <div className="text-[11px] font-mono text-purple-300">
            {row?.user?.id || row?.user?.referralLink || "—"}
          </div>
        </div>
      ),
    },
    {
      header: "Gross ($)",
      accessor: "investment",
      cell: (row) => (
        <span className="font-mono font-bold text-white">
          ${Number(row?.investment || row?.requestedAmount || 0).toFixed(2)}
        </span>
      ),
    },
    {
      header: "10% Fee",
      accessor: "gasFee",
      cell: (row) => (
        <span className="font-mono text-rose-400">
          -${Number(row?.gasFee || 0).toFixed(2)}
        </span>
      ),
    },
    {
      header: "Net Payout",
      accessor: "exchangeAmount",
      cell: (row) => (
        <span className="font-mono font-bold text-emerald-400">
          ${Number(row?.exchangeAmount ?? row?.netAmount ?? 0).toFixed(2)}
        </span>
      ),
    },
    {
      header: "Wallet",
      accessor: "clientAddress",
      cell: (row) => {
        const addr = row?.clientAddress || row?.user?.account || "";
        return (
          <div className="flex items-center gap-1.5 font-mono text-xs text-slate-300">
            <span title={addr}>{maskWalletAddress(addr)}</span>
            {addr && (
              <button
                type="button"
                onClick={() => handleCopy(addr, `addr-${row._id}`)}
                className="text-slate-500 hover:text-cyan-300 cursor-pointer"
              >
                {copiedId === `addr-${row._id}` ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
              </button>
            )}
          </div>
        );
      },
    },
    {
      header: "Status",
      accessor: "status",
      cell: (row) => {
        const st = String(row?.status || "Pending");
        const lower = st.toLowerCase();
        const cls =
          lower === "completed" || lower === "approved"
            ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30"
            : lower === "cancelled" || lower === "rejected"
            ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
            : "bg-amber-500/15 text-amber-300 border-amber-500/30";
        return (
          <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${cls}`}>
            {st}
          </span>
        );
      },
    },
    {
      header: "Date / Hash",
      accessor: "createdAt",
      cell: (row) => (
        <div className="text-[11px] space-y-0.5">
          <div className="text-slate-300">
            {row?.createdAt ? new Date(row.createdAt).toLocaleString() : "—"}
          </div>
          {row?.hash && row.hash.startsWith("0x") && (
            <a
              href={`https://bscscan.com/tx/${row.hash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-cyan-400 hover:underline inline-flex items-center gap-1 font-mono"
            >
              <span>{maskWalletAddress(row.hash)}</span>
              <ExternalLink size={10} />
            </a>
          )}
        </div>
      ),
    },
    {
      header: "Action",
      accessor: "_id",
      cell: (row) => {
        const isPending = String(row?.status || "").toLowerCase() === "pending";
        if (!isPending) {
          return <span className="text-[11px] text-slate-400 font-mono">Processed</span>;
        }
        return (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleApprove(row)}
              className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold cursor-pointer"
            >
              Approve
            </button>
            <button
              type="button"
              onClick={() => handleReject(row)}
              className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 text-[11px] font-bold cursor-pointer"
            >
              Reject
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5 mt-3 pb-10 text-white w-full overflow-x-hidden">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#1a0b2e] via-[#10061e] to-[#080412] border border-purple-500/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-purple-300 font-bold">
            Admin Console • Node Wonder Loop Withdrawals
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-white font-['Orbitron',monospace] mt-1">
            Node Wonder Withdrawal History
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Track and approve/reject all Node Wonder Loop profit withdrawals ($50 cycle net &amp; 5% referral payouts).
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchData(true)}
          disabled={refreshing}
          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-[#111622] border border-slate-800 p-4">
          <div className="text-xs text-slate-400 flex items-center justify-between">
            <span>Total NW Requested</span>
            <ArrowDownLeft className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-xl font-bold font-mono mt-1">
            ${Number(summary.totalRequested || 0).toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-400">{summary.totalRecords || 0} Requests</div>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-amber-500/30 p-4">
          <div className="text-xs text-amber-300 flex items-center justify-between">
            <span>Pending NW Withdrawals</span>
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-xl font-bold font-mono text-amber-300 mt-1">
            ${Number(summary.totalPending || 0).toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-400">Awaiting Admin Action</div>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-emerald-500/30 p-4">
          <div className="text-xs text-emerald-300 flex items-center justify-between">
            <span>Completed NW Payouts</span>
            <CheckCircle2 className="w-4 h-4" />
          </div>
          <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
            ${Number(summary.totalCompleted || 0).toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-400">Net Paid: ${Number(summary.totalNetPaid || 0).toFixed(2)}</div>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-rose-500/30 p-4">
          <div className="text-xs text-rose-300 flex items-center justify-between">
            <span>10% Admin Charges</span>
            <DollarSign className="w-4 h-4" />
          </div>
          <div className="text-xl font-bold font-mono text-rose-300 mt-1">
            ${Number(summary.totalFee || 0).toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-400">Rejected: ${Number(summary.totalCancelled || 0).toFixed(2)}</div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {["ALL", "Pending", "Completed", "Cancelled"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                statusFilter === st
                  ? "bg-purple-500 text-white"
                  : "bg-[#111622] border border-slate-800 text-slate-400"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search user, NDX ID, TX ID..."
            className="w-full bg-[#111622] border border-slate-800 rounded-xl pl-8 pr-3 py-2 text-xs text-white outline-none focus:border-purple-500"
          />
        </div>
      </div>

      <DataTable
        title="Node Wonder Withdrawal Ledger"
        columns={columns}
        data={withdrawals}
        pageSize={15}
      />
    </div>
  );
};

export default AdminNodeWonderWithdrawalHistory;
