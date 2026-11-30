import React, { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import Swal from "sweetalert2";
import { ethers } from "ethers";
import {
  Sparkles,
  Zap,
  Users,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingUp,
  RefreshCw,
  Wallet,
  ShieldCheck,
  Award,
  AlertCircle,
  HelpCircle,
  Layers,
  History,
  Share2,
  AlertTriangle,
  Timer,
  Check,
  XCircle,
  Eye,
  X,
  ExternalLink,
} from "lucide-react";
import { setLoading } from "../../redux/slices/loadingSlice";
import {
  buyNodeWonderApi,
  getMyNodeWonderStatusApi,
  getMyNodeWonderHistoryApi,
  getGlobalNodeWonderQueueApi,
  getAvailableIncomeBalance,
} from "../../api/user.api";
import { AuthenticatedUserRouters } from "../../constants/routes";
import { getInjectedProvider } from "../../utils/additionalFunc";
import Pagination from "../../components/Screen/UserPanel/Pagination";

const USDT_ADDRESS = "0x55d398326f99059fF775485246999027B3197955";
const USDT_ABI = [
  "function transfer(address to, uint256 amount) returns (bool)",
  "function balanceOf(address account) view returns (uint256)",
  "function decimals() view returns (uint8)",
];

const NodeWonderPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const userInfo = useSelector((state) => state?.isLoggedUser?.data);

  const [statusData, setStatusData] = useState({
    hasActivePackage: false,
    activePackage: null,
    currentStatus: "IDLE",
    isIdActive: false,
    hasNeverJoined: true,
    isEntryExpired: false,
    entryDeadline: null,
    entryTimeRemainingMs: 0,
    isAwaitingReinvest: false,
    reinvestDeadline: null,
    reinvestTimeRemainingMs: 0,
    isPermanentlyDisqualified: false,
    disqualifiedReason: null,
    totalCyclesCompleted: 0,
    totalEarnedFromCycles: 0,
    totalReferralIncome: 0,
  });

  const [balances, setBalances] = useState({
    walletBalance: 0,
    fundWallet: 0,
    withdrawableBalance: 0,
  });

  const [paymentMode, setPaymentMode] = useState("WALLET"); // "WALLET" | "WEB3"
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [globalQueue, setGlobalQueue] = useState([]);

  // Live Timer states (updated every second)
  const [nowMs, setNowMs] = useState(Date.now());
  const [selectedSlideModal, setSelectedSlideModal] = useState(null);

  // History state
  const [historyList, setHistoryList] = useState([]);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTotalPages, setHistoryTotalPages] = useState(1);
  const [historyTotalRecords, setHistoryTotalRecords] = useState(0);

  // Tick clock every second
  useEffect(() => {
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchData = async () => {
    try {
      dispatch(setLoading(true));
      const [statusRes, balRes, queueRes] = await Promise.all([
        getMyNodeWonderStatusApi(),
        getAvailableIncomeBalance(),
        getGlobalNodeWonderQueueApi(),
      ]);

      if (statusRes?.success && statusRes?.data) {
        const d = statusRes.data;
        setStatusData({
          hasActivePackage: Boolean(d.hasActivePackage),
          activePackage: d.activePackage || d.activeEntry || null,
          currentStatus: d.currentStatus || "IDLE",
          isIdActive: Boolean(d.isIdActive),
          hasNeverJoined: Boolean(d.hasNeverJoined),
          isEntryExpired: Boolean(d.isEntryExpired),
          entryDeadline: d.entryDeadline ? new Date(d.entryDeadline) : null,
          entryTimeRemainingMs: Number(d.entryTimeRemainingMs || 0),
          isAwaitingReinvest: Boolean(d.isAwaitingReinvest),
          reinvestDeadline: d.reinvestDeadline ? new Date(d.reinvestDeadline) : null,
          reinvestTimeRemainingMs: Number(d.reinvestTimeRemainingMs || 0),
          isPermanentlyDisqualified: Boolean(d.isPermanentlyDisqualified),
          disqualifiedReason: d.disqualifiedReason || null,
          totalCyclesCompleted: Number(d.totalCyclesCompleted || 0),
          totalEarnedFromCycles: Number(d.totalEarnedFromCycles ?? d.totalQueueEarned ?? 0),
          totalReferralIncome: Number(d.totalReferralIncome ?? d.totalReferralEarned ?? 0),
          ...d,
        });
      }

      if (balRes?.data) {
        const fw = Number(balRes.data.fundWallet || 0);
        const wb = Number(balRes.data.withdrawableBalance || balRes.data.availableIncomeBalance || 0);
        setBalances({
          fundWallet: fw,
          withdrawableBalance: wb,
          walletBalance: fw + wb,
        });
      }

      if (queueRes?.success) {
        const qData = queueRes.data;
        const list = Array.isArray(qData)
          ? qData
          : Array.isArray(qData?.activeQueue)
          ? qData.activeQueue
          : Array.isArray(queueRes?.queue)
          ? queueRes.queue
          : [];
        setGlobalQueue(list);
      } else {
        setGlobalQueue([]);
      }
    } catch (err) {
      console.error("fetchData error:", err);
    } finally {
      dispatch(setLoading(false));
    }
  };

  const fetchHistory = async () => {
    try {
      const res = await getMyNodeWonderHistoryApi({
        page: historyPage,
        limit: 10,
      });
      if (res?.success) {
        setHistoryList(Array.isArray(res.data) ? res.data : []);
        setHistoryTotalPages(res.pagination?.totalPages || 1);
        setHistoryTotalRecords(res.pagination?.total || 0);
      } else {
        setHistoryList([]);
      }
    } catch (err) {
      console.error("fetchHistory error:", err);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [historyPage]);

  // Compute 72-Hour Entry Timer
  const entryCountdown = useMemo(() => {
    if (!statusData.entryDeadline) return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: false };
    const diff = new Date(statusData.entryDeadline).getTime() - nowMs;
    if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    return { days, hours, minutes, seconds, isExpired: false };
  }, [statusData.entryDeadline, nowMs]);

  // Compute 24-Hour Reinvest Timer
  const reinvestCountdown = useMemo(() => {
    if (!statusData.reinvestDeadline) return { hours: 0, minutes: 0, seconds: 0, isExpired: false };
    const diff = new Date(statusData.reinvestDeadline).getTime() - nowMs;
    if (diff <= 0) return { hours: 0, minutes: 0, seconds: 0, isExpired: true };

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    return { hours, minutes, seconds, isExpired: false };
  }, [statusData.reinvestDeadline, nowMs]);

  const handleActivateOrReinvest = async () => {
    const cost = 100;

    // Check disqualification
    if (statusData.isPermanentlyDisqualified) {
      Swal.fire({
        icon: "error",
        title: "Checked Out - Ineligible",
        text: statusData.disqualifiedReason || "You are permanently checked out and cannot participate in Node Wonder.",
        confirmButtonColor: "#EF4444",
      });
      return;
    }

    // Check first-time 72h window
    if (statusData.hasNeverJoined && entryCountdown.isExpired) {
      Swal.fire({
        icon: "error",
        title: "72-Hour Entry Window Expired",
        text: "Your 72-hour entry window after Lifetime Node Subscription has expired. You are no longer eligible to join.",
        confirmButtonColor: "#EF4444",
      });
      return;
    }

    if (paymentMode === "WALLET") {
      if (balances.walletBalance < cost) {
        toast.error(
          `Insufficient wallet balance ($${balances.walletBalance.toFixed(2)}). Required: $${cost}. Please deposit or select Web3.`
        );
        return;
      }

      const isReinvest = statusData.isAwaitingReinvest;
      const confirm = await Swal.fire({
        title: isReinvest ? "Reinvest $100 & Continue Loop" : "Activate Node Wonder ($100)",
        html: isReinvest
          ? `Reinvest $100 from your balance to enter the next queue line? You keep the remaining $50 for withdrawal!`
          : `Invest $100 to join the universal 2-ID queue and receive $150 when 2 IDs join?`,
        icon: "question",
        showCancelButton: true,
        confirmButtonColor: "#8B5CF6",
        cancelButtonColor: "#64748B",
        confirmButtonText: isReinvest ? "Yes, Reinvest $100" : "Yes, Activate for $100",
      });

      if (!confirm.isConfirmed) return;

      try {
        setIsSubmitting(true);
        dispatch(setLoading(true));
        const res = await buyNodeWonderApi({});
        if (res?.success) {
          Swal.fire({
            icon: "success",
            title: isReinvest ? "Reinvested Successfully!" : "Node Wonder Activated!",
            text: res.message || "You have successfully entered the Node Wonder queue!",
            confirmButtonColor: "#8B5CF6",
          });
          fetchData();
          fetchHistory();
        } else {
          toast.error(res?.message || "Operation failed");
        }
      } catch (err) {
        toast.error(err.message || "Failed to process Node Wonder");
      } finally {
        setIsSubmitting(false);
        dispatch(setLoading(false));
      }
    } else {
      // WEB3 Payment
      try {
        setIsSubmitting(true);
        dispatch(setLoading(true));

        const walletType = sessionStorage.getItem("walletType") || "metamask";
        const injectedProvider = getInjectedProvider(walletType);

        if (!injectedProvider) {
          throw new Error("Web3 Wallet not detected. Please unlock MetaMask or TrustWallet.");
        }

        const accounts = await injectedProvider.request({ method: "eth_requestAccounts" });
        if (!accounts || !accounts.length) {
          throw new Error("No accounts found. Please unlock your wallet.");
        }

        try {
          await injectedProvider.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: "0x38" }],
          });
        } catch (switchError) {
          if (switchError.code === 4902) {
            await injectedProvider.request({
              method: "wallet_addEthereumChain",
              params: [
                {
                  chainId: "0x38",
                  chainName: "Binance Smart Chain",
                  nativeCurrency: { name: "BNB", symbol: "BNB", decimals: 18 },
                  rpcUrls: ["https://bsc-dataseed1.binance.org/"],
                  blockExplorerUrls: ["https://bscscan.com/"],
                },
              ],
            });
          }
        }

        const browserProvider = new ethers.BrowserProvider(injectedProvider);
        const signer = await browserProvider.getSigner();
        const userAddress = await signer.getAddress();
        const recipientAddress = import.meta.env.VITE_WALLET_ADDRESS || "0x1ACC50Eba638E41cA9fBe74f9e71BD5934CD7f2a";

        const usdtContract = new ethers.Contract(USDT_ADDRESS, USDT_ABI, signer);
        const decimals = 18;
        const amountInUSDT = ethers.parseUnits(cost.toString(), decimals);

        toast.info("Please confirm the $100 USDT payment in your Web3 wallet...");
        const tx = await usdtContract.transfer(recipientAddress, amountInUSDT);
        toast.info("Waiting for BSC blockchain confirmation...");
        await tx.wait();

        const res = await buyNodeWonderApi({
          txnHash: tx.hash,
          fromWalletAddress: userAddress,
        });

        if (res?.success) {
          Swal.fire({
            icon: "success",
            title: "On-Chain Node Wonder Activated!",
            text: `Confirmed! Hash: ${tx.hash.substring(0, 16)}... You are placed in the queue!`,
            confirmButtonColor: "#8B5CF6",
          });
          fetchData();
          fetchHistory();
        } else {
          toast.error(res?.message || "Activation failed after transfer");
        }
      } catch (err) {
        console.error("Web3 Node Wonder error:", err);
        Swal.fire({
          icon: "error",
          title: "Payment Error",
          text: err.message || "Failed to process Web3 payment",
          confirmButtonColor: "#EF4444",
        });
      } finally {
        setIsSubmitting(false);
        dispatch(setLoading(false));
      }
    }
  };

  const activePackage = statusData?.activePackage || statusData?.activeEntry || null;
  const hasActivePackage = Boolean(statusData?.hasActivePackage);
  const totalCyclesCompleted = Number(statusData?.totalCyclesCompleted || 0);
  const totalEarnedFromCycles = Number(statusData?.totalEarnedFromCycles ?? statusData?.totalQueueEarned ?? 0);
  const totalReferralIncome = Number(statusData?.totalReferralIncome ?? statusData?.totalReferralEarned ?? 0);
  const subsequentCount = activePackage?.subsequentIdsCount || 0;

  const queueList = Array.isArray(globalQueue)
    ? globalQueue
    : Array.isArray(globalQueue?.activeQueue)
    ? globalQueue.activeQueue
    : Array.isArray(globalQueue?.queue)
    ? globalQueue.queue
    : [];

  const safeHistoryList = Array.isArray(historyList) ? historyList : [];

  return (
    <div className="space-y-8 pt-4 pb-12 text-white">
      {/* 1. Header Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-mono font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>NODE WONDER LOOP PROGRAM • 2-TO-1 FIFO QUEUE</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-['Orbitron',monospace] tracking-wider">
            Node Wonder Loop Program ($100 / $150)
          </h1>
          <p className="text-slate-400 text-sm mt-1 max-w-3xl">
            A transparent universal single-leg queue system. Activate with <strong className="text-purple-400">$100</strong>. When <strong className="text-emerald-400">any 2 IDs</strong> join under this program globally, you receive <strong className="text-emerald-400">$150 Income</strong>! Reinvest $100 within 24 hours to continue the loop line and earn <strong className="text-amber-400">5% ($5.00) unconditional direct referral</strong> bonuses.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate(AuthenticatedUserRouters.NODE_WONDER_INCOME_HISTORY)}
            className="px-4 py-2.5 rounded-xl bg-purple-900/60 hover:bg-purple-800/80 border border-purple-500/40 text-purple-200 text-xs font-mono font-bold flex items-center gap-2 cursor-pointer transition-all shadow-md"
          >
            <History className="w-3.5 h-3.5 text-purple-400" />
            <span>$150 Incomes</span>
          </button>
          <button
            onClick={() => navigate(AuthenticatedUserRouters.NODE_WONDER_REFERRAL_HISTORY)}
            className="px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold flex items-center gap-2 cursor-pointer transition-all shadow-md"
          >
            <Share2 className="w-3.5 h-3.5 text-amber-400" />
            <span>5% Referrals</span>
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════ */}
      {/* 🚨 CRITICAL CONDITION TIMERS & ALERTS */}
      {/* ══════════════════════════════════════════════════════════════════════ */}

      {/* 2A. 24-HOUR ACTION REQUIRED ALERT: REINVEST $100 (MOST CRITICAL) */}
      {statusData.isAwaitingReinvest && !reinvestCountdown.isExpired && (
        <div className="p-6 rounded-3xl bg-gradient-to-r from-red-950/80 via-amber-950/70 to-purple-950/80 border-2 border-amber-500/80 shadow-[0_0_50px_rgba(245,158,11,0.3)] animate-pulse relative overflow-hidden">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="flex items-start gap-4 flex-1">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/50 flex items-center justify-center shrink-0 text-amber-400">
                <Timer className="w-6 h-6 animate-spin text-amber-400" />
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono text-[11px] font-bold uppercase tracking-wider">
                  ⚠️ 24-Hour Mandatory Check-In / Reinvest Window Active
                </div>
                <h3 className="text-xl sm:text-2xl font-black font-['Orbitron',monospace] text-white">
                  You Received <span className="text-emerald-400">$150 Income</span>! Reinvest $100 to Continue Loop
                </h3>
                <p className="text-xs text-amber-200/90 font-mono leading-relaxed max-w-2xl">
                  As per official rules: After receiving your $150 income, you must reinvest $100 within 24 hours. The remaining $50 can be withdrawn anytime. If you do not reinvest within 24 hours, your ID will be <strong>permanently Checked Out</strong> and you cannot participate again!
                </p>
              </div>
            </div>

            {/* Countdown Box & Action */}
            <div className="flex flex-col sm:flex-row items-center gap-4 shrink-0">
              <div className="p-4 rounded-2xl bg-[#090214] border border-amber-500/60 text-center min-w-[200px]">
                <span className="text-[10px] font-mono uppercase text-slate-400 tracking-wider block mb-1">
                  Time Remaining
                </span>
                <div className="text-2xl sm:text-3xl font-black font-['Orbitron',monospace] text-amber-400 tracking-wider">
                  {String(reinvestCountdown.hours).padStart(2, "0")}h :{" "}
                  {String(reinvestCountdown.minutes).padStart(2, "0")}m :{" "}
                  {String(reinvestCountdown.seconds).padStart(2, "0")}s
                </div>
                <span className="text-[10px] text-amber-300/80 font-mono block mt-1">
                  Auto-Check Out on Expiry
                </span>
              </div>

              <div className="flex flex-col gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={handleActivateOrReinvest}
                  disabled={isSubmitting}
                  className="px-6 py-3.5 rounded-xl font-['Orbitron',monospace] font-black text-xs uppercase tracking-wider text-black bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:brightness-110 shadow-[0_0_25px_rgba(251,191,36,0.6)] cursor-pointer transition-all flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Reinvest $100 Now</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate(AuthenticatedUserRouters.WITHDRAW)}
                  className="px-6 py-2 rounded-xl font-mono text-[11px] font-bold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 cursor-pointer text-center"
                >
                  Withdraw Remaining $50 →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2B. PERMANENTLY CHECKED OUT BANNER */}
      {statusData.isPermanentlyDisqualified && (
        <div className="p-6 rounded-3xl bg-red-950/40 border-2 border-red-500/60 shadow-[0_0_30px_rgba(239,68,68,0.2)]">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-red-500/20 border border-red-500/40 flex items-center justify-center shrink-0 text-red-400">
              <XCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-black font-['Orbitron',monospace] text-red-400">
                PERMANENTLY CHECKED OUT (INELIGIBLE)
              </h3>
              <p className="text-xs text-red-200/80 font-mono mt-1 leading-relaxed">
                {statusData.disqualifiedReason ||
                  "You did not reinvest $100 within the mandatory 24-hour window after receiving your $150 income. As per official rules, your ID has been checked out and you can no longer participate or receive income in the Node Wonder Loop Program."}
              </p>
              <div className="mt-2 text-[11px] text-amber-300 font-mono">
                Note: You can still continue to earn 5% ($5.00) referral income whenever your direct referrals purchase the $100 Node Wonder package!
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2C. 72-HOUR MANDATORY ENTRY WINDOW (FOR NEW ACTIVATIONS) */}
      {statusData.hasNeverJoined && !statusData.isPermanentlyDisqualified && (
        <div className="p-5 rounded-3xl bg-gradient-to-r from-purple-950/40 via-[#130728] to-slate-900 border border-purple-500/40 shadow-lg">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-mono font-bold uppercase text-purple-300">
                  72 Hours Under Node Wonder Loop Program Entry is Mandatory
                </div>
                <div className="text-sm font-semibold text-white mt-0.5">
                  Lifetime Node Subscription active. Join before the 72-hour timer expires, otherwise you will not be eligible.
                </div>
              </div>
            </div>

            {/* Countdown Badge */}
            <div className="flex items-center gap-3 shrink-0">
              <div className="px-4 py-2.5 rounded-xl bg-[#070110] border border-purple-500/50 text-center font-mono">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                  72h Entry Deadline
                </span>
                <span className="text-lg font-black font-['Orbitron',monospace] text-amber-400">
                  {entryCountdown.isExpired ? (
                    <span className="text-red-400">EXPIRED</span>
                  ) : (
                    `${entryCountdown.days > 0 ? `${entryCountdown.days}d : ` : ""}${String(
                      entryCountdown.hours
                    ).padStart(2, "0")}h : ${String(entryCountdown.minutes).padStart(2, "0")}m : ${String(
                      entryCountdown.seconds
                    ).padStart(2, "0")}s`
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Top Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#130b29] to-[#080414] border border-purple-500/20 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-white font-bold uppercase">Queue Status</span>
            <div className="w-8 h-8 rounded-lg bg-purple-500/20 flex items-center justify-center text-purple-400">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-['Orbitron',monospace] text-white mt-2">
            {hasActivePackage
              ? `QUEUE #${activePackage?.queueNumber}`
              : statusData.isAwaitingReinvest
              ? "REINVEST PENDING"
              : statusData.isPermanentlyDisqualified
              ? "CHECKED OUT"
              : "IDLE"}
          </div>
          <div className="text-[11px] text-slate-200 font-semibold mt-1 font-mono">
            {hasActivePackage
              ? `${subsequentCount} / 2 Global IDs Paired`
              : statusData.isAwaitingReinvest
              ? "24h Window Active ($150 Paid)"
              : statusData.isPermanentlyDisqualified
              ? "Ineligible for new entries"
              : "Ready to Join Queue ($100)"}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#130b29] to-[#080414] border border-emerald-500/20 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-white font-bold uppercase">Cycle Payouts</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-['Orbitron',monospace] text-emerald-400 mt-2">
            ${Number(totalEarnedFromCycles || 0).toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-200 font-semibold mt-1 font-mono">
            {totalCyclesCompleted} Complete Cycles ($150 each)
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#130b29] to-[#080414] border border-amber-500/20 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-white font-bold uppercase">5% Referral Bonus</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-400">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-['Orbitron',monospace] text-amber-400 mt-2">
            ${Number(totalReferralIncome || 0).toFixed(2)}
          </div>
          <div className="text-[11px] text-amber-300 font-semibold mt-1 font-mono">
            $5.00 per direct buyer (Unconditional)
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#130b29] to-[#080414] border border-cyan-500/20 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-white font-bold uppercase">Total Node Wonder</span>
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center text-cyan-400">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-['Orbitron',monospace] text-cyan-300 mt-2">
            ${(Number(totalEarnedFromCycles || 0) + Number(totalReferralIncome || 0)).toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-200 font-semibold mt-1 font-mono">
            Cycles + Referral Earnings
          </div>
        </div>
      </div>

      {/* 4. Active Queue Status Interactive Box */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#170830] via-[#0d041c] to-[#06020c] border-2 border-purple-500/40 shadow-[0_0_40px_rgba(139,92,246,0.15)] relative overflow-hidden">
        <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
          <div className="space-y-4 flex-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/40 text-purple-300 text-xs font-mono font-bold">
              {hasActivePackage
                ? `LIVE QUEUE POSITION: #${activePackage?.queueNumber}`
                : statusData.isAwaitingReinvest
                ? "CYCLE COMPLETED • REINVEST WITHIN 24 HOURS"
                : statusData.isPermanentlyDisqualified
                ? "CHECKED OUT"
                : "READY FOR ENTRY"}
            </div>

            <h2 className="text-2xl sm:text-3xl font-black font-['Orbitron',monospace] text-white">
              {hasActivePackage ? (
                <>
                  Waiting for <span className="text-purple-400">{2 - subsequentCount} Global IDs</span> to Payout $150
                </>
              ) : statusData.isAwaitingReinvest ? (
                <>
                  Reinvest <span className="text-emerald-400">$100</span> to Enter the Next Income Line
                </>
              ) : statusData.isPermanentlyDisqualified ? (
                <>
                  <span className="text-red-400">Checked Out</span> (24h Window Expired)
                </>
              ) : (
                <>
                  Join the Queue for <span className="text-emerald-400">$100</span> & Earn <span className="text-purple-400">$150</span>
                </>
              )}
            </h2>

            <p className="text-sm text-slate-300 max-w-xl leading-relaxed">
              {hasActivePackage ? (
                `Your ID is placed at Position #${activePackage?.queueNumber}. Whenever 2 new members join or reinvest under this program globally (across the entire company), you automatically receive $150 instant payout into your wallet!`
              ) : statusData.isAwaitingReinvest ? (
                "You just received your $150 income! Reinvest $100 before the 24-hour countdown ends to get your new queue ticket and receive $150 again when 2 subsequent IDs join behind you."
              ) : statusData.isPermanentlyDisqualified ? (
                "You missed the 24-hour reinvestment deadline after your last payout. You can no longer participate in the queue, but you continue to earn 5% referral rewards from directs."
              ) : (
                "Activate your $100 package now to enter the global 2:1 FIFO queue line. When 2 IDs join under this program globally, you instantly receive $150!"
              )}
            </p>

            {/* 2-Step Progress Indicator */}
            {hasActivePackage && (
              <div className="pt-2">
                <span className="text-xs font-mono text-slate-400 uppercase tracking-wider block mb-2">
                  Subsequent IDs Joined Progress: {subsequentCount} / 2
                </span>
                <div className="grid grid-cols-2 gap-4 max-w-md">
                  <div
                    className={`p-4 rounded-xl border flex items-center gap-3 transition-all ${
                      subsequentCount >= 1
                        ? "bg-emerald-500/15 border-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.2)]"
                        : "bg-[#0b0314] border-slate-800 text-slate-500"
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                        subsequentCount >= 1 ? "bg-emerald-500 text-black" : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {subsequentCount >= 1 ? "✓" : "1"}
                    </div>
                    <div>
                      <span className="text-xs font-bold block font-mono">1st Subsequent ID</span>
                      <span className="text-[10px] text-slate-400">
                        {subsequentCount >= 1 ? "Joined & Paired ✓" : "Waiting for next user..."}
                      </span>
                    </div>
                  </div>

                  <div
                    className={`p-4 rounded-xl border flex items-center gap-3 transition-all ${
                      subsequentCount >= 2
                        ? "bg-purple-500/20 border-purple-500 text-white shadow-[0_0_15px_rgba(139,92,246,0.3)]"
                        : "bg-[#0b0314] border-slate-800 text-slate-500"
                    }`}
                  >
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs ${
                        subsequentCount >= 2 ? "bg-purple-500 text-white" : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {subsequentCount >= 2 ? "✓" : "2"}
                    </div>
                    <div>
                      <span className="text-xs font-bold block font-mono">2nd Subsequent ID</span>
                      <span className="text-[10px] text-slate-400">
                        {subsequentCount >= 2 ? "Completed! $150 Paid ✓" : "Triggers $150 Payout"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action / Re-invest Card */}
          <div className="p-6 sm:p-7 rounded-3xl bg-[#0e041d]/90 border border-purple-500/30 text-center w-full lg:w-88 shrink-0 shadow-xl space-y-4">
            <span className="text-xs font-mono uppercase text-slate-400 tracking-wider block">
              Node Wonder Package
            </span>
            <div className="text-4xl sm:text-5xl font-black font-['Orbitron',monospace] text-purple-400">
              $100<span className="text-sm text-slate-400 font-normal">.00</span>
            </div>
            <div className="text-xs font-mono text-emerald-400 font-bold">
              Cycle Return: $150.00 USDT
            </div>

            {/* Payment Method Selector */}
            <div className="grid grid-cols-2 gap-2 text-left pt-1">
              <button
                type="button"
                onClick={() => setPaymentMode("WALLET")}
                className={`p-2.5 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
                  paymentMode === "WALLET"
                    ? "bg-purple-500/20 border-purple-500 text-white"
                    : "bg-[#080210] border-slate-800 text-slate-400"
                }`}
              >
                <div className="font-bold">Wallet</div>
                <div className="text-[9px] text-slate-400">${balances.walletBalance.toFixed(2)} Bal</div>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMode("WEB3")}
                className={`p-2.5 rounded-lg border text-xs font-mono transition-all cursor-pointer ${
                  paymentMode === "WEB3"
                    ? "bg-purple-500/20 border-purple-500 text-white"
                    : "bg-[#080210] border-slate-800 text-slate-400"
                }`}
              >
                <div className="font-bold">Web3 BSC</div>
                <div className="text-[9px] text-slate-400">USDT Transfer</div>
              </button>
            </div>

            <button
              type="button"
              disabled={
                isSubmitting ||
                statusData.isPermanentlyDisqualified ||
                (statusData.hasNeverJoined && entryCountdown.isExpired) ||
                hasActivePackage
              }
              onClick={handleActivateOrReinvest}
              className={`w-full py-3.5 rounded-xl text-center text-xs font-black uppercase tracking-wider text-white font-['Orbitron',monospace] flex items-center justify-center gap-2 cursor-pointer transition-all duration-300 ${
                statusData.isPermanentlyDisqualified
                  ? "bg-red-900/40 text-red-400 border border-red-500/40 cursor-not-allowed opacity-60"
                  : hasActivePackage
                  ? "bg-purple-900/40 text-purple-300 border border-purple-500/40 cursor-not-allowed opacity-75"
                  : statusData.isAwaitingReinvest
                  ? "bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-black shadow-[0_0_25px_rgba(245,158,11,0.5)]"
                  : "bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-500 hover:brightness-110 shadow-[0_0_25px_rgba(139,92,246,0.4)]"
              }`}
            >
              {isSubmitting ? (
                <span>Processing...</span>
              ) : statusData.isPermanentlyDisqualified ? (
                <span>Checked Out (Ineligible)</span>
              ) : hasActivePackage ? (
                <>
                  <Clock className="w-4 h-4 text-purple-300" />
                  <span>Waiting in Queue (#{activePackage?.queueNumber})</span>
                </>
              ) : statusData.isAwaitingReinvest ? (
                <>
                  <RefreshCw className="w-4 h-4 text-black" />
                  <span>Reinvest $100 & Continue Loop</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Activate Node Wonder ($100)</span>
                </>
              )}
            </button>

            <span className="text-[10px] text-slate-400 block font-mono">
              {statusData.isAwaitingReinvest
                ? "Reinvest within 24 hours to keep your income line active!"
                : "2 Subsequent IDs trigger $150 payout. Reinvest $100 to cycle again."}
            </span>
          </div>
        </div>
      </div>

      {/* 5. Official Presentation Slides Gallery (from Official Deck) */}
      <div className="p-6 rounded-3xl bg-[#0d071c] border border-purple-500/20 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base sm:text-lg font-bold text-white font-['Orbitron',monospace] flex items-center gap-2">
            <Award className="w-4 h-4 text-purple-400" />
            <span>Official Program Slides (Click to Zoom)</span>
          </h3>
          <span className="text-xs text-slate-400 font-mono">
            NODEXAI Official Rules Deck
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div
            onClick={() => setSelectedSlideModal("/plan/nodex_node_wonder_loop.jpg")}
            className="group relative rounded-2xl overflow-hidden border border-purple-500/30 hover:border-purple-400 cursor-pointer transition-all shadow-md"
          >
            <img
              src="/plan/nodex_node_wonder_loop.jpg"
              alt="Node Wonder Loop Program Slide"
              className="w-full h-auto object-cover group-hover:scale-102 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white font-mono text-xs font-bold">
              <Eye className="w-4 h-4" />
              <span>Click to Zoom Official Slide</span>
            </div>
            <div className="p-3 bg-[#080210] border-t border-purple-500/20 text-xs font-mono text-slate-300 flex items-center justify-between">
              <span className="font-bold text-purple-300">Slide 1: Node Wonder Loop Program</span>
              <span className="text-[10px] text-amber-400">72h / 24h Rules</span>
            </div>
          </div>

          <div
            onClick={() => setSelectedSlideModal("/plan/nodex_node_wonder_referral.jpg")}
            className="group relative rounded-2xl overflow-hidden border border-purple-500/30 hover:border-purple-400 cursor-pointer transition-all shadow-md"
          >
            <img
              src="/plan/nodex_node_wonder_referral.jpg"
              alt="Node Wonder Referral Income Slide"
              className="w-full h-auto object-cover group-hover:scale-102 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white font-mono text-xs font-bold">
              <Eye className="w-4 h-4" />
              <span>Click to Zoom Official Slide</span>
            </div>
            <div className="p-3 bg-[#080210] border-t border-purple-500/20 text-xs font-mono text-slate-300 flex items-center justify-between">
              <span className="font-bold text-amber-300">Slide 2: 5% Referral Income</span>
              <span className="text-[10px] text-emerald-400">$5.00 Instant</span>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Plan Rules & Conditions Breakdown */}
      <div className="p-6 rounded-3xl bg-[#0d071c] border border-purple-500/20 space-y-4">
        <h3 className="text-base font-bold text-white font-['Orbitron',monospace] flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-purple-400" />
          <span>Complete Node Wonder Loop Rules & Conditions</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
          <div className="p-4 rounded-2xl bg-[#06020c] border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-purple-400 font-bold">
              <Clock className="w-4 h-4" />
              <span>1. 72-Hour Mandatory Entry</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              After activating your $25 Lifetime Node Subscription, you have <strong>72 hours</strong> to enter the Node Wonder Loop Program ($100). If 72 hours pass without entering, your eligibility is permanently closed.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#06020c] border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold">
              <RefreshCw className="w-4 h-4" />
              <span>2. 2-to-1 FIFO Queue ($150 Payout)</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              When 2 IDs join under this program globally (new members or reinvestments), the queued ID receives <strong>$150 instant payout</strong> and completes. To enter the next income line, the user must reinvest $100.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#06020c] border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-amber-400 font-bold">
              <Timer className="w-4 h-4" />
              <span>3. 24-Hour Reinvest Check-In</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Upon receiving your $150 income, you must reinvest $100 within <strong>24 hours</strong>. If you do not reinvest within 24 hours, you will be permanently <strong>Checked Out</strong> and cannot receive Node Wonder income again.
            </p>
          </div>
        </div>
      </div>

      {/* 7. Live Global Queue Transparency Table */}
      <div className="p-6 rounded-3xl bg-[#0d071c] border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-white font-['Orbitron',monospace] flex items-center gap-2">
            <Layers className="w-4 h-4 text-purple-400" />
            <span>Live Global Node Wonder Queue ({queueList.length})</span>
          </h3>
          <span className="text-xs text-slate-400 font-mono">
            Company-wide sequential queue
          </span>
        </div>

        {queueList.length === 0 ? (
          <div className="py-12 text-center text-slate-500 font-mono text-xs">
            No entries in the global queue yet. Be the first to join!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-[#05010a] text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Queue #</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Joined At</th>
                  <th className="py-3 px-4">Subsequent IDs</th>
                  <th className="py-3 px-4">Payout</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {queueList.map((item) => (
                  <tr key={item._id} className="hover:bg-purple-950/20 transition-colors">
                    <td className="py-3 px-4 font-bold text-purple-300">
                      #{item.queueNumber}
                    </td>
                    <td className="py-3 px-4 font-bold text-white">
                      @{item.user?.username || "NODEX_USER"}
                    </td>
                    <td className="py-3 px-4 text-slate-400">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-bold text-white">{item.subsequentIdsCount || 0}</span> / 2
                    </td>
                    <td className="py-3 px-4 font-bold text-emerald-400">
                      ${item.payoutAmount || 150}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          item.status === "COMPLETED"
                            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                            : item.status === "QUEUED"
                            ? "bg-purple-500/20 text-purple-300 border border-purple-500/40"
                            : "bg-slate-700/40 text-slate-400 border border-slate-600"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 8. My Node Wonder History Table */}
      <div className="p-6 rounded-3xl bg-[#0d071c] border border-slate-800 space-y-4">
        <h3 className="text-lg font-bold text-white font-['Orbitron',monospace] flex items-center gap-2">
          <History className="w-4 h-4 text-emerald-400" />
          <span>My Node Wonder Earnings History</span>
        </h3>

        {safeHistoryList.length === 0 ? (
          <div className="py-12 text-center text-slate-500 font-mono text-xs">
            No Node Wonder income credited yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-[#05010a] text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Income Type</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Details</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {safeHistoryList.map((item) => (
                  <tr key={item._id} className="hover:bg-purple-950/20 transition-colors">
                    <td className="py-3 px-4 text-slate-400">
                      {new Date(item.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-bold text-white">
                      {item.type}
                    </td>
                    <td className="py-3 px-4 font-bold text-emerald-400">
                      +${Number(item.income || 0).toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-slate-300">
                      {item.remark || item.description || (item.fromUser ? `From @${item.fromUser?.username}` : "Universal 2-ID Queue Payout")}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
                        PAID OUT
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {historyTotalPages > 1 && (
          <div className="pt-2">
            <Pagination
              currentPage={historyPage}
              totalPages={historyTotalPages}
              onPageChange={(p) => setHistoryPage(p)}
            />
          </div>
        )}
      </div>

      {/* 9. Slide Zoom Modal */}
      {selectedSlideModal && (
        <div
          onClick={() => setSelectedSlideModal(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 cursor-pointer"
        >
          <div className="relative max-w-4xl w-full bg-[#0a0314] rounded-2xl overflow-hidden border border-purple-500/50 shadow-2xl">
            <button
              onClick={() => setSelectedSlideModal(null)}
              className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/90 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={selectedSlideModal}
              alt="Official Slide"
              className="w-full h-auto max-h-[85vh] object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default NodeWonderPage;
