import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ArrowDownLeft,
  Clock,
  CheckCircle,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Download,
  RefreshCw,
  Search,
  ExternalLink,
  FileText,
  DollarSign,
  ShieldCheck,
  Info,
  Wallet,
} from "lucide-react";
import { setLoading } from "../../redux/slices/loadingSlice";
import { getAllUserWithdrawalHistory } from "../../api/user.api";
import { maskWalletAddress } from "../../utils/additionalFunc";
import { isToday } from "../../utils/helper";
import { AuthenticatedUserRouters } from "../../constants/routes";

const WITHDRAWAL_FEE_PERCENT = 10;

const WithdrawalHistory = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const navData = location?.state;
  const loggedUser = useSelector((state) => state?.isLoggedUser?.data);

  const [historyList, setHistoryList] = useState([]);
  const [totalWithdrawnApi, setTotalWithdrawnApi] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedText, setCopiedText] = useState(null);

  const fetchAllWithdrawalHistory = useCallback(
    async (isManual = false) => {
      try {
        if (isManual) setRefreshing(true);
        else dispatch(setLoading(true));

        const response = await getAllUserWithdrawalHistory();
        if (response?.success) {
          const raw = response.data || response;
          const list = Array.isArray(raw?.history)
            ? raw.history
            : Array.isArray(raw)
            ? raw
            : [];
          setHistoryList(list);
          if (raw?.totalWithdrawn !== undefined) {
            setTotalWithdrawnApi(Number(raw.totalWithdrawn || 0));
          }
        } else {
          setHistoryList([]);
        }

        if (isManual) {
          toast.success("Withdrawal history refreshed!");
        }
      } catch (err) {
        console.error("Failed to fetch withdrawal history:", err);
        toast.error("Failed to fetch withdrawal history");
      } finally {
        if (isManual) setRefreshing(false);
        else dispatch(setLoading(false));
      }
    },
    [dispatch]
  );

  useEffect(() => {
    fetchAllWithdrawalHistory();
  }, [fetchAllWithdrawalHistory]);

  const handleCopy = (text, label = "Text") => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    toast.success(`${label} copied to clipboard!`);
    setTimeout(() => setCopiedText(null), 2000);
  };

  // Summary metrics
  const stats = useMemo(() => {
    const baseList =
      navData === "today"
        ? historyList.filter((item) => item.createdAt && isToday(new Date(item.createdAt)))
        : historyList;

    let totalGross = 0;
    let totalFee = 0;
    let paidNet = 0;
    let pendingCount = 0;
    let approvedCount = 0;

    baseList.forEach((item) => {
      const gross = Number(item.investment || item.requestedAmount || item.amount || 0);
      const fee = Number(item.gasFee ?? (gross * WITHDRAWAL_FEE_PERCENT) / 100);
      const net = Number(item.exchangeAmount ?? item.netAmount ?? gross - fee);
      const st = String(item.status || "Pending").toLowerCase();

      totalGross += gross;
      totalFee += fee;

      if (st === "completed" || st === "approved") {
        approvedCount += 1;
        paidNet += net;
      } else if (st === "pending" || st === "processing") {
        pendingCount += 1;
      }
    });

    return {
      totalCount: baseList.length,
      pendingCount,
      approvedCount,
      totalGross,
      totalFee,
      paidNet: totalWithdrawnApi !== null && navData !== "today" && paidNet === 0 ? totalWithdrawnApi * 0.9 : paidNet,
    };
  }, [historyList, navData, totalWithdrawnApi]);

  const filteredHistory = useMemo(() => {
    const baseList =
      navData === "today"
        ? historyList.filter((item) => item.createdAt && isToday(new Date(item.createdAt)))
        : historyList;

    return baseList.filter((item) => {
      const status = String(item?.status || "Pending").toLowerCase();
      const isNw = Boolean(
        item?.isNodeWonderWithdrawal ||
          item?.withdrawalType === "NodeWonder" ||
          /Node Wonder/i.test(item?.remark || "")
      );
      if (statusFilter === "NODE_WONDER" && !isNw) return false;
      if (statusFilter === "PENDING" && status !== "pending" && status !== "processing") return false;
      if (statusFilter === "COMPLETED" && status !== "completed" && status !== "approved") return false;
      if (statusFilter === "CANCELLED" && status !== "cancelled" && status !== "rejected") return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const txId = String(item?.id || item?._id || "").toLowerCase();
        const addr = String(item?.clientAddress || item?.walletAddress || "").toLowerCase();
        const amount = String(item?.investment || item?.requestedAmount || item?.amount || "");
        const hash = String(item?.hash || "").toLowerCase();
        if (
          !txId.includes(query) &&
          !addr.includes(query) &&
          !amount.includes(query) &&
          !hash.includes(query)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [historyList, navData, statusFilter, searchQuery]);

  const handleExportCSV = () => {
    if (!filteredHistory.length) {
      toast.info("No records to export");
      return;
    }

    const headers = [
      "#",
      "Request ID",
      "Gross Amount ($)",
      "10% Admin Fee ($)",
      "Net Payout ($)",
      "Wallet Address",
      "Status",
      "Tx Hash",
      "Date",
    ];
    const rows = filteredHistory.map((item, idx) => {
      const gross = Number(item.investment || item.requestedAmount || item.amount || 0);
      const fee = Number(item.gasFee ?? (gross * WITHDRAWAL_FEE_PERCENT) / 100);
      const net = Number(item.exchangeAmount ?? item.netAmount ?? gross - fee);
      return [
        idx + 1,
        item.id || item._id || "",
        gross.toFixed(2),
        fee.toFixed(2),
        net.toFixed(2),
        item.clientAddress || item.walletAddress || item.account || "",
        item.status || "Pending",
        item.hash || "",
        item.createdAt ? new Date(item.createdAt).toLocaleString().replace(/,/g, "") : "",
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `withdrawal_history_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-3 sm:p-5 md:p-6 max-w-[1400px] mx-auto space-y-5 sm:space-y-6 text-slate-100 font-sans">
      {/* Executive Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#020817] via-[#08152c] to-[#020817] border border-cyan-500/30 shadow-[0_0_30px_rgba(0,210,255,0.12)] p-4 sm:p-6 md:p-7">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 flex items-center gap-1.5 shadow-[0_0_12px_rgba(0,210,255,0.3)]">
                <Clock className="w-3.5 h-3.5" /> Withdrawal Ledger
              </span>
              <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> Min $10 • 10% Admin Charge
              </span>
              {navData === "today" && (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  Showing Today Only
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-white font-['Orbitron',sans-serif] tracking-wide">
              Withdrawal History & Status Tracker
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Complete record of all your withdrawal requests, <strong className="text-amber-400">10% Admin Fee</strong> deductions,{" "}
              <strong className="text-emerald-400">90% Net Payouts</strong>, and manual blockchain transaction hashes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => navigate(AuthenticatedUserRouters.WITHDRAW)}
              className="px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black rounded-2xl text-xs font-black uppercase tracking-wider transition flex items-center gap-2 shadow-[0_0_15px_rgba(0,210,255,0.35)] cursor-pointer active:scale-95"
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              <span>New Withdrawal</span>
            </button>

            <button
              onClick={() => fetchAllWithdrawalHistory(true)}
              disabled={refreshing}
              className="px-4 py-2.5 bg-[#09172f]/90 hover:bg-[#0d2247] text-cyan-300 hover:text-white border border-cyan-500/30 hover:border-cyan-400 rounded-2xl text-xs font-bold transition flex items-center gap-2 cursor-pointer active:scale-95"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-cyan-400" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* 4 Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-4 mt-4 border-t border-cyan-500/20">
          <div className="p-3.5 rounded-2xl bg-[#09172f]/70 border border-cyan-500/25">
            <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
              <span>Total Requests</span>
              <Wallet className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-1.5 text-lg sm:text-2xl font-black text-white font-['Orbitron',sans-serif]">
              {stats.totalCount}
            </div>
            <div className="text-[10px] text-cyan-400/80 font-mono mt-0.5">
              {stats.pendingCount} Pending • {stats.approvedCount} Paid
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#09172f]/70 border border-amber-500/25">
            <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
              <span>Gross Requested</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="mt-1.5 text-lg sm:text-2xl font-black text-amber-400 font-['Orbitron',sans-serif]">
              ${stats.totalGross.toFixed(2)}
            </div>
            <div className="text-[10px] text-amber-400/80 font-mono mt-0.5">Total Requested Volume</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#09172f]/70 border border-rose-500/25">
            <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
              <span>10% Admin Charges</span>
              <Info className="w-4 h-4 text-rose-400" />
            </div>
            <div className="mt-1.5 text-lg sm:text-2xl font-black text-rose-400 font-['Orbitron',sans-serif]">
              ${stats.totalFee.toFixed(2)}
            </div>
            <div className="text-[10px] text-rose-400/80 font-mono mt-0.5">Platform Charge Deducted</div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#09172f]/70 border border-emerald-500/25">
            <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
              <span>Net Paid Out (90%)</span>
              <CheckCircle className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-1.5 text-lg sm:text-2xl font-black text-emerald-400 font-['Orbitron',sans-serif]">
              ${stats.paidNet.toFixed(2)}
            </div>
            <div className="text-[10px] text-emerald-400/80 font-mono mt-0.5">Approved Net USDT</div>
          </div>
        </div>
      </div>

      {/* History Table Card */}
      <div className="rounded-3xl bg-[#08152c]/90 border border-cyan-500/25 p-5 sm:p-7 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-800/80 pb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2 font-['Orbitron',sans-serif]">
              <Clock className="w-5 h-5 text-cyan-400" /> All Withdrawal Transactions ({filteredHistory.length})
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Filter by status or search by Request ID, wallet address, amount, or Tx hash.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { key: "ALL", label: "ALL" },
              { key: "NODE_WONDER", label: "NODE WONDER" },
              { key: "PENDING", label: "PENDING" },
              { key: "COMPLETED", label: "PAID" },
              { key: "CANCELLED", label: "REJECTED" },
            ].map((st) => (
              <button
                key={st.key}
                onClick={() => setStatusFilter(st.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono transition cursor-pointer ${
                  statusFilter === st.key
                    ? "bg-cyan-500 text-black shadow-[0_0_10px_rgba(0,210,255,0.4)]"
                    : "bg-[#030914] text-slate-400 hover:text-white border border-slate-800"
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search Input */}
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by ID, Address, Amount, or Hash..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#030914] border border-slate-800 focus:border-cyan-500/50 rounded-2xl py-2.5 pl-10 pr-4 text-xs sm:text-sm text-white placeholder:text-slate-600 focus:outline-none transition"
          />
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-[#030914]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[#09172f]/80 text-slate-400 uppercase tracking-wider text-[11px] font-bold border-b border-slate-800">
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Request ID</th>
                <th className="py-3 px-4">Gross Amount</th>
                <th className="py-3 px-4">10% Admin Fee</th>
                <th className="py-3 px-4">Net Payout</th>
                <th className="py-3 px-4">Receiving Wallet</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Date & Time</th>
                <th className="py-3 px-4">Payment TxID / Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-500">
                    <FileText className="w-8 h-8 mx-auto text-slate-600 mb-2 opacity-50" />
                    <p className="text-sm font-semibold">No withdrawal records found.</p>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {statusFilter !== "ALL"
                        ? `No records under "${statusFilter}" filter.`
                        : "Submit a withdrawal request to see your history here."}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredHistory.map((item, idx) => {
                  const gross = Number(item.investment || item.requestedAmount || item.amount || 0);
                  const fee = Number(item.gasFee ?? (gross * WITHDRAWAL_FEE_PERCENT) / 100);
                  const net = Number(item.exchangeAmount ?? item.netAmount ?? gross - fee);
                  const rawStatus = String(item.status || "Pending").toLowerCase();
                  const isPending = rawStatus === "pending" || rawStatus === "processing";
                  const isApproved = rawStatus === "completed" || rawStatus === "approved";
                  const isCancelled = rawStatus === "cancelled" || rawStatus === "rejected";
                  const addr = item.clientAddress || item.walletAddress || item.account || loggedUser?.account || "";
                  const txId = item.id || item._id || "WITH-ID";
                  const isNodeWonderRow = Boolean(
                    item?.isNodeWonderWithdrawal ||
                      item?.withdrawalType === "NodeWonder" ||
                      /Node Wonder/i.test(item?.remark || "")
                  );

                  return (
                    <tr key={item._id || item.id || idx} className="hover:bg-[#09172f]/40 transition duration-150">
                      <td className="py-3.5 px-4 text-slate-500 font-mono">{idx + 1}</td>

                      <td className="py-3.5 px-4 font-mono font-bold text-cyan-300">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span>{txId}</span>
                          {isNodeWonderRow && (
                            <span className="px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 text-[9px] font-bold uppercase">
                              Node Wonder
                            </span>
                          )}
                          <button
                            onClick={() => handleCopy(txId, "Request ID")}
                            className="text-slate-500 hover:text-cyan-400 transition cursor-pointer"
                            title="Copy Request ID"
                          >
                            {copiedText === txId ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                          </button>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-bold text-white font-mono">${gross.toFixed(2)}</td>

                      <td className="py-3.5 px-4 font-mono font-semibold text-rose-400">-${fee.toFixed(2)}</td>

                      <td className="py-3.5 px-4 font-mono font-black text-emerald-400 text-sm">${net.toFixed(2)}</td>

                      <td className="py-3.5 px-4 font-mono text-slate-300">
                        <div className="flex items-center gap-1.5">
                          <span title={addr}>{maskWalletAddress(addr)}</span>
                          {addr && (
                            <button
                              onClick={() => handleCopy(addr, "Address")}
                              className="text-slate-500 hover:text-cyan-400 transition cursor-pointer"
                              title="Copy Address"
                            >
                              {copiedText === addr ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        {isPending && (
                          <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 inline-flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                            Pending Approval
                          </span>
                        )}
                        {isApproved && (
                          <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 inline-flex items-center gap-1.5">
                            <CheckCircle2 size={12} />
                            Paid / Approved
                          </span>
                        )}
                        {isCancelled && (
                          <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 inline-flex items-center gap-1.5">
                            <XCircle size={12} />
                            Rejected & Refunded
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-slate-400 text-[11px]">
                        {item.createdAt ? new Date(item.createdAt).toLocaleString() : "—"}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-[11px]">
                        {item.hash && item.hash !== "—" ? (
                          <div className="flex items-center gap-1 text-cyan-300">
                            <span className="truncate max-w-[120px]" title={item.hash}>
                              {item.hash.startsWith("0x") ? maskWalletAddress(item.hash) : item.hash}
                            </span>
                            <button
                              onClick={() => handleCopy(item.hash, "Tx Hash")}
                              className="text-slate-500 hover:text-cyan-400 transition cursor-pointer"
                              title="Copy Tx Hash"
                            >
                              {copiedText === item.hash ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                            </button>
                            {item.hash.startsWith("0x") && (
                              <a
                                href={`https://bscscan.com/tx/${item.hash}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-slate-500 hover:text-cyan-400 transition"
                                title="View on BscScan"
                              >
                                <ExternalLink size={12} />
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-500 italic">
                            {item.remark || (isPending ? "Awaiting Admin Payout" : "—")}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default WithdrawalHistory;
