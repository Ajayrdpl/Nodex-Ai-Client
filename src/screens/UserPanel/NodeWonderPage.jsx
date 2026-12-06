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
  CheckCircle,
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
  getMyNodeWonderWithdrawalHistoryApi,
  getGlobalNodeWonderQueueApi,
  getAvailableIncomeBalance,
  resolveInvestmentPaymentConfig,
} from "../../api/user.api";
import { AuthenticatedUserRouters } from "../../constants/routes";
import { getInjectedProvider } from "../../utils/additionalFunc";
import Pagination from "../../components/Screen/UserPanel/Pagination";

const USDT_ADDRESS = import.meta.env.VITE_USDT_ADDRESS || "0x55d398326f99059fF775485246999027B3197955";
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
  const [topCompletedUsers, setTopCompletedUsers] = useState([]);
  const [loopStats, setLoopStats] = useState({
    totalCompletedCount: 0,
    totalCompletedUsersCount: 0,
    totalWaitingCount: 0,
  });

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
  const [nwWithdrawals, setNwWithdrawals] = useState([]);
  const [nwWithdrawalSummary, setNwWithdrawalSummary] = useState({
    totalRequested: 0,
    totalPending: 0,
    totalCompleted: 0,
    totalNetPaid: 0,
  });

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
        const qData = queueRes.data || {};
        const list = Array.isArray(qData)
          ? qData
          : Array.isArray(qData?.waitingUsers)
          ? qData.waitingUsers
          : Array.isArray(qData?.activeQueue)
          ? qData.activeQueue
          : Array.isArray(queueRes?.queue)
          ? queueRes.queue
          : [];
        setGlobalQueue(list.slice(0, 10));
        setTopCompletedUsers(Array.isArray(qData?.topCompletedUsers) ? qData.topCompletedUsers.slice(0, 10) : []);
        setLoopStats({
          totalCompletedCount: Number(qData?.stats?.totalCompletedCount ?? qData?.stats?.totalCompleted ?? 0),
          totalCompletedUsersCount: Number(qData?.stats?.totalCompletedUsersCount ?? 0),
          totalWaitingCount: Number(qData?.stats?.totalWaitingCount ?? qData?.stats?.totalQueued ?? list.length),
        });
      } else {
        setGlobalQueue([]);
        setTopCompletedUsers([]);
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

  const fetchNwWithdrawals = async () => {
    try {
      const res = await getMyNodeWonderWithdrawalHistoryApi({ page: 1, limit: 100 });
      if (res?.success) {
        setNwWithdrawals(Array.isArray(res.data) ? res.data : []);
        if (res.summary) setNwWithdrawalSummary(res.summary);
      } else {
        setNwWithdrawals([]);
      }
    } catch (err) {
      console.error("fetchNwWithdrawals error:", err);
    }
  };

  useEffect(() => {
    fetchData();
    fetchNwWithdrawals();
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
  const leftReferralLink = userOwnId
    ? `${window.location.origin}/register?referral=${encodeURIComponent(userOwnId)}&position=LEFT`
    : "";
  const rightReferralLink = userOwnId
    ? `${window.location.origin}/register?referral=${encodeURIComponent(userOwnId)}&position=RIGHT`
    : "";
  const referralLink = leftReferralLink;

  const handleCopyRefLink = (side = "LEFT") => {
    const url = side === "RIGHT" ? rightReferralLink : leftReferralLink;
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopiedRef(side);
    if (!isActiveId) {
      toast.warning(`${side === "RIGHT" ? "Right" : "Left"} link copied, but ID is inactive! First activate ID ($25), then this link will work.`);
    } else {
      toast.success(`${side === "RIGHT" ? "Right" : "Left"} referral link copied!`);
    }
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const handleActivateOrReinvest = async () => {
    const cost = 100;

    if (statusData.isPermanentlyDisqualified) {
      Swal.fire({
        icon: "error",
        title: "Checked Out - Ineligible",
        text: statusData.disqualifiedReason || "You are permanently checked out and cannot participate in Node Wonder Loop.",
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

    if (statusData.hasPendingDirectPayout) {
      Swal.fire({
        icon: "warning",
        title: "1 Direct Node Wonder Loop Member Required",
        text: `Your Cycle 5 entry completed 2 global joinings! Add at least 1 direct referral ($100 Node Wonder Loop) to unlock & release your $150 payout!`,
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
        title: isReinvest ? "Reinvest $100 & Continue Loop" : "Activate Node Wonder Loop ($100)",
        html: isReinvest
          ? `Reinvest $100 from your balance to enter the next loop line? The remaining $50 stays withdrawable anytime!`
          : `Invest $100 to join the global 2-ID loop and receive $150 when 2 IDs join?`,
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
            title: isReinvest ? "Reinvested Successfully!" : "Node Wonder Loop Activated!",
            text: res.message || "You have successfully entered the Node Wonder Loop!",
            confirmButtonColor: "#8B5CF6",
          });
          fetchData();
          fetchHistory();
        } else {
          toast.error(res?.message || "Operation failed");
        }
      } catch (err) {
        toast.error(err.message || "Failed to process Node Wonder Loop");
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
        const { recipientAddress, usdtAddress } = await resolveInvestmentPaymentConfig();
        if (!recipientAddress || !ethers.isAddress(recipientAddress)) {
          throw new Error("Company investment wallet address is not configured in .env.");
        }

        const usdtContract = new ethers.Contract(usdtAddress || USDT_ADDRESS, USDT_ABI, signer);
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
            title: "On-Chain Node Wonder Loop Activated!",
            text: `Confirmed! Hash: ${tx.hash.substring(0, 16)}... You are placed in the loop!`,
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
    if (statusData.hasPendingDirectPayout) {
      toast.error("Add 1 direct Node Wonder Loop referral first to release your held $150 Cycle 5+ payout.");
      return;
    }

    const netPayout = (withdrawAmt * 0.90).toFixed(2);
    const confirm = await Swal.fire({
      title: "Reinvest $100 & Withdraw $" + withdrawAmt.toFixed(2),
      html: `
        <div style="text-align:left;font-size:13px;line-height:1.6;">
          <p>• <strong>$100.00</strong> will be reinvested into the next Node Wonder Loop line.</p>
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
        fetchNwWithdrawals();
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
        fetchNwWithdrawals();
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
  const nwReinvestCount = Number(statusData?.reinvestCount || 0);
  const nwReinvestedAmount = Number(
    statusData?.totalReinvestedAmount ?? (nwReinvestCount * 100)
  );
  const nwMandatoryReserve = Number(
    statusData?.mandatoryReinvestReserve ?? (statusData?.isAwaitingReinvest ? 100 : 0)
  );
  const nwCycleWithdrawableTotal = Number(
    statusData?.nwCycleWithdrawableTotal ?? ((totalEarnedFromCycles * 50) / 150)
  );
  const nwAlreadyWithdrawn = Number(statusData?.nwAlreadyWithdrawn || 0);
  const nwWithdrawableAvailable = Number(
    statusData?.nwWithdrawableAvailable ??
      Math.max(
        0,
        Math.min(
          Math.max(0, balances.withdrawableBalance - nwMandatoryReserve),
          nwCycleWithdrawableTotal + totalReferralIncome - nwAlreadyWithdrawn
        )
      )
  );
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
            <span>NODE WONDER LOOP PROGRAM • GLOBAL 2-ID LOOP</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-['Orbitron',monospace] tracking-wider">
            Node Wonder Loop Program ($100 / $150)
          </h1>
          <p className="text-slate-400 text-sm mt-1 max-w-3xl">
            Activate with <strong className="text-purple-400">$100</strong>. When <strong className="text-emerald-400">any 2 IDs</strong> join under this program globally, you receive <strong className="text-emerald-400">$150 Income</strong>! Reinvest $100 within 24 hours &amp; withdraw remaining $50, plus earn <strong className="text-amber-400">5% ($5.00)</strong> every time your direct referral buys or reinvests Node Wonder Loop.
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

      {/* 2A. 24-HOUR REINVEST COUNTDOWN BANNER (WHEN $150 RECEIVED) */}
      {statusData.isAwaitingReinvest && !reinvestCountdown.isExpired && (
        <div className="p-6 rounded-3xl bg-gradient-to-r from-red-950/80 via-amber-950/70 to-purple-950/80 border-2 border-amber-500/80 shadow-[0_0_50px_rgba(245,158,11,0.28)] relative overflow-hidden">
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
                  Reinvest <strong>$100</strong> within 24 hours to enter the next loop line and keep or withdraw the remaining <strong>$50</strong>. If 24 hours expire without reinvesting, you will be <strong>Checked Out</strong> and cannot receive Node Wonder Loop income again!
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
        </div>
      )}

      {/* ALWAYS-VISIBLE $150 INCOME SPLIT OPTION ($100 REINVEST + $50 WITHDRAW) */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-[#0e1b2d] via-[#121024] to-[#0c1a16] border border-emerald-500/35 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-400 block">
              $150 INCOME SPLIT ACTION PANEL
            </span>
            <h3 className="text-lg font-black font-['Orbitron',monospace] text-white">
              Reinvest $100 in Node Wonder Loop &amp; Withdraw $50 Profit
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className="px-3 py-1 rounded-xl bg-[#070b14] border border-slate-700 text-slate-300">
              Available Bal: <strong className="text-emerald-400">${balances.walletBalance.toFixed(2)}</strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          <div className="lg:col-span-5 space-y-1">
            <label className="text-[11px] font-mono text-slate-300 font-bold uppercase block">
              BEP-20 Wallet Address (For $50 Withdrawal)
            </label>
            <input
              type="text"
              value={withdrawWalletAddress}
              onChange={(e) => setWithdrawWalletAddress(e.target.value)}
              placeholder="0x... Enter BEP-20 USDT address"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#04060d] border border-slate-700 focus:border-amber-400 text-xs font-mono text-white outline-none"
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
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#04060d] border border-slate-700 focus:border-emerald-400 text-xs font-mono font-bold text-emerald-300 outline-none"
            />
          </div>

          <div className="lg:col-span-5 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleReinvestAndWithdrawSplit}
              disabled={isSubmitting || statusData.hasPendingDirectPayout}
              className="flex-1 px-4 py-2.5 rounded-xl font-['Orbitron',monospace] font-black text-[11px] uppercase tracking-wider text-black bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 hover:brightness-110 shadow-lg cursor-pointer transition disabled:opacity-50"
            >
              Reinvest $100 + Withdraw ${Number(withdrawAmountInput || 50).toFixed(0)}
            </button>
            <button
              type="button"
              onClick={handleActivateOrReinvest}
              disabled={isSubmitting || statusData.hasPendingDirectPayout || hasActivePackage}
              className="px-4 py-2.5 rounded-xl font-['Orbitron',monospace] font-black text-[11px] uppercase tracking-wider text-black bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-110 shadow-lg cursor-pointer transition disabled:opacity-50"
            >
              Reinvest $100 Only
            </button>
          </div>
        </div>
        <div className="text-[11px] font-mono text-slate-400">
          When you earn $150, split $100 back into the next Node Wonder Loop and withdraw $50 (10% admin fee = ${(Number(withdrawAmountInput || 50) * 0.9).toFixed(2)} net).
        </div>
      </div>

      {/* HELD CYCLE 5 PAYOUT BANNER */}
      {statusData.hasPendingDirectPayout && (
        <div className="p-5 rounded-3xl bg-amber-950/50 border-2 border-amber-500/80 shadow-[0_0_30px_rgba(245,158,11,0.2)] flex items-start gap-4">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/20 border border-amber-500/50 flex items-center justify-center shrink-0 text-amber-400">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black font-['Orbitron',monospace] text-amber-300">
              Cycle 5 Completed 2/2 — Add 1 Direct Referral to Release Your $150 Payout!
            </h3>
            <p className="text-xs text-amber-100/90 font-mono mt-1 leading-relaxed">
              Your Cycle 5 position (#{statusData.pendingDirectEntry?.queueNumber || statusData.currentQueueNumber}) has received 2 global entries. As soon as 1 direct referral joins the $100 Node Wonder Loop package, your $150 income is automatically credited to your wallet!
            </p>
          </div>
        </div>
      )}

      {/* 2B. 4-CYCLE DIRECT REFERRAL QUALIFICATION GATE (CYCLE 1-4 -> 5TH CYCLE COMPULSORY DIRECT) */}
      <div
        className={`p-5 rounded-3xl border shadow-lg ${
          statusData.hasPendingDirectPayout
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
                statusData.hasPendingDirectPayout
                  ? "bg-red-500/20 border-red-500/50 text-red-400"
                  : statusData.isDirectRequirementMet
                  ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-400"
                  : "bg-purple-500/20 border-purple-500/40 text-purple-300"
              }`}
            >
              {statusData.hasPendingDirectPayout ? (
                <Lock className="w-5 h-5" />
              ) : (
                <Unlock className="w-5 h-5" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-purple-300">
                  Cycle 1–4 Free Entry • Cycle 5 Payout Rule
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                    statusData.isDirectRequirementMet
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      : statusData.hasPendingDirectPayout
                      ? "bg-red-500/20 text-red-300 border border-red-500/40"
                      : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                  }`}
                >
                  {statusData.isDirectRequirementMet
                    ? `✓ Qualified (${statusData.directNodeWonderCount} Direct NW Member)`
                    : `${statusData.directNodeWonderCount} / ${statusData.requiredDirectsForCycle5} Direct Node Wonder Loop Member`}
                </span>
              </div>
              <h4 className="text-sm sm:text-base font-bold text-white mt-1 font-['Orbitron',monospace]">
                {statusData.hasPendingDirectPayout
                  ? "🔒 Cycle 5 Payout Held! Add 1 Direct Referral to Release $150 Income"
                  : statusData.isDirectRequirementMet
                  ? "All Cycles Unlocked (Including 5th Cycle & Beyond)"
                  : totalCyclesCompleted >= 4
                  ? "Cycle 5 Entry Allowed — Add 1 Direct Referral Before Receiving 5th $150 Income"
                  : `Free Cycles Used: ${Math.min(totalCyclesCompleted, 4)} / 4 • Add 1 Direct Before 5th $150 Payout`}
              </h4>
              <p className="text-xs text-slate-300 font-mono mt-1 leading-relaxed">
                Rules: You can complete your <strong>1st to 4th Node Wonder Loop incomes ($150 x 4)</strong> without a direct member. Even without a direct, you can still <strong>enter Cycle 5 ($100)</strong> — and your <strong>5th $150 income unlocks</strong> as soon as you add <strong>1 direct Node Wonder Loop referral</strong> (between Cycles 1–4 or before taking 5th income)!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 w-full lg:w-auto">
            {referralLink && (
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
            )}
            {!isActiveId && (
              <button
                type="button"
                onClick={() => navigate(AuthenticatedUserRouters.INVEST)}
                className="w-full lg:w-auto px-4 py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <Lock className="w-4 h-4 text-amber-400" />
                <span>Inactive ID • Activate ($25) For Link to Work</span>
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
                Note: You still continue to earn 5% ($5.00) referral income whenever your direct referrals purchase the $100 Node Wonder Loop package!
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2D. 72-HOUR MANDATORY ENTRY WINDOW (HIGHLIGHTED FOR NEW ACTIVATIONS) */}
      {statusData.hasNeverJoined && !statusData.isPermanentlyDisqualified && (
        <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-r from-amber-950/75 via-[#1a0b2e] to-amber-950/75 border-2 border-amber-400/90 shadow-[0_0_35px_rgba(245,158,11,0.3)] relative overflow-hidden">
          <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 relative z-10">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
                <Clock className="w-6 h-6 animate-pulse" />
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-950 animate-ping" />
                  72h Entry Deadline • Highlighted
                </div>
                <div className="text-sm sm:text-base font-bold font-mono uppercase text-amber-200 leading-snug">
                  72 Hours Under Node Wonder Loop Program Entry is Mandatory
                </div>
                <div className="text-xs sm:text-sm font-semibold text-white/95">
                  Join within 72 hours of Lifetime Node Subscription activation, otherwise you will not be eligible.
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0">
              <div className="px-5 py-3 rounded-2xl bg-[#070110]/95 border border-amber-400/60 text-center font-mono shadow-inner">
                <span className="text-[10px] text-amber-300 uppercase tracking-wider font-bold block">
                  72h Entry Deadline
                </span>
                <span className="text-lg sm:text-xl font-black font-['Orbitron',monospace] text-amber-300">
                  {!statusData.isIdActive ? (
                    "72h : 00m : 00s"
                  ) : entryCountdown.isExpired || statusData.isEntryExpired ? (
                    <span className="text-red-400">EXPIRED</span>
                  ) : (
                    `${entryCountdown.days > 0 ? `${entryCountdown.days}d : ` : ""}${String(
                      entryCountdown.hours
                    ).padStart(2, "0")}h : ${String(entryCountdown.minutes).padStart(2, "0")}m : ${String(
                      entryCountdown.seconds
                    ).padStart(2, "0")}s`
                  )}
                </span>
                {!statusData.isIdActive && (
                  <span className="text-[10px] text-slate-400 block mt-0.5">
                    Starts on $25 Activation
                  </span>
                )}
              </div>

              {!statusData.isIdActive && (
                <button
                  type="button"
                  onClick={() => navigate(AuthenticatedUserRouters.INVEST)}
                  className="px-4 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black font-mono uppercase tracking-wider transition cursor-pointer shadow-lg"
                >
                  Activate $25 ID First
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. Top Stats Overview — Reinvestment ($100) & Withdrawable ($50) Strictly Separated */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#0b2329] to-[#061218] border border-cyan-500/40 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-cyan-300 font-bold uppercase">NW Withdrawable (User)</span>
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center text-cyan-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-['Orbitron',monospace] text-cyan-300 mt-2">
            ${nwWithdrawableAvailable.toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-200 font-semibold mt-1 font-mono">
            Loop Net ($50/ea): ${nwCycleWithdrawableTotal.toFixed(2)} • Withdrawn: ${nwAlreadyWithdrawn.toFixed(2)}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#1f1207] to-[#0b0602] border border-amber-500/40 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-amber-300 font-bold uppercase">NW Reinvestment ($100)</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 flex items-center justify-center text-amber-400">
              <RefreshCw className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-['Orbitron',monospace] text-amber-300 mt-2">
            ${nwReinvestedAmount.toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-200 font-semibold mt-1 font-mono">
            {nwReinvestCount} Reinvests ($100/ea)
            {nwMandatoryReserve > 0 ? ` • Reserved Now: $${nwMandatoryReserve}` : " • Kept Separate"}
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#130b29] to-[#080414] border border-emerald-500/20 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono text-white font-bold uppercase">Gross Cycle ($150)</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 flex items-center justify-center text-emerald-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-['Orbitron',monospace] text-emerald-400 mt-2">
            ${Number(totalEarnedFromCycles || 0).toFixed(2)}
          </div>
          <div className="text-[11px] text-slate-200 font-semibold mt-1 font-mono">
            {totalCyclesCompleted} Cycles ($100 Reinvest + $50 Withdraw)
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
            $5.00 per direct $100 • {statusData.directNodeWonderCount} Direct NW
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
                "Activate your $100 package now to enter the global 2-ID Node Wonder Loop line. When any 2 IDs join under this program globally, you instantly receive $150!"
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
              Node Wonder Loop Package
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
                statusData.hasPendingDirectPayout ||
                hasActivePackage
              }
              onClick={handleActivateOrReinvest}
              className={`w-full py-3.5 rounded-xl text-center text-xs font-black uppercase tracking-wider text-white font-['Orbitron',monospace] flex items-center justify-center gap-2 cursor-pointer transition-all duration-300 ${
                statusData.isPermanentlyDisqualified || statusData.hasPendingDirectPayout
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
              ) : statusData.hasPendingDirectPayout ? (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Add 1 Direct to Unlock $150</span>
                </>
              ) : hasActivePackage ? (
                <>
                  <Clock className="w-4 h-4 text-purple-300" />
                  <span>Waiting in Loop (#{activePackage?.queueNumber})</span>
                </>
              ) : statusData.isAwaitingReinvest ? (
                <>
                  <RefreshCw className="w-4 h-4 text-black" />
                  <span>Reinvest $100 &amp; Continue Loop</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>{totalCyclesCompleted >= 4 ? "Enter Cycle 5 ($100)" : "Activate Node Wonder Loop ($100)"}</span>
                </>
              )}
            </button>

            <span className="text-[10px] text-slate-400 block font-mono">
              {statusData.hasPendingDirectPayout
                ? "Add 1 direct referral in Node Wonder Loop ($100) to release your $150 payout!"
                : statusData.isAwaitingReinvest
                ? "Reinvest within 24 hours to keep your income line active!"
                : "2 Subsequent IDs trigger $150 payout. Reinvest $100 to cycle again."}
            </span>
          </div>
        </div>

        {/* Built-in Node Wonder Profit Withdrawal Option ($50 / >= $10 — $100 Reinvest Reserved Separately) */}
        {nwWithdrawableAvailable >= 10 && (
          <div className="pt-5 border-t border-purple-500/20 flex flex-col md:flex-row items-end gap-4">
            <div className="flex-1 w-full">
              <div className="text-xs font-mono font-bold text-emerald-300 uppercase mb-1 flex items-center gap-1.5">
                <ArrowUpRight className="w-4 h-4" />
                <span>
                  Withdraw Node Wonder Profit (Available: ${nwWithdrawableAvailable.toFixed(2)} • $100 Reinvest Kept Separate • 10% Charge)
                </span>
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
              <label className="text-[10px] font-mono text-slate-400 block mb-1">
                Amount (Max ${nwWithdrawableAvailable.toFixed(0)})
              </label>
              <input
                type="number"
                min="10"
                max={nwWithdrawableAvailable}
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
              After activating your $25 Lifetime Node Subscription, you must enter Node Wonder Loop ($100) within <strong>72 hours</strong>. Otherwise you will not be eligible.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#06020c] border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-bold">
              <RefreshCw className="w-4 h-4" />
              <span>2. Global 2-ID Loop ($150 + $100/$50 Split)</span>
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
              Between your <strong>1st and 4th cycle</strong> ($150 x 4), at least <strong>1 direct referral</strong> must activate Node Wonder Loop ($100) to unlock your <strong>5th time $150 income</strong>.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#06020c] border border-slate-800 space-y-2">
            <div className="flex items-center gap-2 text-amber-400 font-bold">
              <Share2 className="w-4 h-4" />
              <span>4. 5% Node Wonder Loop Referral ($5)</span>
            </div>
            <p className="text-slate-300 leading-relaxed">
              Whenever your direct referral purchases or reinvests the <strong>$100</strong> Node Wonder Loop package, you earn an instant <strong>5% ($5.00)</strong> Node Wonder Loop Referral Income!
            </p>
          </div>
        </div>
      </div>

      {/* 7. Top 10 Completed ($150 Green) & Top 10 Waiting Users (Yellow) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top 10 Completed Users ($150 Received - Green Button) */}
        <div className="p-6 rounded-3xl bg-[#0a1312] border border-emerald-500/30 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base sm:text-lg font-bold text-white font-['Orbitron',monospace] flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span>Top 10 Completed ($150 Received)</span>
            </h3>
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-mono font-bold">
              Total: {loopStats.totalCompletedCount}
            </span>
          </div>

          {topCompletedUsers.length === 0 ? (
            <div className="py-10 text-center text-slate-500 font-mono text-xs">
              No completed $150 Node Wonder Loop achievers yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-[#05090a] text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">User</th>
                    <th className="py-2.5 px-3">Total Income</th>
                    <th className="py-2.5 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {topCompletedUsers.slice(0, 10).map((item, idx) => (
                    <tr key={item._id || idx} className="hover:bg-emerald-950/20 transition-colors">
                      <td className="py-2.5 px-3 font-bold text-emerald-300">#{idx + 1}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-white">@{item.username || item.user?.username || "NODEX_USER"}</div>
                        <div className="text-[10px] text-emerald-300">ID: {item.memberId || item.user?.id || "—"}</div>
                      </td>
                      <td className="py-2.5 px-3 font-bold text-emerald-400">
                        ${Number(item.totalEarned || 150).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <span className="inline-block px-2.5 py-1 rounded-lg bg-emerald-500 text-slate-950 text-[10px] font-black uppercase">
                          $150 Completed
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Top 10 Waiting Users (Yellow Button) */}
        <div className="p-6 rounded-3xl bg-[#131109] border border-amber-500/30 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base sm:text-lg font-bold text-white font-['Orbitron',monospace] flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" />
              <span>Top 10 Waiting in Node Wonder Loop</span>
            </h3>
            <span className="px-2.5 py-1 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[11px] font-mono font-bold">
              Waiting: {loopStats.totalWaitingCount}
            </span>
          </div>

          {queueList.length === 0 ? (
            <div className="py-10 text-center text-slate-500 font-mono text-xs">
              No users currently waiting in the loop.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-[#090804] text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Line #</th>
                    <th className="py-2.5 px-3">User</th>
                    <th className="py-2.5 px-3">Progress</th>
                    <th className="py-2.5 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {queueList.slice(0, 10).map((item, idx) => (
                    <tr key={item._id} className="hover:bg-amber-950/20 transition-colors">
                      <td className="py-2.5 px-3 font-bold text-amber-300">#{item.waitingPosition || idx + 1}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-white">@{item.user?.username || item.username || "NODEX_USER"}</div>
                        <div className="text-[10px] text-amber-300">ID: {item.user?.id || item.memberId || "—"}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">
                        <span className="font-bold text-white">{item.subsequentIdsCount || 0}</span> / 2
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <span className="inline-block px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-black uppercase">
                          Waiting
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* 8A. My Node Wonder Withdrawal History */}
      <div className="p-6 rounded-3xl bg-[#0b1020] border border-cyan-500/25 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-white font-['Orbitron',monospace] flex items-center gap-2">
            <ArrowUpRight className="w-4 h-4 text-cyan-400" />
            <span>My Node Wonder Withdrawal History ({nwWithdrawals.length})</span>
          </h3>
          <div className="flex flex-wrap gap-2 text-[11px] font-mono">
            <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30">
              Pending: ${Number(nwWithdrawalSummary.totalPending || 0).toFixed(2)}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              Paid: ${Number(nwWithdrawalSummary.totalCompleted || 0).toFixed(2)}
            </span>
          </div>
        </div>

        {nwWithdrawals.length === 0 ? (
          <div className="py-10 text-center text-slate-500 font-mono text-xs">
            No Node Wonder withdrawals submitted yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead className="bg-[#050811] text-slate-400 uppercase text-[10px] tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Request ID</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Gross ($)</th>
                  <th className="py-3 px-4">10% Fee</th>
                  <th className="py-3 px-4">Net Payout</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Details / Hash</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {nwWithdrawals.map((w) => {
                  const gross = Number(w.investment || w.requestedAmount || 0);
                  const fee = Number(w.gasFee || 0);
                  const net = Number(w.exchangeAmount ?? w.netAmount ?? gross - fee);
                  const st = String(w.status || "Pending");
                  const stLower = st.toLowerCase();
                  const badgeCls =
                    stLower === "completed" || stLower === "approved"
                      ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/40"
                      : stLower === "cancelled" || stLower === "rejected"
                      ? "bg-rose-500/20 text-rose-400 border-rose-500/40"
                      : "bg-amber-500/20 text-amber-300 border-amber-500/40";
                  return (
                    <tr key={w._id} className="hover:bg-cyan-950/20 transition-colors">
                      <td className="py-3 px-4 font-bold text-cyan-300">{w.id || w._id?.slice(-8)}</td>
                      <td className="py-3 px-4 text-slate-400">
                        {w.createdAt ? new Date(w.createdAt).toLocaleString() : "—"}
                      </td>
                      <td className="py-3 px-4 font-bold text-white">${gross.toFixed(2)}</td>
                      <td className="py-3 px-4 text-rose-400">-${fee.toFixed(2)}</td>
                      <td className="py-3 px-4 font-bold text-emerald-400">${net.toFixed(2)}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${badgeCls}`}>
                          {stLower === "completed" ? "PAID" : st.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-300 max-w-xs truncate" title={w.hash || w.remark}>
                        {w.hash || w.remark || "Awaiting Admin Payout"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 8. My Node Wonder History Table */}
      <div className="p-6 rounded-3xl bg-[#0d071c] border border-slate-800 space-y-4">
        <h3 className="text-lg font-bold text-white font-['Orbitron',monospace] flex items-center gap-2">
          <History className="w-4 h-4 text-emerald-400" />
          <span>My Node Wonder Loop Earnings History</span>
        </h3>

        {safeHistoryList.length === 0 ? (
          <div className="py-12 text-center text-slate-500 font-mono text-xs">
            No Node Wonder Loop income credited yet.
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
