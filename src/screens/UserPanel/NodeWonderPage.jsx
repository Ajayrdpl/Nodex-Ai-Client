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
  Clock,
  TrendingUp,
  RefreshCw,
  Award,
  HelpCircle,
  Layers,
  History,
  Share2,
  Timer,
  XCircle,
  Copy,
  Check,
  ArrowUpRight,
  Lock,
  Unlock,
  DollarSign,
} from "lucide-react";
import { setLoading } from "../../redux/slices/loadingSlice";
import {
  buyNodeWonderApi,
  withdrawNodeWonderProfitApi,
  reinvestAndWithdrawNodeWonderApi,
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
    freeCyclesLimit: 4,
    requiredDirectsForCycle5: 1,
    totalDirects: 0,
    directNodeWonderCount: 0,
    requiresDirectForNextCycle: false,
    isDirectRequirementMet: false,
    isBlockedByDirectRequirement: false,
    isPermanentlyDisqualified: false,
    disqualifiedReason: null,
    totalCyclesCompleted: 0,
    totalEarnedFromCycles: 0,
    totalReferralIncome: 0,
    walletInfo: null,
  });

  const [balances, setBalances] = useState({
    walletBalance: 0,
    fundWallet: 0,
    withdrawableBalance: 0,
  });

  const [paymentMode, setPaymentMode] = useState("WALLET"); // "WALLET" | "WEB3"
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [globalQueue, setGlobalQueue] = useState([]);

  // Split Reinvest $100 + Withdraw $50 inside Node Wonder
  const [withdrawWalletAddress, setWithdrawWalletAddress] = useState(
    userInfo?.account || userInfo?.walletAddress || ""
  );
  const [withdrawAmountInput, setWithdrawAmountInput] = useState("50");
  const [copiedRef, setCopiedRef] = useState(false);

  // Live Timer states (updated every second)
  const [nowMs, setNowMs] = useState(Date.now());

  // History state
  const [historyList, setHistoryList] = useState([]);
  const [historyPage, setHistoryPage] = useState(1);
  const [historyTotalPages, setHistoryTotalPages] = useState(1);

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

      let fw = 0;
      let wb = 0;

      if (balRes?.data) {
        fw = Number(balRes.data.fundWallet || 0);
        wb = Number(balRes.data.withdrawableBalance || balRes.data.availableIncomeBalance || 0);
      }

      if (statusRes?.success && statusRes?.data) {
        const d = statusRes.data;
        const wInfo = d.walletInfo || {};
        fw = Number(wInfo.fundWallet ?? fw);
        wb = Math.max(wb, Number(wInfo.withdrawableBalance ?? wInfo.currentIncomeWallet ?? 0));

        if (!withdrawWalletAddress && wInfo.registeredWalletAddress) {
          setWithdrawWalletAddress(wInfo.registeredWalletAddress);
        }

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
          freeCyclesLimit: Number(d.freeCyclesLimit || 4),
          requiredDirectsForCycle5: Number(d.requiredDirectsForCycle5 || 1),
          totalDirects: Number(d.totalDirects || 0),
          directNodeWonderCount: Number(d.directNodeWonderCount || 0),
          requiresDirectForNextCycle: Boolean(d.requiresDirectForNextCycle),
          isDirectRequirementMet: Boolean(d.isDirectRequirementMet),
          isBlockedByDirectRequirement: Boolean(d.isBlockedByDirectRequirement),
          isPermanentlyDisqualified: Boolean(d.isPermanentlyDisqualified),
          disqualifiedReason: d.disqualifiedReason || null,
          totalCyclesCompleted: Number(d.totalCyclesCompleted || 0),
          totalEarnedFromCycles: Number(d.totalEarnedFromCycles ?? d.totalQueueEarned ?? 0),
          totalReferralIncome: Number(d.totalReferralIncome ?? d.totalReferralEarned ?? 0),
          walletInfo: wInfo,
          ...d,
        });
      }

      setBalances({
        fundWallet: fw,
        withdrawableBalance: wb,
        walletBalance: fw + wb,
      });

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

  const isActiveId = Boolean(
    userInfo?.active?.isActive ??
      statusData?.isSubscriptionActive ??
      (Number(userInfo?.investment || userInfo?.activeInvestment || 0) >= 25)
  );
  const userOwnId = userInfo?.referralLink || userInfo?.id || userInfo?.username || "";
  const leftReferralLink =
    isActiveId && userOwnId
      ? `${window.location.origin}/register?referral=${encodeURIComponent(userOwnId)}&position=LEFT`
      : "";
  const rightReferralLink =
    isActiveId && userOwnId
      ? `${window.location.origin}/register?referral=${encodeURIComponent(userOwnId)}&position=RIGHT`
      : "";
  const referralLink = leftReferralLink;

  const handleCopyRefLink = (side = "LEFT") => {
    const url = side === "RIGHT" ? rightReferralLink : leftReferralLink;
    if (!isActiveId || !url) {
      toast.warning("Activate your ID ($25) first to unlock and share your Referral Links!");
      navigate(AuthenticatedUserRouters.INVEST);
      return;
    }
    navigator.clipboard.writeText(url);
    setCopiedRef(side);
    toast.success(`${side === "RIGHT" ? "Right" : "Left"} referral link copied!`);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const handleActivateOrReinvest = async () => {
    const cost = 100;

    if (statusData.isPermanentlyDisqualified) {
      Swal.fire({
        icon: "error",
        title: "Checked Out - Ineligible",
        text: statusData.disqualifiedReason || "You are permanently checked out and cannot participate in Node Wonder.",
        confirmButtonColor: "#EF4444",
      });
      return;
    }

    if (statusData.hasNeverJoined && entryCountdown.isExpired) {
      Swal.fire({
        icon: "error",
        title: "72-Hour Entry Window Expired",
        text: "Your 72-hour entry window after Lifetime Node Subscription has expired. You are no longer eligible to join.",
        confirmButtonColor: "#EF4444",
      });
      return;
    }

    if (statusData.isBlockedByDirectRequirement) {
      Swal.fire({
        icon: "warning",
        title: "1 Direct Node Wonder Member Required",
        text: `You have completed ${statusData.totalCyclesCompleted} cycles ($${statusData.totalCyclesCompleted * 150}). To enter your 5th cycle and receive 5th+ $150 income, at least 1 direct referral must activate the $100 Node Wonder package!`,
        confirmButtonColor: "#F59E0B",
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
          ? `Reinvest $100 from your balance to enter the next queue line? The remaining $50 stays withdrawable anytime!`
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

  // One-Click Split: Reinvest $100 + Withdraw Remaining $50 inside Node Wonder
  const handleReinvestAndWithdrawSplit = async () => {
    const withdrawAmt = Number(withdrawAmountInput || 50);
    if (!withdrawAmt || withdrawAmt < 10) {
      toast.error("Minimum withdrawal amount is $10.00.");
      return;
    }
    if (!withdrawWalletAddress.trim() || !ethers.isAddress(withdrawWalletAddress.trim())) {
      toast.error("Please enter a valid BEP-20 wallet address for withdrawal.");
      return;
    }
    if (statusData.isBlockedByDirectRequirement) {
      toast.error("Add 1 direct Node Wonder referral first to unlock Cycle 5+ reinvestment.");
      return;
    }

    const netPayout = (withdrawAmt * 0.90).toFixed(2);
    const confirm = await Swal.fire({
      title: "Reinvest $100 & Withdraw $" + withdrawAmt.toFixed(2),
      html: `
        <div style="text-align:left;font-size:13px;line-height:1.6;">
          <p>• <strong>$100.00</strong> will be reinvested into the next Node Wonder Queue line.</p>
          <p>• <strong>$${withdrawAmt.toFixed(2)}</strong> withdrawal request will be submitted (10% admin fee → <strong>$${netPayout}</strong> net payout to <code>${withdrawWalletAddress.trim().slice(0, 10)}...</code>).</p>
        </div>
      `,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#10B981",
      cancelButtonColor: "#64748B",
      confirmButtonText: "Confirm Reinvest + Withdraw",
    });

    if (!confirm.isConfirmed) return;

    try {
      setIsSubmitting(true);
      dispatch(setLoading(true));
      const res = await reinvestAndWithdrawNodeWonderApi({
        withdrawAmount: withdrawAmt,
        walletAddress: withdrawWalletAddress.trim(),
      });
      if (res?.success) {
        Swal.fire({
          icon: "success",
          title: "Reinvested $100 & Withdrawal Submitted!",
          text: res.message,
          confirmButtonColor: "#10B981",
        });
        fetchData();
        fetchHistory();
      } else {
        toast.error(res?.message || "Split action failed");
      }
    } catch (err) {
      toast.error(err.message || "Failed to process split action");
    } finally {
      setIsSubmitting(false);
      dispatch(setLoading(false));
    }
  };

  // Withdraw Remaining $50 (or custom >= $10) directly inside Node Wonder
  const handleDirectNodeWonderWithdraw = async () => {
    const withdrawAmt = Number(withdrawAmountInput || 50);
    if (!withdrawAmt || withdrawAmt < 10) {
      toast.error("Minimum withdrawal amount is $10.00.");
      return;
    }
    if (!withdrawWalletAddress.trim() || !ethers.isAddress(withdrawWalletAddress.trim())) {
      toast.error("Please enter a valid BEP-20 wallet address.");
      return;
    }

    const netPayout = (withdrawAmt * 0.90).toFixed(2);
    const confirm = await Swal.fire({
      title: `Withdraw $${withdrawAmt.toFixed(2)} Profit`,
      text: `After 10% admin fee, $${netPayout} USDT will be transferred upon admin approval to ${withdrawWalletAddress.trim()}.`,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#10B981",
      cancelButtonColor: "#64748B",
      confirmButtonText: "Submit Withdrawal",
    });

    if (!confirm.isConfirmed) return;

    try {
      setIsSubmitting(true);
      dispatch(setLoading(true));
      const res = await withdrawNodeWonderProfitApi({
        amount: withdrawAmt,
        walletAddress: withdrawWalletAddress.trim(),
      });
      if (res?.success) {
        Swal.fire({
          icon: "success",
          title: "Withdrawal Submitted!",
          text: res.message,
          confirmButtonColor: "#10B981",
        });
        fetchData();
        fetchHistory();
      } else {
        toast.error(res?.message || "Withdrawal failed");
      }
    } catch (err) {
      toast.error(err.message || "Failed to withdraw");
    } finally {
      setIsSubmitting(false);
      dispatch(setLoading(false));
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
            Activate with <strong className="text-purple-400">$100</strong>. When <strong className="text-emerald-400">any 2 IDs</strong> join under this program globally, you receive <strong className="text-emerald-400">$150 Income</strong>! Reinvest $100 within 24 hours &amp; withdraw remaining $50, plus earn <strong className="text-amber-400">5% ($5.00)</strong> every time your direct referral buys or reinvests Node Wonder.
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
      {/* 🚨 CRITICAL CONDITION TIMERS & 4-CYCLE DIRECT GATE ALERTS */}
      {/* ══════════════════════════════════════════════════════════════════════ */}

      {/* 2A. 24-HOUR REINVEST & WITHDRAW $50 ACTION PANEL (WHEN $150 RECEIVED) */}
      {statusData.isAwaitingReinvest && !reinvestCountdown.isExpired && (
        <div className="p-6 rounded-3xl bg-gradient-to-r from-red-950/80 via-amber-950/70 to-purple-950/80 border-2 border-amber-500/80 shadow-[0_0_50px_rgba(245,158,11,0.28)] relative overflow-hidden space-y-5">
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
                  You Received <span className="text-emerald-400">$150 Income</span>! Reinvest $100 &amp; Withdraw $50
                </h3>
                <p className="text-xs text-amber-200/90 font-mono leading-relaxed max-w-2xl">
                  Reinvest <strong>$100</strong> within 24 hours to enter the next queue line and keep or withdraw the remaining <strong>$50</strong>. If 24 hours expire without reinvesting, you will be <strong>Checked Out</strong> and cannot receive Node Wonder income again!
                </p>
              </div>
            </div>

            {/* Countdown Box */}
            <div className="p-4 rounded-2xl bg-[#090214] border border-amber-500/60 text-center min-w-[210px] shrink-0">
              <span className="text-[10px] font-mono uppercase text-slate-400 tracking-wider block mb-1">
                24h Time Remaining
              </span>
              <div className="text-2xl sm:text-3xl font-black font-['Orbitron',monospace] text-amber-400 tracking-wider">
                {String(reinvestCountdown.hours).padStart(2, "0")}h :{" "}
                {String(reinvestCountdown.minutes).padStart(2, "0")}m :{" "}
                {String(reinvestCountdown.seconds).padStart(2, "0")}s
              </div>
              <span className="text-[10px] text-amber-300/80 font-mono block mt-1">
                Withdrawable Bal: ${balances.withdrawableBalance.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Direct Reinvest $100 + Withdraw $50 Split Bar Inside Node Wonder */}
          <div className="p-4 rounded-2xl bg-[#080212]/90 border border-amber-500/30 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-5 space-y-1">
              <label className="text-[11px] font-mono text-slate-300 font-bold uppercase block">
                BEP-20 Wallet Address (For $50 Withdrawal)
              </label>
              <input
                type="text"
                value={withdrawWalletAddress}
                onChange={(e) => setWithdrawWalletAddress(e.target.value)}
                placeholder="0x... Enter BEP-20 USDT address"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#04010a] border border-slate-700 focus:border-amber-400 text-xs font-mono text-white outline-none"
              />
            </div>

            <div className="lg:col-span-2 space-y-1">
              <label className="text-[11px] font-mono text-slate-300 font-bold uppercase block">
                Withdraw ($ Min 10)
              </label>
              <input
                type="number"
                min="10"
                step="1"
                value={withdrawAmountInput}
                onChange={(e) => setWithdrawAmountInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#04010a] border border-slate-700 focus:border-emerald-400 text-xs font-mono font-bold text-emerald-300 outline-none"
              />
            </div>

            <div className="lg:col-span-5 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleReinvestAndWithdrawSplit}
                disabled={isSubmitting || statusData.isBlockedByDirectRequirement}
                className="flex-1 px-4 py-2.5 rounded-xl font-['Orbitron',monospace] font-black text-[11px] uppercase tracking-wider text-black bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 hover:brightness-110 shadow-lg cursor-pointer transition disabled:opacity-50"
              >
                Reinvest $100 + Withdraw ${Number(withdrawAmountInput || 50).toFixed(0)}
              </button>
              <button
                type="button"
                onClick={handleActivateOrReinvest}
                disabled={isSubmitting || statusData.isBlockedByDirectRequirement}
                className="px-4 py-2.5 rounded-xl font-['Orbitron',monospace] font-black text-[11px] uppercase tracking-wider text-black bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-110 shadow-lg cursor-pointer transition disabled:opacity-50"
              >
                Reinvest $100 Only
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2B. 4-CYCLE DIRECT REFERRAL QUALIFICATION GATE (CYCLE 1-4 -> 5TH CYCLE COMPULSORY DIRECT) */}
      <div
        className={`p-5 rounded-3xl border shadow-lg ${
          statusData.isBlockedByDirectRequirement
            ? "bg-red-950/40 border-2 border-red-500/70"
            : statusData.isDirectRequirementMet
            ? "bg-emerald-950/25 border-emerald-500/40"
            : "bg-gradient-to-r from-[#140a2b] to-[#0a0618] border-purple-500/35"
        }`}
      >
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                statusData.isBlockedByDirectRequirement
                  ? "bg-red-500/20 border-red-500/50 text-red-400"
                  : statusData.isDirectRequirementMet
                  ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-400"
                  : "bg-purple-500/20 border-purple-500/40 text-purple-300"
              }`}
            >
              {statusData.isBlockedByDirectRequirement ? (
                <Lock className="w-5 h-5" />
              ) : (
                <Unlock className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-purple-300">
                  Cycle 5 Direct Referral Condition (Cycles 1–4 Tracker)
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                    statusData.isDirectRequirementMet
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      : statusData.isBlockedByDirectRequirement
                      ? "bg-red-500/20 text-red-300 border border-red-500/40"
                      : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                  }`}
                >
                  {statusData.isDirectRequirementMet
                    ? `✓ Qualified (${statusData.directNodeWonderCount} Direct NW Member)`
                    : `${statusData.directNodeWonderCount} / ${statusData.requiredDirectsForCycle5} Direct Node Wonder Member`}
                </span>
              </div>
              <h4 className="text-sm sm:text-base font-bold text-white mt-1 font-['Orbitron',monospace]">
                {statusData.isBlockedByDirectRequirement
                  ? "🔒 Cycle 5 Locked! Add 1 Direct Node Wonder Referral to Take 5th Time $150 Income"
                  : statusData.isDirectRequirementMet
                  ? "All Cycles Unlocked (Including 5th Cycle & Beyond)"
                  : `Free Cycles Used: ${Math.min(totalCyclesCompleted, 4)} / 4 • Add 1 Direct Before 5th Cycle`}
              </h4>
              <p className="text-xs text-slate-300 font-mono mt-1 leading-relaxed">
                Rules: You can take your <strong>1st to 4th Node Wonder incomes ($150 x 4)</strong> without a direct member. Between your 1st and 4th cycle (on cycle 1, 2, 3, or 4), <strong>1 direct Node Wonder referral ($100)</strong> is compulsory to unlock your <strong>5th time $150 income</strong>!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 w-full lg:w-auto">
            {isActiveId && referralLink ? (
              <>
                <button
                  type="button"
                  onClick={() => handleCopyRefLink("LEFT")}
                  className="flex-1 lg:flex-none px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-mono font-bold flex items-center justify-center gap-2 cursor-pointer transition"
                >
                  {copiedRef === "LEFT" ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedRef === "LEFT" ? "Left Copied!" : "Copy Left Link"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyRefLink("RIGHT")}
                  className="flex-1 lg:flex-none px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold flex items-center justify-center gap-2 cursor-pointer transition"
                >
                  {copiedRef === "RIGHT" ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedRef === "RIGHT" ? "Right Copied!" : "Copy Right Link"}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => navigate(AuthenticatedUserRouters.INVEST)}
                className="w-full lg:w-auto px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <Lock className="w-4 h-4 text-amber-400" />
                <span>Activate ID ($25) to Unlock Referral Links</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2C. PERMANENTLY CHECKED OUT BANNER */}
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
                Note: You still continue to earn 5% ($5.00) referral income whenever your direct referrals purchase the $100 Node Wonder package!
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2D. 72-HOUR MANDATORY ENTRY WINDOW (FOR NEW ACTIVATIONS) */}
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
                  Join within 72 hours of Lifetime Node Subscription activation, otherwise you will not be eligible.
                </div>
              </div>
            </div>

            <div className="px-4 py-2.5 rounded-xl bg-[#070110] border border-purple-500/50 text-center font-mono shrink-0">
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
            $5.00 per direct $100 package • {statusData.directNodeWonderCount} Direct NW
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#130b29] to-[#080414] border border-cyan-500/20 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-white font-bold uppercase">Withdrawable Balance</span>
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center text-cyan-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-['Orbitron',monospace] text-cyan-300 mt-2">
            ${balances.withdrawableBalance.toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-200 font-semibold mt-1 font-mono">
            Total NW Earned: ${(Number(totalEarnedFromCycles || 0) + Number(totalReferralIncome || 0)).toFixed(2)}
          </div>
        </div>
      </div>

      {/* 4. Active Queue Status Interactive Box & Direct Withdraw Control */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#170830] via-[#0d041c] to-[#06020c] border-2 border-purple-500/40 shadow-[0_0_40px_rgba(139,92,246,0.15)] relative overflow-hidden space-y-6">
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
                  Reinvest <span className="text-emerald-400">$100</span> &amp; Withdraw Remaining <span className="text-amber-400">$50</span>
                </>
              ) : statusData.isPermanentlyDisqualified ? (
                <>
                  <span className="text-red-400">Checked Out</span> (24h Window Expired)
                </>
              ) : (
                <>
                  Join the Queue for <span className="text-emerald-400">$100</span> &amp; Earn <span className="text-purple-400">$150</span>
                </>
              )}
            </h2>

            <p className="text-sm text-slate-300 max-w-xl leading-relaxed">
              {hasActivePackage ? (
                `Your ID is placed at Position #${activePackage?.queueNumber}. Whenever 2 new members join or reinvest under this program globally (across the entire company), you automatically receive $150 instant payout into your wallet!`
              ) : statusData.isAwaitingReinvest ? (
                "You just received your $150 income! Reinvest $100 before the 24-hour countdown ends to enter the next income line, and withdraw the remaining $50 profit right below."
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
                statusData.isBlockedByDirectRequirement ||
                hasActivePackage
              }
              onClick={handleActivateOrReinvest}
              className={`w-full py-3.5 rounded-xl text-center text-xs font-black uppercase tracking-wider text-white font-['Orbitron',monospace] flex items-center justify-center gap-2 cursor-pointer transition-all duration-300 ${
                statusData.isPermanentlyDisqualified || statusData.isBlockedByDirectRequirement
                  ? "bg-red-900/40 text-red-400 border border-red-500/40 cursor-not-allowed opacity-70"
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
              ) : statusData.isBlockedByDirectRequirement ? (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Need 1 Direct NW Member</span>
                </>
              ) : hasActivePackage ? (
                <>
                  <Clock className="w-4 h-4 text-purple-300" />
                  <span>Waiting in Queue (#{activePackage?.queueNumber})</span>
                </>
              ) : statusData.isAwaitingReinvest ? (
                <>
                  <RefreshCw className="w-4 h-4 text-black" />
                  <span>Reinvest $100 &amp; Continue Loop</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Activate Node Wonder ($100)</span>
                </>
              )}
            </button>

            <span className="text-[10px] text-slate-400 block font-mono">
              {statusData.isBlockedByDirectRequirement
                ? "Add 1 direct referral in Node Wonder ($100) to unlock Cycle 5!"
                : statusData.isAwaitingReinvest
                ? "Reinvest within 24 hours to keep your income line active!"
                : "2 Subsequent IDs trigger $150 payout. Reinvest $100 to cycle again."}
            </span>
          </div>
        </div>

        {/* Built-in Node Wonder Profit Withdrawal Option ($50 / >= $10) */}
        {balances.withdrawableBalance >= 10 && (
          <div className="pt-5 border-t border-purple-500/20 flex flex-col md:flex-row items-end gap-4">
            <div className="flex-1 w-full">
              <div className="text-xs font-mono font-bold text-emerald-300 uppercase mb-1 flex items-center gap-1.5">
                <ArrowUpRight className="w-4 h-4" />
                <span>Withdraw Node Wonder Profit Directly (e.g. Remaining $50 • Min $10 • 10% Admin Charge)</span>
              </div>
              <input
                type="text"
                value={withdrawWalletAddress}
                onChange={(e) => setWithdrawWalletAddress(e.target.value)}
                placeholder="0x... Your BEP-20 Wallet Address"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070210] border border-slate-700 focus:border-emerald-400 text-xs font-mono text-white outline-none"
              />
            </div>
            <div className="w-full md:w-36">
              <label className="text-[10px] font-mono text-slate-400 block mb-1">Amount ($)</label>
              <input
                type="number"
                min="10"
                step="1"
                value={withdrawAmountInput}
                onChange={(e) => setWithdrawAmountInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#070210] border border-slate-700 focus:border-emerald-400 text-xs font-mono font-bold text-emerald-300 outline-none"
              />
            </div>
            <button
              type="button"
              onClick={handleDirectNodeWonderWithdraw}
              disabled={isSubmitting}
              className="w-full md:w-auto px-5 py-2.5 rounded-xl font-['Orbitron',monospace] font-black text-xs uppercase tracking-wider text-black bg-emerald-400 hover:bg-emerald-300 cursor-pointer transition shrink-0"
            >
              Withdraw ${Number(withdrawAmountInput || 50).toFixed(0)} Now
            </button>
          </div>
        )}
      </div>

      {/* 5. Complete Node Wonder Loop Rules & Conditions */}
      <div className="p-6 rounded-3xl bg-[#0d071c] border border-purple-500/20 space-y-4">
        <h3 className="text-base font-bold text-white font-['Orbitron',monospace] flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-purple-400" />
          <span>Complete Node Wonder Loop Rules &amp; Conditions</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
          <div className="p-4 rounded-2xl bg-[#06020c] border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-purple-400 font-bold">
              <Clock className="w-4 h-4" />
              <span>1. 72-Hour Mandatory Entry</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              After activating your $25 Lifetime Node Subscription, you must enter Node Wonder ($100) within <strong>72 hours</strong>. Otherwise you will not be eligible.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#06020c] border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold">
              <RefreshCw className="w-4 h-4" />
              <span>2. 2-to-1 Queue ($150 + $100/$50 Split)</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              When 2 IDs join globally, you get <strong>$150</strong>. Reinvest <strong>$100</strong> within <strong>24 hours</strong> to enter the next line &amp; withdraw remaining <strong>$50</strong>. Missing 24h permanently checks you out.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#06020c] border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-cyan-400 font-bold">
              <Users className="w-4 h-4" />
              <span>3. 1 Direct Compulsory for Cycle 5</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Between your <strong>1st and 4th cycle</strong> ($150 x 4), at least <strong>1 direct referral</strong> must activate Node Wonder ($100) to unlock your <strong>5th time $150 income</strong>.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#06020c] border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-amber-400 font-bold">
              <Share2 className="w-4 h-4" />
              <span>4. 5% Node Wonder Referral ($5)</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Whenever your direct referral purchases or reinvests the <strong>$100</strong> Node Wonder package, you earn an instant <strong>5% ($5.00)</strong> Node Wonder Referral Income!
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
    </div>
  );
};

export default NodeWonderPage;
