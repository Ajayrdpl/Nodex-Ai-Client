// src/screens/UserPanel/RequestWithdrawal.jsx
import React, { useEffect, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  Wallet,
  ArrowDownLeft,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  DollarSign,
  Copy,
  Check,
  Clock,
  ExternalLink,
  Info,
  CheckCircle,
} from "lucide-react";
import {
  requestWithdrawalApi,
  getWalletBalancesApi,
  getUserProfileApi,
  getAllUserWithdrawalHistory,
} from "../../api/user.api";
import { setLoading } from "../../redux/slices/loadingSlice";
import { AuthenticatedUserRouters } from "../../constants/routes";

// ═══════════════════════════════════════════════════════════════════════════════
// OFFICIAL NODEXAI WITHDRAWAL RULES
// 1. Minimum Withdrawal: $10.00
// 2. Admin Charges: 10% flat fee
// 3. Payout: 90% Net payout sent to registered BEP-20 address upon Admin Approval
// ═══════════════════════════════════════════════════════════════════════════════
const MIN_WITHDRAWAL = 10;          // $10 Minimum Withdrawal
const WITHDRAWAL_FEE_PERCENT = 10; // 10% Admin Charge

const RequestWithdrawal = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const loggedUser = useSelector((state) => state?.isLoggedUser?.data);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedText, setCopiedText] = useState(null);
  const [historyCount, setHistoryCount] = useState(0);

  // Wallet balances
  const [balances, setBalances] = useState({
    currentIncomeWallet: 0,
    totalWithdrawn: 0,
    p2pWallet: 0,
    activePrincipal: 0,
  });

  // Withdrawal form inputs
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawalType, setWithdrawalType] = useState("Income"); // Income | Lifetime25 | NodeWonder | Binary
  const [destinationWallet, setDestinationWallet] = useState(
    loggedUser?.account || loggedUser?.walletAddress || ""
  );

  // Copy helper
  const handleCopy = (text, label = "Address") => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    toast.success(`${label} copied to clipboard!`);
    setTimeout(() => setCopiedText(null), 2000);
  };

  // Fetch Wallet Balances, Profile, and Withdrawal Summary
  const loadData = useCallback(
    async (isManual = false) => {
      try {
        if (isManual) setRefreshing(true);
        else dispatch(setLoading(true));

        const [balRes, profRes, histRes] = await Promise.allSettled([
          getWalletBalancesApi(),
          getUserProfileApi(),
          getAllUserWithdrawalHistory(),
        ]);

        // 1. Process Wallet Balances
        if (balRes.status === "fulfilled" && balRes.value?.success) {
          const d = balRes.value.data || balRes.value;
          const inc = Number(
            d.currentIncomeWallet ??
              d.availableBalance ??
              d.walletBalances?.currentIncomeWallet ??
              d.totalIncome ??
              0
          );
          setBalances((prev) => ({
            ...prev,
            currentIncomeWallet: inc,
            p2pWallet: Number(d.p2pWallet ?? d.walletBalances?.p2pWallet ?? 0),
            activePrincipal: Number(d.activePrincipal ?? d.walletBalances?.activePrincipal ?? 0),
          }));
        }

        // 2. Process User Profile Wallet Address
        if (profRes.status === "fulfilled" && profRes.value?.success) {
          const profData = profRes.value?.data || profRes.value;
          const addr = profData?.account || profData?.walletAddress || "";
          if (addr && !destinationWallet) {
            setDestinationWallet(addr);
          }
          if (profData?.incomeDetails?.income?.currentIncome !== undefined) {
            setBalances((prev) => ({
              ...prev,
              currentIncomeWallet: Number(profData.incomeDetails.income.currentIncome || 0),
            }));
          }
        }

        // 3. Process Total Withdrawn & Request Count
        if (histRes.status === "fulfilled" && histRes.value) {
          const raw = histRes.value.data || histRes.value;
          const list = Array.isArray(raw?.history)
            ? raw.history
            : Array.isArray(raw)
            ? raw
            : [];
          setHistoryCount(list.length);

          if (raw?.totalWithdrawn !== undefined) {
            setBalances((prev) => ({
              ...prev,
              totalWithdrawn: Number(raw.totalWithdrawn || 0),
            }));
          } else {
            const sumCompleted = list
              .filter(
                (item) =>
                  String(item.status).toLowerCase() === "completed" ||
                  String(item.status).toLowerCase() === "approved"
              )
              .reduce(
                (sum, item) =>
                  sum + Number(item.investment || item.requestedAmount || item.amount || 0),
                0
              );
            setBalances((prev) => ({ ...prev, totalWithdrawn: sumCompleted }));
          }
        }

        if (isManual) toast.success("Withdrawal data refreshed!");
      } catch (err) {
        console.error("Error loading withdrawal data:", err);
      } finally {
        if (isManual) setRefreshing(false);
        else dispatch(setLoading(false));
      }
    },
    [dispatch, destinationWallet]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Keep destination wallet synced with loggedUser if empty
  useEffect(() => {
    if (!destinationWallet && (loggedUser?.account || loggedUser?.walletAddress)) {
      setDestinationWallet(loggedUser?.account || loggedUser?.walletAddress);
    }
  }, [loggedUser, destinationWallet]);

  // Live Calculations
  const numWithdraw = Number(withdrawAmount) || 0;
  const adminFee = (numWithdraw * WITHDRAWAL_FEE_PERCENT) / 100;
  const netWithdrawPayout = Math.max(0, numWithdraw - adminFee);

  // Preset Amount Buttons
  const handlePresetAmount = (val) => {
    if (val === "MAX") {
      setWithdrawAmount(Math.floor(balances.currentIncomeWallet).toString());
    } else {
      setWithdrawAmount(val.toString());
    }
  };

  // Submit Withdrawal Request
  const handleWithdrawalSubmit = async (e) => {
    e.preventDefault();

    if (numWithdraw < MIN_WITHDRAWAL) {
      toast.warning(`Minimum withdrawal amount is $${MIN_WITHDRAWAL}.00`);
      return;
    }
    if (numWithdraw > balances.currentIncomeWallet) {
      toast.error(
        `Insufficient balance. Available: $${balances.currentIncomeWallet.toFixed(
          2
        )}, Requested: $${numWithdraw.toFixed(2)}`
      );
      return;
    }
    if (!destinationWallet || !destinationWallet.trim().startsWith("0x") || destinationWallet.trim().length !== 42) {
      toast.warning("Please provide a valid USDT BEP-20 (EVM) wallet address (starts with 0x, 42 chars).");
      return;
    }

    try {
      setIsSubmitting(true);
      dispatch(setLoading(true));

      const payload = {
        amount: numWithdraw,
        walletAddress: destinationWallet.trim(),
        withdrawalType,
      };

      const res = await requestWithdrawalApi(payload);

      if (res?.success || String(res?.message || "").toLowerCase().includes("success")) {
        toast.success(
          res?.message ||
            `Withdrawal of $${numWithdraw.toFixed(2)} submitted! (Fee: $${adminFee.toFixed(
              2
            )}, Net: $${netWithdrawPayout.toFixed(2)})`
        );
        setWithdrawAmount("");
        await loadData();
        navigate(AuthenticatedUserRouters.WITHDRAWAL_HISTORY);
      } else {
        toast.error(res?.message || "Failed to submit withdrawal request.");
      }
    } catch (err) {
      toast.error(
        err?.response?.data?.message || err?.message || "Withdrawal request failed."
      );
    } finally {
      setIsSubmitting(false);
      dispatch(setLoading(false));
    }
  };

  return (
    <div className="p-3 sm:p-5 md:p-6 max-w-[1400px] mx-auto space-y-5 sm:space-y-6 text-slate-100 font-sans">
      {/* Top Official Executive Header Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#020817] via-[#08152c] to-[#020817] border border-cyan-500/30 shadow-[0_0_30px_rgba(0,210,255,0.12)] p-4 sm:p-6 md:p-7">
        <div className="absolute top-0 right-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 flex items-center gap-1.5 shadow-[0_0_12px_rgba(0,210,255,0.3)]">
                <DollarSign className="w-3.5 h-3.5" /> NODEXAI Official Withdrawal
              </span>
              <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5" /> Min $10 • 10% Admin Charge
              </span>
              <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Manual Admin Approval & Payout
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-white font-['Orbitron',sans-serif] tracking-wide">
              Request Withdrawal
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Request withdrawals from your Current Income Wallet. Flat <strong className="text-amber-400">10% Admin Fee</strong> is deducted, and{" "}
              <strong className="text-emerald-400">90% Net Payout</strong> is verified and transferred manually by Admin to your registered BEP-20 wallet.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              onClick={() => navigate(AuthenticatedUserRouters.WITHDRAWAL_HISTORY)}
              className="px-4 py-2.5 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 text-slate-950 rounded-2xl text-xs font-black uppercase tracking-wider transition flex items-center gap-2 shadow-[0_0_15px_rgba(245,158,11,0.35)] cursor-pointer active:scale-95"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Withdrawal History ({historyCount})</span>
            </button>

            <button
              onClick={() => loadData(true)}
              disabled={refreshing}
              className="px-4 py-2.5 bg-[#09172f]/90 hover:bg-[#0d2247] text-cyan-300 hover:text-white border border-cyan-500/30 hover:border-cyan-400 rounded-2xl text-xs font-bold transition flex items-center gap-2 shadow-[0_0_15px_rgba(0,210,255,0.15)] cursor-pointer active:scale-95"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-cyan-400" : ""}`} />
              <span>Refresh Balances</span>
            </button>
          </div>
        </div>

        {/* 4 Executive Stat Metric Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-4 mt-4 border-t border-cyan-500/20">
          {/* Card 1: Available Income */}
          <div className="p-3.5 rounded-2xl bg-[#09172f]/70 border border-cyan-500/25">
            <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
              <span>Available Income</span>
              <Wallet className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-1.5 text-lg sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-white to-amber-300 font-['Orbitron',sans-serif]">
              ${balances.currentIncomeWallet.toFixed(2)}
            </div>
            <div className="text-[10px] text-cyan-400/80 font-mono mt-0.5">Withdrawable USDT</div>
          </div>

          {/* Card 2: Minimum Withdrawal */}
          <div className="p-3.5 rounded-2xl bg-[#09172f]/70 border border-amber-500/25">
            <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
              <span>Minimum Withdrawal</span>
              <DollarSign className="w-4 h-4 text-amber-400" />
            </div>
            <div className="mt-1.5 text-lg sm:text-2xl font-black text-amber-400 font-['Orbitron',sans-serif]">
              ${MIN_WITHDRAWAL}.00
            </div>
            <div className="text-[10px] text-amber-400/80 font-mono mt-0.5">Strict Threshold</div>
          </div>

          {/* Card 3: Admin Charges */}
          <div className="p-3.5 rounded-2xl bg-[#09172f]/70 border border-rose-500/25">
            <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
              <span>Admin Charges</span>
              <Info className="w-4 h-4 text-rose-400" />
            </div>
            <div className="mt-1.5 text-lg sm:text-2xl font-black text-rose-400 font-['Orbitron',sans-serif]">
              {WITHDRAWAL_FEE_PERCENT}%
            </div>
            <div className="text-[10px] text-rose-400/80 font-mono mt-0.5">Flat Deduction (90% Net)</div>
          </div>

          {/* Card 4: Total Withdrawn */}
          <div className="p-3.5 rounded-2xl bg-[#09172f]/70 border border-emerald-500/25">
            <div className="flex items-center justify-between text-slate-400 text-[11px] font-bold uppercase tracking-wider">
              <span>Total Withdrawn</span>
              <CheckCircle className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="mt-1.5 text-lg sm:text-2xl font-black text-emerald-400 font-['Orbitron',sans-serif]">
              ${balances.totalWithdrawn.toFixed(2)}
            </div>
            <div className="text-[10px] text-emerald-400/80 font-mono mt-0.5">Lifetime Approved</div>
          </div>
        </div>
      </div>

      {/* Withdrawal Request Form + Policy Side Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Form Card (7 Cols) */}
        <div className="lg:col-span-7 rounded-3xl bg-[#08152c]/90 border border-cyan-500/25 p-5 sm:p-7 shadow-xl space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2 font-['Orbitron',sans-serif]">
                <ArrowDownLeft className="w-5 h-5 text-cyan-400" /> Submit Withdrawal Request
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Direct transfer to your BEP-20 wallet upon Admin verification.
              </p>
            </div>
            <span className="px-2.5 py-1 text-[11px] font-bold rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">
              Min $10 • 10% Fee
            </span>
          </div>

          <form onSubmit={handleWithdrawalSubmit} className="space-y-5">
            {/* Package Source Selector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-300 block">
                Withdrawal Source Package
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { key: "Income", label: "Combined Wallet" },
                  { key: "Lifetime25", label: "$25 Package" },
                  { key: "NodeWonder", label: "$150 Node Wonder" },
                  { key: "Binary", label: "Binary Matching" },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setWithdrawalType(opt.key)}
                    className={`px-2.5 py-2 rounded-xl text-[11px] font-bold border cursor-pointer transition ${
                      withdrawalType === opt.key
                        ? "bg-cyan-500/20 text-cyan-300 border-cyan-400 shadow-[0_0_10px_rgba(0,210,255,0.2)]"
                        : "bg-[#030914] text-slate-400 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Amount Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <label className="text-slate-300">Withdrawal Amount (USDT)</label>
                <span className="text-slate-400">
                  Available: <strong className="text-cyan-300 font-mono">${balances.currentIncomeWallet.toFixed(2)}</strong>
                </span>
              </div>

              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-cyan-400 font-bold text-lg font-mono">
                  $
                </span>
                <input
                  type="number"
                  step="any"
                  min={MIN_WITHDRAWAL}
                  max={balances.currentIncomeWallet}
                  placeholder="Enter amount (min $10)"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="w-full bg-[#030914] border border-cyan-500/30 focus:border-cyan-400 rounded-2xl py-3.5 pl-9 pr-24 text-white text-base sm:text-lg font-mono placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 transition"
                />
                <button
                  type="button"
                  onClick={() => handlePresetAmount("MAX")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 rounded-xl text-xs font-bold font-mono transition cursor-pointer"
                >
                  MAX
                </button>
              </div>

              {/* Preset Chips */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[11px] text-slate-400 mr-1">Presets:</span>
                {[10, 25, 50, 100, 250, 500].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handlePresetAmount(preset)}
                    className="px-2.5 py-1 bg-[#09172f] hover:bg-[#0f2752] text-slate-300 hover:text-cyan-300 border border-slate-700 hover:border-cyan-500/50 rounded-xl text-xs font-mono font-bold transition cursor-pointer"
                  >
                    +${preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Destination Wallet Address Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <label className="text-slate-300">Receiving Wallet Address (USDT BEP-20)</label>
                {destinationWallet && (
                  <button
                    type="button"
                    onClick={() => handleCopy(destinationWallet, "Wallet Address")}
                    className="text-cyan-400 hover:text-cyan-300 text-[11px] flex items-center gap-1 cursor-pointer"
                  >
                    {copiedText === destinationWallet ? <Check size={12} /> : <Copy size={12} />}
                    <span>Copy Address</span>
                  </button>
                )}
              </div>

              <div className="relative">
                <input
                  type="text"
                  placeholder="0x... (BEP-20 / EVM address)"
                  value={destinationWallet}
                  onChange={(e) => setDestinationWallet(e.target.value)}
                  className="w-full bg-[#030914] border border-cyan-500/30 focus:border-cyan-400 rounded-2xl py-3.5 px-4 text-white text-xs sm:text-sm font-mono placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 transition"
                />
              </div>
              <p className="text-[11px] text-slate-400">
                Ensure this is your Binance Smart Chain (BEP-20) address. Admin sends USDT directly to this address.
              </p>
            </div>

            {/* Real-time Calculation Breakdown Box */}
            <div className="p-4 rounded-2xl bg-[#030914] border border-cyan-500/20 space-y-2.5">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center justify-between">
                <span>Calculation Summary</span>
                <span className="text-cyan-400 font-mono">10% Flat Fee Applied</span>
              </div>

              <div className="flex items-center justify-between text-xs sm:text-sm text-slate-300">
                <span>Gross Requested Amount</span>
                <span className="font-mono font-bold text-white">${numWithdraw.toFixed(2)}</span>
              </div>

              <div className="flex items-center justify-between text-xs sm:text-sm text-rose-400">
                <span>Admin / Platform Fee ({WITHDRAWAL_FEE_PERCENT}%)</span>
                <span className="font-mono font-bold">-${adminFee.toFixed(2)}</span>
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-sm sm:text-base font-bold">
                <span className="text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 size={16} /> Net Payout (90%)
                </span>
                <span className="font-mono text-emerald-400 text-lg sm:text-xl font-black">
                  ${netWithdrawPayout.toFixed(2)} USDT
                </span>
              </div>
            </div>

            {/* Submit CTA */}
            <button
              type="submit"
              disabled={isSubmitting || numWithdraw < MIN_WITHDRAWAL || numWithdraw > balances.currentIncomeWallet}
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-cyan-400 hover:from-cyan-400 hover:to-blue-500 text-black font-black text-sm uppercase tracking-wider shadow-[0_0_25px_rgba(0,210,255,0.4)] disabled:opacity-50 disabled:cursor-not-allowed transition duration-200 cursor-pointer flex items-center justify-center gap-2 active:scale-98 font-['Orbitron',sans-serif]"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Processing Request...</span>
                </>
              ) : (
                <>
                  <ArrowDownLeft className="w-4 h-4" />
                  <span>Submit Withdrawal Request (${MIN_WITHDRAWAL} Min • 10% Fee)</span>
                </>
              )}
            </button>
          </form>
        </div>

        {/* Rules & Policy Side Panel (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-3xl bg-[#08152c]/90 border border-cyan-500/20 p-5 sm:p-6 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2 font-['Orbitron',sans-serif]">
              <ShieldCheck className="w-4 h-4 text-cyan-400" /> Official Withdrawal Guidelines
            </h3>

            <div className="space-y-3 text-xs text-slate-300">
              <div className="p-3 rounded-2xl bg-[#030914] border border-slate-800 flex items-start gap-3">
                <div className="w-7 h-7 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0 font-bold font-mono">
                  10
                </div>
                <div>
                  <h4 className="font-bold text-white">Minimum Withdrawal: $10.00</h4>
                  <p className="text-slate-400 text-[11px] mt-0.5">
                    Requests below $10 cannot be submitted. You can accumulate earnings and request anytime.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#030914] border border-slate-800 flex items-start gap-3">
                <div className="w-7 h-7 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0 font-bold font-mono">
                  10%
                </div>
                <div>
                  <h4 className="font-bold text-white">Admin / Platform Charge: 10%</h4>
                  <p className="text-slate-400 text-[11px] mt-0.5">
                    A flat 10% platform charge is deducted automatically. You receive 90% net amount in USDT.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#030914] border border-slate-800 flex items-start gap-3">
                <div className="w-7 h-7 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 font-bold font-mono">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-bold text-white">Manual Admin Verification & Payout</h4>
                  <p className="text-slate-400 text-[11px] mt-0.5">
                    All withdrawal requests undergo manual administrative audit. Once approved, the payment is dispatched manually with an on-chain transaction hash.
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#030914] border border-slate-800 flex items-start gap-3">
                <div className="w-7 h-7 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 font-bold font-mono">
                  24h
                </div>
                <div>
                  <h4 className="font-bold text-white">1 Withdrawal Request Per 24h</h4>
                  <p className="text-slate-400 text-[11px] mt-0.5">
                    Users can place 1 withdrawal request per 24 hours to ensure orderly blockchain settlement.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Balance & History Link Card */}
          <div className="rounded-3xl bg-gradient-to-br from-[#09172f] to-[#030914] border border-cyan-500/30 p-5 shadow-xl">
            <div className="flex items-center justify-between text-xs text-slate-400 font-bold">
              <span>Account Status</span>
              <span className="text-emerald-400 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Active Member
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs text-slate-400">Available to Withdraw</div>
                <div className="text-xl font-black text-cyan-300 font-mono mt-0.5">
                  ${balances.currentIncomeWallet.toFixed(2)} USDT
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate(AuthenticatedUserRouters.WITHDRAWAL_HISTORY)}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 rounded-xl text-xs font-bold transition flex items-center gap-1 cursor-pointer shrink-0"
              >
                <span>View History</span>
                <ExternalLink size={12} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RequestWithdrawal;
