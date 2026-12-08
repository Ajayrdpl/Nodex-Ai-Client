import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  TrendingUp,
  ShieldCheck,
  Zap,
  Copy,
  Check,
  Users,
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
  Flame,
  Award,
  Crown,
  Share2,
  Activity,
  DollarSign,
  Layers,
  BarChart3,
  UserCheck,
  Globe,
  Sparkles,
  Target,
  Clock,
  Briefcase,
  CheckCircle2,
  Lock,
  Headphones,
} from "lucide-react";
import { toast } from "react-toastify";

import StatCard from "../../components/Screen/UserPanel/StatCard";
import { getIncomeTotal, getTransactionHistory } from "../../api/auth.api";
import {
  getIncomeSummaryApi,
  getAvailableIncomeBalance,
  getLevelInfoApi,
  getSalaryHistoryApi,
  getMySalaryRankApi,
  getMyNodeWonderStatusApi,
  getGlobalNodeWonderQueueApi,
} from "../../api/user.api";
import { setLoading } from "../../redux/slices/loadingSlice";
import {
  getIncomeTotalForAdminIncome,
  getTransactionHistoryForAdmin,
} from "../../api/admin.api";
import {
  AuthenticatedAdminRouters,
  AuthenticatedUserRouters,
} from "../../constants/routes";
import { maskWalletAddress } from "../../utils/additionalFunc";
import { MainContent } from "../../constants/mainContent";

const Dashboard1 = () => {
  const [transactionHistory, setTransactionHistory] = useState(null);
  const [totalIncome, setTotalIncome] = useState(null);
  const [incomeSummary, setIncomeSummary] = useState(null);
  const [dashboardUser, setDashboardUser] = useState(null);
  const [salaryRankData, setSalaryRankData] = useState(null);
  const [levelInfo, setLevelInfo] = useState(null);
  const [salaryData, setSalaryData] = useState(null);
  const [balanceData, setBalanceData] = useState(null);
  const [nwStatus, setNwStatus] = useState(null);
  const [nwQueue, setNwQueue] = useState(null);
  const [nowMs, setNowMs] = useState(Date.now());
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const role = useSelector((state) => state?.isLoggedUser?.role);
  const userInfo = useSelector((state) => state?.isLoggedUser?.data);

  const navigate = useNavigate();
  const dispatch = useDispatch();

  // Fetch Transaction History
  const fetchTransactionHistory = async () => {
    try {
      dispatch(setLoading(true));
      if (role === "USER") {
        const response = await getTransactionHistory();
        setTransactionHistory(response?.data);
      } else if (role === "ADMIN") {
        const response = await getTransactionHistoryForAdmin();
        setTransactionHistory(response?.data);
      }
    } catch (err) {
      console.error("Transaction history error:", err);
    } finally {
      dispatch(setLoading(false));
    }
  };

  useEffect(() => {
    fetchTransactionHistory();
  }, [role]);

  // Fetch Dashboard Stats & Incomes
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        dispatch(setLoading(true));
        if (role === "USER") {
          const [summaryRes, statsRes, lvlRes, salRes, balRes, rankRes, nwStatusRes, nwQueueRes] = await Promise.allSettled([
            getIncomeSummaryApi(),
            getIncomeTotal(),
            getLevelInfoApi(),
            getSalaryHistoryApi(),
            getAvailableIncomeBalance(),
            getMySalaryRankApi(),
            getMyNodeWonderStatusApi(),
            getGlobalNodeWonderQueueApi(),
          ]);

          if (summaryRes.status === "fulfilled" && summaryRes.value?.success) {
            setIncomeSummary(summaryRes.value?.data || {});
          }

          if (statsRes.status === "fulfilled" && statsRes.value?.success) {
            setTotalIncome(statsRes.value?.data || {});
            if (statsRes.value?.user) {
              setDashboardUser(statsRes.value.user);
            }
          }

          if (lvlRes.status === "fulfilled" && lvlRes.value?.success) {
            setLevelInfo(lvlRes.value?.data || {});
          }

          if (salRes.status === "fulfilled" && salRes.value?.success) {
            setSalaryData(salRes.value?.data || {});
          }

          if (balRes.status === "fulfilled" && balRes.value?.success) {
            setBalanceData(balRes.value?.data || {});
          }

          if (rankRes.status === "fulfilled" && rankRes.value?.success) {
            setSalaryRankData(rankRes.value?.data || {});
          }

          if (nwStatusRes.status === "fulfilled" && nwStatusRes.value?.success) {
            setNwStatus(nwStatusRes.value?.data || null);
          }

          if (nwQueueRes.status === "fulfilled" && nwQueueRes.value?.success) {
            setNwQueue(nwQueueRes.value?.data || null);
          }
        } else {
          const response = await getIncomeTotalForAdminIncome();
          if (response?.success) {
            setTotalIncome(response.data);
          }
        }
      } catch (err) {
        console.error("Dashboard fetch error:", err);
      } finally {
        dispatch(setLoading(false));
      }
    };

    fetchDashboardData();
  }, [dispatch, role]);

  useEffect(() => {
    if (role !== "USER" || !nwStatus?.entryDeadline) return;
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [role, nwStatus?.entryDeadline]);

  // Node Wonder 72h Entry Deadline & Live Queue Data
  const getEntryCountdown = () => {
    const deadline = nwStatus?.entryDeadline;
    if (!nwStatus?.isIdActive || !deadline) {
      return { hasDeadline: false, isExpired: false, days: 3, hours: 0, minutes: 0, seconds: 0 };
    }
    const diff = new Date(deadline).getTime() - nowMs;
    if (diff <= 0 || nwStatus?.isEntryExpired) {
      return { hasDeadline: true, isExpired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
    }
    const totalSec = Math.floor(diff / 1000);
    return {
      hasDeadline: true,
      isExpired: false,
      days: Math.floor(totalSec / 86400),
      hours: Math.floor((totalSec % 86400) / 3600),
      minutes: Math.floor((totalSec % 3600) / 60),
      seconds: totalSec % 60,
    };
  };

  const entryCountdown = getEntryCountdown();
  const nwTopCompleted = (
    nwQueue?.topCompletedUsers?.length > 0
      ? nwQueue.topCompletedUsers
      : nwQueue?.completedHistory || []
  ).slice(0, 10);
  const nwWaitingUsers = (nwQueue?.waitingUsers || nwQueue?.activeQueue || []).slice(0, 10);
  const nwStats = nwQueue?.stats || {};
  const nwTotalCompletedCount =
    nwStats?.totalCompletedUsersCount ?? nwStats?.totalCompletedCount ?? nwStats?.totalCompleted ?? nwTopCompleted.length;
  const nwTotalWaitingCount =
    nwStats?.totalWaitingCount ?? nwStats?.totalQueued ?? nwWaitingUsers.length;

  // Consolidate User & Stats Object (prioritize get-income-summary for complete NODEXAI income streams)
  const summaryStats = incomeSummary?.data || incomeSummary || {};
  const dashboardStats = totalIncome?.data || totalIncome || {};
  const stats = { ...dashboardStats, ...summaryStats };
  const userObj =
    incomeSummary?.user ||
    dashboardUser ||
    totalIncome?.user ||
    userInfo ||
    {};
  const incomes = {
    ...(totalIncome?.incomes || {}),
    ...(incomeSummary?.incomes || {}),
  };
  const salaryRank = incomeSummary?.salaryRank || totalIncome?.salaryRank || salaryRankData || {};

  // 1. PACKAGE (Active Staked Capital)
  const activeInvestment = Number(
    stats?.activeInvestment ??
    stats?.totalInvestment ??
    stats?.investment ??
    userObj?.activeInvestment ??
    userObj?.totalInvestment ??
    userObj?.investment ??
    0
  );

  // 2. CURRENT BALANCE (Withdrawal Wallet & Fund Wallet)
  const withdrawalWallet = Number(
    balanceData?.availableBalance ??
    balanceData?.totalIncome ??
    stats?.withdrawableBalance ??
    stats?.totalIncome ??
    incomes?.total ??
    userObj?.withdrawalWallet ??
    userObj?.earnings?.totalRoi ??
    0
  );

  const fundWallet = Number(
    balanceData?.fundWallet ??
    userObj?.fundWallet ??
    stats?.fundWallet ??
    userObj?.wallet ??
    0
  );

  // ── NODEXAI.IO 5 OFFICIAL INCOME STREAMS ──
  // 1. DIRECT INCOME (10% = $2.50 per Direct)
  const totalDirectIncome = Number(
    stats?.directIncome?.total ??
    incomes?.directIncome?.total ??
    stats?.totalReferral ??
    incomes?.referral?.total ??
    userObj?.earnings?.referralIncome ??
    0
  );
  const todayDirectIncome = Number(
    stats?.directIncome?.today ??
    incomes?.directIncome?.today ??
    stats?.todayReferral ??
    incomes?.referral?.today ??
    0
  );

  // 2. 10-LEVEL INCOME (20% = $5.00 across 10 levels)
  const totalLevelIncome = Number(
    stats?.levelIncome?.total ??
    incomes?.levelIncome?.total ??
    stats?.totalLevelRoi ??
    stats?.totalLevel ??
    incomes?.levelRoi?.total ??
    0
  );
  const todayLevelIncome = Number(
    stats?.levelIncome?.today ??
    incomes?.levelIncome?.today ??
    stats?.todayLevelRoi ??
    stats?.todayLevel ??
    incomes?.levelRoi?.today ??
    0
  );

  // 3. BINARY MATCHING INCOME (50% = $12.50, 1:1 Matching Bonus)
  const totalBinaryIncome = Number(
    stats?.totalBinaryIncome ??
    stats?.totalMatching ??
    stats?.binaryIncome?.total ??
    incomes?.binaryIncome?.total ??
    incomes?.matching?.total ??
    userObj?.binary?.totalBinaryEarned ??
    0
  );
  const todayBinaryIncome = Number(
    stats?.todayBinaryIncome ??
    stats?.todayMatching ??
    stats?.binaryIncome?.today ??
    incomes?.binaryIncome?.today ??
    userObj?.binary?.todayBinaryEarned ??
    0
  );
  const leftVolume = Number(userObj?.binary?.leftVolume ?? stats?.leftVolume ?? 0);
  const rightVolume = Number(userObj?.binary?.rightVolume ?? stats?.rightVolume ?? 0);
  const carryLeft = Number(userObj?.binary?.carryLeft ?? stats?.carryLeft ?? 0);
  const carryRight = Number(userObj?.binary?.carryRight ?? stats?.carryRight ?? 0);

  // 4. CLUB INCOME (10% C.T.O Pool + Milestone Rewards: Puma $150, Pajero $300, Panther $500)
  const totalClubIncome = Number(
    stats?.clubIncome?.total ??
    incomes?.clubIncome?.total ??
    userObj?.club?.rewardsPaid ??
    stats?.totalRoyalty ??
    incomes?.royalty?.total ??
    0
  );
  const isPuma = Boolean(userObj?.club?.pumaAchieved);
  const isPajero = Boolean(userObj?.club?.pajeroAchieved);
  const isPanther = Boolean(userObj?.club?.pantherAchieved);
  const activeClubTier = isPanther ? "Panther ($500+2% CTO)" : isPajero ? "Pajero ($300+3% CTO)" : isPuma ? "Puma ($150+5% CTO)" : "No Club Yet";

  // 5. COMMUNITY DEVELOPMENT & BONANZA (10%)
  const totalCommunity = Number(
    stats?.communitySupport?.total ??
    incomes?.communitySupport?.total ??
    stats?.totalBonanza ??
    0
  );

  // 6. NODE WONDER (Universal 2-ID Queue + 5% Referral)
  const totalNodeWonderCycle = Math.max(
    Number(
      stats?.totalNodeWonderIncome ??
      stats?.nodeWonderIncome?.total ??
      incomes?.nodeWonderIncome?.total ??
      0
    ),
    Number(
      nwStatus?.totalEarnedFromCycles ??
      nwStatus?.totalQueueEarned ??
      userObj?.nodeWonderInfo?.totalEarnedFromCycles ??
      userObj?.nodeWonderInfo?.totalQueueEarned ??
      0
    )
  );
  const todayNodeWonderCycle = Number(
    stats?.todayNodeWonderIncome ??
    incomes?.nodeWonderIncome?.today ??
    0
  );
  const totalNodeWonderRef = Math.max(
    Number(
      stats?.totalNodeWonderReferral ??
      stats?.nodeWonderReferral?.total ??
      incomes?.nodeWonderReferral?.total ??
      0
    ),
    Number(
      nwStatus?.totalReferralIncome ??
      nwStatus?.totalReferralEarned ??
      userObj?.nodeWonderInfo?.totalReferralIncome ??
      userObj?.nodeWonderInfo?.totalReferralEarned ??
      0
    )
  );
  const todayNodeWonderRef = Number(
    stats?.todayNodeWonderReferral ??
    incomes?.nodeWonderReferral?.today ??
    0
  );
  const nwWithdrawableCycle = Number(
    stats?.totalNodeWonderWithdrawable ??
      nwStatus?.nwCycleWithdrawableTotal ??
      ((totalNodeWonderCycle * 50) / 150)
  );
  const nwReinvestedTotal = Number(
    nwStatus?.totalReinvestedAmount ??
      stats?.totalNodeWonderReinvested ??
      (totalNodeWonderCycle - nwWithdrawableCycle)
  );
  const nwWithdrawableAvailable = Number(
    nwStatus?.nwWithdrawableAvailable ??
      (nwWithdrawableCycle + totalNodeWonderRef)
  );
  const totalNodeWonder = Number((nwWithdrawableCycle + totalNodeWonderRef).toFixed(2));
  const userNwCyclesCompleted = Number(
    stats?.totalCyclesCompleted ??
    nwStatus?.totalCyclesCompleted ??
    userObj?.nodeWonderInfo?.totalCyclesCompleted ??
    Math.floor(totalNodeWonderCycle / 150)
  );

  // Aggregate Total Income (excludes $100 NW reinvestment share)
  const computedTotalIncome =
    totalDirectIncome + totalLevelIncome + totalBinaryIncome + totalClubIncome + totalCommunity + totalNodeWonder;
  const totalIncomeAmount = Number(
    summaryStats?.totalIncome ??
    Math.max(Number(stats?.totalIncome ?? 0), computedTotalIncome)
  );
  const todayNwCycleWithdrawable = Number(((todayNodeWonderCycle * 50) / 150).toFixed(2));
  const computedTodayIncome =
    todayDirectIncome + todayLevelIncome + todayBinaryIncome + todayNwCycleWithdrawable + todayNodeWonderRef;
  const todayIncomeAmount = Number(
    summaryStats?.todayIncome ??
    Math.max(Number(stats?.todayIncome ?? 0), computedTodayIncome)
  );

  // 10. TOTAL TEAM SIZE & BUSINESS
  const partnersCount = Number(
    stats?.partners ??
    userObj?.directs ??
    0
  );
  const partnerActive = Number(
    dashboardStats?.partnerActive ??
    stats?.partnerActive ??
    levelInfo?.qualifiedDirects ??
    partnersCount
  );
  const totalDownlineUsers = Number(
    stats?.totalDownlineUsers ??
    userObj?.totalTeam ??
    partnersCount ??
    0
  );

  const totalTeamTransaction = Number(
    stats?.totalTeamBusiness ??
    stats?.totalTeamTransaction ??
    userObj?.totalTeamBusiness ??
    (leftVolume + rightVolume) ??
    0
  );

  const totalWithdraw = Number(
    summaryStats?.totalWithdraw ??
    stats?.totalWithdraw ??
    dashboardStats?.withdrawals?.total ??
    0
  );
  const pendingWithdraw = Number(
    summaryStats?.pendingWithdraw ??
    stats?.pendingWithdraw ??
    dashboardStats?.withdrawals?.pending ??
    0
  );
  const completedWithdraw = Number(
    summaryStats?.completedWithdraw ??
    stats?.completedWithdraw ??
    dashboardStats?.withdrawals?.completed ??
    0
  );

  const isActiveId = Boolean(
    userObj?.active?.isActive ?? userObj?.isActive ?? activeInvestment >= 25
  );

  // All 10 levels unlocked unconditionally (Zero Conditions)
  const isAllLevelsUnlocked = true;
  const unlockedLevelsCount = 10;

  // Referral URL Setup (Two Links: Left Team & Right Team — shown to ALL users; works only after ID activation)
  const userOwnId = userObj?.id || userInfo?.id || userObj?.username || userInfo?.username || "NODEX000000";
  const referralCodeValue = userObj?.referralLink || userObj?.referralCode || userInfo?.referralLink || userOwnId;
  const sponsorCode = userObj?.sponsor?.id || userObj?.sponsor || userObj?.referralCode || userObj?.referral || null;
  const origin = window.location.origin;
  const leftReferralLink = referralCodeValue ? `${origin}/register?referral=${encodeURIComponent(referralCodeValue)}&position=LEFT` : "";
  const rightReferralLink = referralCodeValue ? `${origin}/register?referral=${encodeURIComponent(referralCodeValue)}&position=RIGHT` : "";
  const referralLink = leftReferralLink;

  const copyReferral = (side = "LEFT") => {
    const url = side === "RIGHT" ? rightReferralLink : leftReferralLink;
    if (!url) return;
    navigator.clipboard.writeText(url);
    setCopiedLink(side);
    if (!isActiveId) {
      toast.warning(`${side === "RIGHT" ? "Right" : "Left"} link copied, but ID is inactive! First activate ID ($25), then this link will work.`);
    } else {
      toast.success(`${side === "RIGHT" ? "Right" : "Left"} referral link copied to clipboard!`);
    }
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const copyUserId = () => {
    navigator.clipboard.writeText(userOwnId);
    setCopiedId(true);
    toast.success("User ID copied!");
    setTimeout(() => setCopiedId(false), 2000);
  };

  const copyReferralCode = () => {
    if (!referralCodeValue) return;
    navigator.clipboard.writeText(referralCodeValue);
    setCopiedId(true);
    if (!isActiveId) {
      toast.warning("Code copied! First activate your ID ($25), then your referral code will work.");
    } else {
      toast.success("Referral Code copied!");
    }
    setTimeout(() => setCopiedId(false), 2000);
  };

  // Official Notebook Cards strictly based on NODEXAI Official Plan:
  const notebookCards = [
    // 1. SUBSCRIPTION
    {
      title: "Lifetime Node Subscription",
      value: `$ ${activeInvestment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/exchange.png",
      path: AuthenticatedUserRouters.INVEST,
      theme: "cyan",
      badge: isActiveId ? "ACTIVE $25" : "INACTIVE",
      subText: isActiveId ? "Official $25 Lifetime Active" : "Activate $25 Subscription",
    },
    // 2. CURRENT BALANCE
    {
      title: "Current Balance",
      value: `$ ${withdrawalWallet.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/wallet.png",
      path: AuthenticatedUserRouters.WITHDRAW,
      theme: "blue",
      badge: "WITHDRAWABLE",
      subText: fundWallet > 0 ? `Fund Wallet: $ ${fundWallet.toFixed(2)}` : "Available for Payout",
    },
    // 3. LEVEL INCOME (30% = $7.50 Total across L1-L10)
    {
      title: "01. 10-Level Income",
      value: `$ ${totalLevelIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://cdn-icons-png.flaticon.com/512/10102/10102408.png",
      path: AuthenticatedUserRouters.LEVEL_INCOME_HISTORY,
      theme: "purple",
      badge: "ALL 10 UNLOCKED",
      subText: "30% Depth (L1 10% -> L10 1%)",
    },
    // 4. BINARY MATCHING (50% Matching • Low $0.12 – High $0.30 • 100 Days Payout at 11:58 PM)
    {
      title: "02. Binary Matching (50%)",
      value: `$ ${totalBinaryIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/candle-sticks.png",
      path: AuthenticatedUserRouters.MATCHING_INCOME_HISTORY,
      highlight: true,
      theme: "emerald",
      badge: "LOW $0.12 – HIGH $0.30",
      subText: `1:1 Match • Distributed at 11:58 PM`,
    },
    // 5. COMMUNITY & BONANZA (20%)
    {
      title: "03. Community & Bonanza",
      value: `$ ${totalCommunity.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/conference-call.png",
      path: AuthenticatedUserRouters.GLOBAL_ACHIEVERS,
      theme: "cyan",
      badge: "20% REWARD",
      subText: "Continuous Growth & Bonanza",
    },
    // 6. BINARY VOLUMES (STRONG / WEAK LEG)
    {
      title: "Binary Volumes (Strong / Weak)",
      value: `$${carryLeft} / $${carryRight}`,
      icon: "https://img.icons8.com/pulsar-gradient/48/refund-2.png",
      path: AuthenticatedUserRouters.MATRIX_TREE,
      theme: "purple",
      badge: "CARRY FORWARD",
      subText: `Total Vol: $${(leftVolume + rightVolume).toFixed(2)}`,
    },
    // 7. NODE WONDER LOOP INCOME ($150)
    {
      title: "04. Node Wonder Loop Income",
      value: `$ ${totalNodeWonderCycle.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/process.png",
      path: AuthenticatedUserRouters.NODE_WONDER_INCOME_HISTORY,
      theme: "purple",
      badge: userObj?.nodeWonderInfo?.hasActivePackage ? "IN LOOP" : "$150 / CYCLE",
      subText: `${userObj?.nodeWonderInfo?.totalCyclesCompleted || 0} Cycles Completed`,
    },
    // 8. NODE WONDER LOOP REFERRAL INCOME (5%)
    {
      title: "05. Node Wonder Loop Referral",
      value: `$ ${totalNodeWonderRef.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-plastilina/69/share--v1.png",
      path: AuthenticatedUserRouters.NODE_WONDER_REFERRAL_HISTORY,
      theme: "amber",
      badge: "5% UNCONDITIONAL",
      subText: "$5.00 per direct $100 package",
    },
    // 10. TOTAL INCOME
    {
      title: "Total Income",
      value: `$ ${totalIncomeAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/stack-of-coins.png",
      path: AuthenticatedUserRouters.INCOME_HISTORY,
      highlight: true,
      theme: "emerald",
      badge: "100% DISTRIBUTED",
      subText: `Today: +$ ${todayIncomeAmount.toFixed(2)}`,
    },
    // 11. DIRECT PARTNERS
    {
      title: "Direct Partners",
      value: `${partnersCount}`,
      icon: "https://img.icons8.com/3d-fluency/94/group--v2.png",
      path: AuthenticatedUserRouters.MY_REFERRALS,
      theme: "blue",
      badge: `${partnerActive} ACTIVE`,
      subText: "Direct Sponsored Partners",
    },
  ];

  // Admin Card Data (Complete Financial Breakdown)
  const adminLifetimeInv = Number(totalIncome?.totalLifetimeInvestment ?? 0);
  const adminNwInitialInv = Number(totalIncome?.totalNodeWonderInitialInvestment ?? 0);
  const adminNwReinvest = Number(totalIncome?.totalNodeWonderReinvestment ?? 0);
  const adminNwTotalInv = Number(
    totalIncome?.totalNodeWonderInvestment ?? (adminNwInitialInv + adminNwReinvest)
  );
  const adminOverallInv = Number(
    totalIncome?.totalOverallInvestment ??
      totalIncome?.totalInvestment ??
      totalIncome?.totalDeposit ??
      (adminLifetimeInv + adminNwTotalInv)
  );
  const adminNwCycleIncome = Number(totalIncome?.totalNodeWonderIncome ?? 0);
  const adminNwWithdrawable = Number(
    totalIncome?.totalNodeWonderWithdrawable ??
      Number(((adminNwCycleIncome * 50) / 150).toFixed(2))
  );
  const adminNwReinvestExcluded = Number(
    totalIncome?.nodeWonderReinvestedFromPayout ??
      Number((adminNwCycleIncome - adminNwWithdrawable).toFixed(2))
  );
  const adminNwRefIncome = Number(totalIncome?.totalNodeWonderReferral ?? 0);
  const adminNwNetTotal = Number((adminNwWithdrawable + adminNwRefIncome).toFixed(2));
  const adminTotalIncome = Number(
    totalIncome?.totalIncome ?? 0
  );
  const adminCoreIncome = Number(
    totalIncome?.totalCoreIncome ??
      Math.max(0, Number((adminTotalIncome - adminNwNetTotal).toFixed(2)))
  );
  const adminNetReserve = Number(
    totalIncome?.totalNetBalance ?? (adminOverallInv - adminTotalIncome)
  );
  const adminRealActiveUsers = Number(
    totalIncome?.realActiveUsers ??
      Math.max(0, Number(totalIncome?.userActive ?? 0) - Number(totalIncome?.adminLeaderActivatedCount ?? 0))
  );
  const adminBinaryEarned = Number(
    totalIncome?.totalMatching ?? totalIncome?.incomes?.matching?.total ?? 0
  );
  const adminBinaryRemaining = Number(totalIncome?.binaryRemainingWithdrawable ?? 0);
  const adminBinaryCompleted = Number(totalIncome?.binaryWithdrawnCompleted ?? 0);
  const adminBinaryPending = Number(totalIncome?.binaryPendingWithdrawal ?? 0);
  const adminBinaryPendingCount = Number(totalIncome?.binaryPendingCount ?? 0);
  const adminBinaryUtilized = Number(totalIncome?.binaryUtilizedTotal ?? 0);

  const adminNwCompleted = Number(totalIncome?.nwWithdrawnCompleted ?? 0);
  const adminNwCompletedCount = Number(totalIncome?.nwWithdrawnCompletedCount ?? 0);
  const adminNwPending = Number(totalIncome?.nwPendingWithdrawal ?? 0);
  const adminNwPendingCount = Number(totalIncome?.nwPendingWithdrawalCount ?? 0);
  const adminNwRemaining = Number(totalIncome?.nwRemainingWithdrawable ?? 0);
  const adminNwUtilized = Number(totalIncome?.nwUtilizedTotal ?? 0);

  const adminLtEarned = Number(totalIncome?.ltTotalEarned ?? adminCoreIncome ?? 0);
  const adminLtCompleted = Number(totalIncome?.ltWithdrawnCompleted ?? 0);
  const adminLtCompletedCount = Number(totalIncome?.ltWithdrawnCompletedCount ?? 0);
  const adminLtPending = Number(totalIncome?.ltPendingWithdrawal ?? 0);
  const adminLtPendingCount = Number(totalIncome?.ltPendingWithdrawalCount ?? 0);
  const adminLtRemaining = Number(totalIncome?.ltRemainingWithdrawable ?? 0);
  const adminLtUtilized = Number(totalIncome?.ltUtilizedTotal ?? 0);

  const adminGenCompleted = Number(totalIncome?.generalWithdrawnCompleted ?? 0);
  const adminGenPending = Number(totalIncome?.generalPendingWithdrawal ?? 0);
  const adminGenPendingCount = Number(totalIncome?.generalPendingCount ?? 0);

  const cardData = [
    {
      title: "Total Investment (Overall)",
      value: `$ ${adminOverallInv.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/money-bag.png",
      path: AuthenticatedAdminRouters.TOTAL_TRANSACTIONS,
      theme: "emerald",
      badge: "LIFETIME + NODE WONDER",
      subText: `Today: +$ ${Number(totalIncome?.todayOverallInvestment ?? totalIncome?.todayDeposit ?? 0).toFixed(2)}`,
    },
    {
      title: "Lifetime Package ($25) Inv.",
      value: `$ ${adminLifetimeInv.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/coins.png",
      path: AuthenticatedAdminRouters.ACTIVE_USERS,
      theme: "cyan",
      badge: `${Number(totalIncome?.lifetimePackageCount ?? 0)} PAID IDs`,
      subText: `Today: +$ ${Number(totalIncome?.todayLifetimeInvestment ?? 0).toFixed(2)} • Leaders: ${Number(totalIncome?.adminLeaderActivatedCount ?? 0)}`,
    },
    {
      title: "Node Wonder Initial Inv. ($100)",
      value: `$ ${adminNwInitialInv.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/process.png",
      path: AuthenticatedAdminRouters.ADMIN_NODE_WONDER_QUEUE,
      theme: "purple",
      badge: `${Number(totalIncome?.nodeWonderInitialCount ?? 0)} INITIAL SLOTS`,
      subText: `Today Initial: +$ ${Number(totalIncome?.todayNodeWonderInitialInvestment ?? 0).toFixed(2)}`,
    },
    {
      title: "Node Wonder Reinvestment ($100)",
      value: `$ ${adminNwReinvest.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/synchronize.png",
      path: AuthenticatedAdminRouters.ADMIN_ADD_NODE_WONDER,
      theme: "amber",
      badge: `${Number(totalIncome?.nodeWonderReinvestCount ?? 0)} REINVESTS`,
      subText: `Today Reinvest: +$ ${Number(totalIncome?.todayNodeWonderReinvestment ?? 0).toFixed(2)}`,
    },
    {
      title: "All Users",
      value: `${Number(totalIncome?.users ?? 0)}`,
      icon: "https://img.icons8.com/3d-fluency/94/group--v2.png",
      path: AuthenticatedAdminRouters.ALL_USERS,
      theme: "blue",
      badge: `${Number(totalIncome?.userActive ?? 0)} ACTIVE`,
      subText: `Inactive Users: ${Number(totalIncome?.userInactive ?? 0)}`,
    },
    {
      title: "Active Users ($25)",
      value: `${Number(totalIncome?.userActive ?? 0)}`,
      icon: "https://img.icons8.com/3d-fluency/94/group.png",
      path: AuthenticatedAdminRouters.ACTIVE_USERS,
      theme: "emerald",
      badge: `${adminRealActiveUsers} PAID • ${Number(totalIncome?.adminLeaderActivatedCount ?? 0)} LEADERS`,
      subText: `${Number(totalIncome?.lifetimePackageCount ?? 0)} Paid $25 Packages ($${adminLifetimeInv.toFixed(0)})`,
    },
    {
      title: "Inactive Users",
      value: `${Number(totalIncome?.userInactive ?? 0)}`,
      icon: "https://img.icons8.com/3d-fluency/94/group--v4.png",
      path: AuthenticatedAdminRouters.INACTIVE_USERS,
      theme: "rose",
      badge: "PENDING ACTIVATION",
      subText: "Awaiting $25 Activation",
    },
    {
      title: "Total Income",
      value: `$ ${adminTotalIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/stack-of-coins.png",
      path: AuthenticatedAdminRouters.INCOME_HISTORY,
      theme: "emerald",
      badge: "EXCL. $100 NW REINVEST",
      subText: `Core: $${adminCoreIncome.toFixed(2)} + NW Net: $${adminNwNetTotal.toFixed(2)} • Today: +$${Number(totalIncome?.todayIncome ?? 0).toFixed(2)}`,
    },
    {
      title: "01. Level Income (30%)",
      value: `$ ${Number(totalIncome?.totalLevel ?? totalIncome?.totalLevelRoi ?? totalIncome?.incomes?.levelRoi?.total ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://cdn-icons-png.flaticon.com/512/10102/10102408.png",
      path: AuthenticatedAdminRouters.LEVEL_INCOME_HISTORY,
      theme: "cyan",
      badge: "10 LEVELS",
      subText: `Today: +$ ${Number(totalIncome?.todayLevel ?? totalIncome?.todayLevelRoi ?? 0).toFixed(2)}`,
    },
    {
      title: "02. Binary Matching (50%)",
      value: `$ ${Number(totalIncome?.totalMatching ?? totalIncome?.incomes?.matching?.total ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/candle-sticks.png",
      path: AuthenticatedAdminRouters.MATCHING_INCOME_HISTORY,
      theme: "emerald",
      badge: "1:1 MATCHING",
      subText: `Today: +$ ${Number(totalIncome?.todayMatching ?? 0).toFixed(2)}`,
    },
    {
      title: "03. Node Wonder Withdrawable ($50)",
      value: `$ ${adminNwWithdrawable.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/lightning-bolt.png",
      path: AuthenticatedAdminRouters.ADMIN_NODE_WONDER_INCOME,
      theme: "purple",
      badge: "$50 WITHDRAWABLE / CYCLE",
      subText: `Gross $150: $${adminNwCycleIncome.toFixed(0)} • Reinvest ($100): $${adminNwReinvestExcluded.toFixed(0)} Excl.`,
    },
    {
      title: "04. Node Wonder Referral (5%)",
      value: `$ ${adminNwRefIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-plastilina/69/share--v1.png",
      path: AuthenticatedAdminRouters.ADMIN_NODE_WONDER_REFERRAL,
      theme: "amber",
      badge: "$5.00 DIRECT BONUS",
      subText: `Today: +$ ${Number(totalIncome?.todayNodeWonderReferral ?? 0).toFixed(2)}`,
    },
    {
      title: "Total Withdrawals",
      value: `$ ${Number(totalIncome?.totalWithdraw ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/banknotes.png",
      path: AuthenticatedAdminRouters.APPROVED_WITHDRAWAL_REQUEST,
      theme: "rose",
      badge: "COMPLETED PAYOUTS",
      subText: `Today: $ ${Number(totalIncome?.todayWithdraw ?? 0).toFixed(2)}`,
    },
    {
      title: "Net System Reserve",
      value: `$ ${adminNetReserve.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/safe.png",
      path: AuthenticatedAdminRouters.INCOME_HISTORY,
      theme: "cyan",
      badge: "INVESTED - INCOME",
      subText: `Overall Inv $${adminOverallInv.toFixed(0)} - Total Income $${adminTotalIncome.toFixed(0)}`,
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5 min-h-screen w-full overflow-x-hidden p-1.5 sm:p-4 md:p-5 bg-[#0b0e14] max-w-[1360px] mx-auto text-slate-100">
      {/* ── USER PANEL CLEAN & MINIMAL DASHBOARD ── */}
      {role === "USER" && (
        <div className="space-y-4 sm:space-y-5 min-w-0">
          {/* 1. Minimal Header & Account / Referral Summary */}
          <div className="rounded-2xl bg-[#111622] border border-slate-800/90 p-3.5 sm:p-6 overflow-hidden">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5 min-w-0">
              <div className="space-y-2 min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${
                      isActiveId
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                        : "bg-amber-500/10 text-amber-300 border-amber-500/30"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isActiveId ? "bg-emerald-400" : "bg-amber-400"
                      }`}
                    />
                    {isActiveId ? "Active ID ($25)" : "Inactive ID"}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    ID: <strong className="text-slate-200">{userOwnId}</strong>
                  </span>
                </div>

                <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  Welcome back, {userObj?.username || userOwnId}
                </h1>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
                  {sponsorCode && (
                    <span>
                      Sponsor: <strong className="text-slate-200 font-mono">{sponsorCode}</strong>
                    </span>
                  )}
                  {userObj?.account && (
                    <span>
                      Wallet: <strong className="text-slate-200 font-mono">{maskWalletAddress(userObj.account)}</strong>
                    </span>
                  )}
                  <button
                    onClick={copyUserId}
                    className="inline-flex items-center gap-1 text-cyan-400 hover:text-cyan-300 transition cursor-pointer"
                  >
                    {copiedId ? <Check size={12} /> : <Copy size={12} />}
                    <span>{copiedId ? "ID Copied" : "Copy ID"}</span>
                  </button>
                </div>
              </div>

              {/* Two Referral Links Box (Left & Right — Shown to ALL users; inactive links show error until $25 ID active) */}
              {leftReferralLink && (
                <div className={`w-full min-w-0 lg:w-[440px] rounded-xl bg-[#0b0e14] border p-3 sm:p-3.5 space-y-2.5 overflow-hidden ${isActiveId ? "border-slate-800" : "border-amber-500/40"}`}>
                  {!isActiveId && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300">
                      <span className="flex items-center gap-1.5 font-semibold min-w-0">
                        <Lock size={12} className="shrink-0" />
                        <span className="break-words">ID Inactive — First activate ID ($25), then link works.</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(AuthenticatedUserRouters.INVEST)}
                        className="px-2 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[10px] shrink-0 cursor-pointer self-start sm:self-auto"
                      >
                        Activate $25
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400 min-w-0 truncate">
                      Referral Code: <strong className="font-mono text-amber-300">{referralCodeValue}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={copyReferralCode}
                      className="text-amber-300 hover:text-amber-200 font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {copiedId ? <Check size={12} /> : <Copy size={12} />}
                      <span>Copy Code</span>
                    </button>
                  </div>

                  {/* Left Link */}
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 w-full">
                    <span className="text-[9px] sm:text-[10px] font-bold uppercase px-1.5 sm:px-2 py-1 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 w-11 sm:w-14 text-center shrink-0">
                      LEFT
                    </span>
                    <input
                      type="text"
                      readOnly
                      value={leftReferralLink}
                      className="min-w-0 w-full flex-1 bg-[#111622] border border-slate-800 rounded-lg px-2 py-1.5 text-[11px] text-slate-300 font-mono outline-none truncate"
                    />
                    <button
                      type="button"
                      onClick={() => copyReferral("LEFT")}
                      className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[10px] sm:text-[11px] font-bold transition flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      {copiedLink === "LEFT" ? <Check size={12} /> : <Copy size={12} />}
                      <span className="hidden xs:inline sm:inline">{copiedLink === "LEFT" ? "Copied" : "Copy Left"}</span>
                      <span className="xs:hidden sm:hidden">{copiedLink === "LEFT" ? "OK" : "Copy"}</span>
                    </button>
                  </div>

                  {/* Right Link */}
                  <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 w-full">
                    <span className="text-[9px] sm:text-[10px] font-bold uppercase px-1.5 sm:px-2 py-1 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 w-11 sm:w-14 text-center shrink-0">
                      RIGHT
                    </span>
                    <input
                      type="text"
                      readOnly
                      value={rightReferralLink}
                      className="min-w-0 w-full flex-1 bg-[#111622] border border-slate-800 rounded-lg px-2 py-1.5 text-[11px] text-slate-300 font-mono outline-none truncate"
                    />
                    <button
                      type="button"
                      onClick={() => copyReferral("RIGHT")}
                      className="px-2 sm:px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] sm:text-[11px] font-bold transition flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      {copiedLink === "RIGHT" ? <Check size={12} /> : <Copy size={12} />}
                      <span className="hidden xs:inline sm:inline">{copiedLink === "RIGHT" ? "Copied" : "Copy Right"}</span>
                      <span className="xs:hidden sm:hidden">{copiedLink === "RIGHT" ? "OK" : "Copy"}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 2. Node Wonder Loop — Highlighted 72-Hour Mandatory Entry Deadline */}
          {nwStatus && nwStatus.hasNeverJoined && !nwStatus.isPermanentlyDisqualified && (
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-950/75 via-purple-950/70 to-amber-950/75 border-2 border-amber-400/90 shadow-[0_0_28px_rgba(245,158,11,0.28)]">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/50 flex items-center justify-center text-amber-300 shrink-0 mt-0.5">
                    <Clock size={20} className="animate-pulse" />
                  </div>
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-950 animate-ping" />
                      72h Entry Deadline • Highlighted
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-amber-200 leading-snug">
                      72 Hours Under Node Wonder Loop Program Entry is Mandatory
                    </h3>
                    <p className="text-xs text-slate-200/90 leading-relaxed">
                      Join within 72 hours of Lifetime Node Subscription activation, otherwise you will not be eligible.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                  <div className="px-4 py-2.5 rounded-xl bg-[#070a12]/90 border border-amber-400/60 text-center font-mono shadow-inner">
                    <span className="text-[10px] text-amber-300/90 uppercase tracking-wider font-bold block">
                      72h Entry Deadline
                    </span>
                    <span className="text-base sm:text-lg font-black text-amber-300 tracking-wide">
                      {!nwStatus.isIdActive ? (
                        "72h : 00m : 00s"
                      ) : entryCountdown.isExpired ? (
                        <span className="text-red-400">EXPIRED</span>
                      ) : (
                        `${entryCountdown.days > 0 ? `${entryCountdown.days}d : ` : ""}${String(
                          entryCountdown.hours
                        ).padStart(2, "0")}h : ${String(entryCountdown.minutes).padStart(2, "0")}m : ${String(
                          entryCountdown.seconds
                        ).padStart(2, "0")}s`
                      )}
                    </span>
                    {!nwStatus.isIdActive && (
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        Starts on $25 Activation
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      navigate(
                        nwStatus.isIdActive
                          ? AuthenticatedUserRouters.NODE_WONDER
                          : AuthenticatedUserRouters.INVEST
                      )
                    }
                    className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-lg"
                  >
                    <span>
                      {nwStatus.isIdActive ? "Join Node Wonder Loop ($100)" : "Activate $25 ID First"}
                    </span>
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 2B. Node Wonder 24h Mandatory Reinvest Alert (Shown only when due) */}
          {userObj?.nodeWonderInfo?.status === "AWAITING_REINVEST" && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-amber-300">
                    24-Hour Reinvest Window Active — You received $150 Income
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Reinvest $100 within 24 hours to stay eligible for future Node Wonder Loop payouts.
                  </div>
                </div>
              </div>
              <button
                onClick={() => navigate(AuthenticatedUserRouters.NODE_WONDER)}
                className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition cursor-pointer shrink-0"
              >
                Reinvest $100 Now
              </button>
            </div>
          )}

          {/* 3. Primary KPI Row (Total Income + Withdrawal Overview) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => navigate(AuthenticatedUserRouters.INCOME_HISTORY)}
              className="text-left rounded-2xl bg-[#111622] border border-cyan-500/25 hover:border-cyan-400/60 p-3 sm:p-4 transition cursor-pointer group min-w-0"
            >
              <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-400 gap-1">
                <span className="truncate">Total Income</span>
                <TrendingUp size={14} className="text-cyan-400 shrink-0" />
              </div>
              <div className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-bold text-white font-mono truncate">
                ${totalIncomeAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="mt-1 text-[10px] sm:text-[11px] text-cyan-300/90 truncate">
                Today: +${todayIncomeAmount.toFixed(2)}
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate(AuthenticatedUserRouters.WITHDRAWAL_HISTORY)}
              className="text-left rounded-2xl bg-[#111622] border border-slate-800/90 hover:border-indigo-400/50 p-3 sm:p-4 transition cursor-pointer group min-w-0"
            >
              <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-400 gap-1">
                <span className="truncate">Total Withdrawal</span>
                <ArrowDownLeft size={14} className="text-indigo-400 shrink-0" />
              </div>
              <div className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-bold text-white font-mono truncate">
                ${totalWithdraw.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="mt-1 text-[10px] sm:text-[11px] text-slate-400 group-hover:text-indigo-300 transition truncate">
                Pending + Completed
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate(AuthenticatedUserRouters.WITHDRAWAL_HISTORY)}
              className="text-left rounded-2xl bg-[#111622] border border-amber-500/25 hover:border-amber-400/60 p-3 sm:p-4 transition cursor-pointer group min-w-0"
            >
              <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-400 gap-1">
                <span className="truncate">Pending Withdrawal</span>
                <Clock size={14} className="text-amber-400 shrink-0" />
              </div>
              <div className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-bold text-amber-300 font-mono truncate">
                ${pendingWithdraw.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="mt-1 text-[10px] sm:text-[11px] text-slate-400 group-hover:text-amber-300 transition truncate">
                Awaiting Approval
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate(AuthenticatedUserRouters.WITHDRAWAL_HISTORY)}
              className="text-left rounded-2xl bg-[#111622] border border-emerald-500/25 hover:border-emerald-400/60 p-3 sm:p-4 transition cursor-pointer group min-w-0"
            >
              <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-400 gap-1">
                <span className="truncate">Completed Withdrawal</span>
                <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
              </div>
              <div className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-bold text-emerald-400 font-mono truncate">
                ${completedWithdraw.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="mt-1 text-[10px] sm:text-[11px] text-slate-400 group-hover:text-emerald-300 transition truncate">
                Paid Successfully
              </div>
            </button>
          </div>

          {/* 3B. Subscription, Node Wonder & Network Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => navigate(AuthenticatedUserRouters.INVEST)}
              className="text-left rounded-2xl bg-[#111622] border border-amber-500/25 hover:border-amber-400/60 p-3 sm:p-4 transition cursor-pointer group min-w-0"
            >
              <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-400 gap-1">
                <span className="truncate">Lifetime Node Subscription</span>
                <ShieldCheck size={14} className="text-amber-400 shrink-0" />
              </div>
              <div className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-bold text-white font-mono truncate">
                {isActiveId ? "$25.00" : "$0.00"}
              </div>
              <div className="mt-1 text-[10px] sm:text-[11px] text-slate-400 group-hover:text-amber-300 transition truncate">
                {isActiveId
                  ? `Active $25 Plan • Total Inv: $${Number(stats?.totalInvestment ?? activeInvestment ?? 25).toFixed(0)}`
                  : "Inactive • Activate $25 Lifetime Plan"}
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate(AuthenticatedUserRouters.NODE_WONDER)}
              className="text-left rounded-2xl bg-[#111622] border border-purple-500/30 hover:border-purple-400/60 p-3 sm:p-4 transition cursor-pointer group min-w-0"
            >
              <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-400 gap-1">
                <span className="truncate">NW Withdrawable Profit</span>
                <Zap size={14} className="text-purple-400 shrink-0" />
              </div>
              <div className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-bold text-purple-300 font-mono truncate">
                ${nwWithdrawableAvailable.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="mt-1 text-[10px] sm:text-[11px] text-slate-400 group-hover:text-purple-300 transition truncate">
                Net $50: ${nwWithdrawableCycle.toFixed(0)} + Ref: ${totalNodeWonderRef.toFixed(0)} • Reinvest: ${nwReinvestedTotal.toFixed(0)}
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate(AuthenticatedUserRouters.MY_REFERRALS)}
              className="col-span-2 lg:col-span-1 text-left rounded-2xl bg-[#111622] border border-slate-800/90 hover:border-slate-700 p-3 sm:p-4 transition cursor-pointer group min-w-0"
            >
              <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-400 gap-1">
                <span className="truncate">Direct Partners</span>
                <Users size={14} className="text-indigo-400 shrink-0" />
              </div>
              <div className="mt-1.5 sm:mt-2 text-lg sm:text-2xl font-bold text-white font-mono truncate">
                {partnersCount}
              </div>
              <div className="mt-1 text-[10px] sm:text-[11px] text-slate-400 group-hover:text-indigo-300 transition truncate">
                {partnerActive} Active • {totalDownlineUsers} Team
              </div>
            </button>
          </div>

          {/* 4. Income Streams & Ledger (Minimal 6-Card Grid) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-0.5">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Income Streams & Ledger
              </h2>
              <button
                type="button"
                onClick={() => navigate(AuthenticatedUserRouters.INCOME_HISTORY)}
                className="text-xs text-cyan-400 hover:text-cyan-300 transition cursor-pointer"
              >
                Full Report →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                {
                  title: "10-Level Income",
                  sub: `30% Depth (L1–L10) • Today: +$${todayLevelIncome.toFixed(2)}`,
                  val: `$${totalLevelIncome.toFixed(2)}`,
                  path: AuthenticatedUserRouters.LEVEL_INCOME_HISTORY,
                  icon: <Layers size={15} className="text-cyan-400" />,
                },
                {
                  title: "Binary Matching (50%)",
                  sub: `S/W: $${carryLeft}/$${carryRight} • Today: +$${todayBinaryIncome.toFixed(2)}`,
                  val: `$${totalBinaryIncome.toFixed(2)}`,
                  path: AuthenticatedUserRouters.MATCHING_INCOME_HISTORY,
                  icon: <BarChart3 size={15} className="text-emerald-400" />,
                },
                {
                  title: "Community & Bonanza",
                  sub: "20% Community & Bonanza Reward",
                  val: `$${totalCommunity.toFixed(2)}`,
                  path: AuthenticatedUserRouters.GLOBAL_ACHIEVERS,
                  icon: <Award size={15} className="text-sky-400" />,
                },
                {
                  title: "Node Wonder Withdrawable ($50)",
                  sub: `${userNwCyclesCompleted} Cycles • Reinvest ($100): $${nwReinvestedTotal.toFixed(0)} (Sep.)`,
                  val: `$${nwWithdrawableCycle.toFixed(2)}`,
                  path: AuthenticatedUserRouters.NODE_WONDER_INCOME_HISTORY,
                  icon: <Zap size={15} className="text-purple-400" />,
                },
                {
                  title: "Node Wonder Loop Referral",
                  sub: `5% ($5.00) Direct • Today: +$${todayNodeWonderRef.toFixed(2)}`,
                  val: `$${totalNodeWonderRef.toFixed(2)}`,
                  path: AuthenticatedUserRouters.NODE_WONDER_REFERRAL_HISTORY,
                  icon: <UserCheck size={15} className="text-amber-400" />,
                },
                {
                  title: "Total Withdrawal",
                  sub: `Pending: $${pendingWithdraw.toFixed(2)} • Completed: $${completedWithdraw.toFixed(2)}`,
                  val: `$${totalWithdraw.toFixed(2)}`,
                  path: AuthenticatedUserRouters.WITHDRAWAL_HISTORY,
                  icon: <ArrowDownLeft size={15} className="text-rose-400" />,
                },
              ].map((stream) => (
                <button
                  key={stream.title}
                  type="button"
                  onClick={() => navigate(stream.path)}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[#111622] border border-slate-800/90 hover:border-slate-700 p-4 text-left transition cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#0b0e14] border border-slate-800 flex items-center justify-center shrink-0">
                      {stream.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate group-hover:text-cyan-300 transition">
                        {stream.title}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">{stream.sub}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold font-mono text-white">{stream.val}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 5. Quick Actions Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => navigate(AuthenticatedUserRouters.INVEST)}
              className="py-2.5 px-3.5 rounded-xl bg-[#111622] border border-slate-800 hover:border-amber-500/40 text-xs font-semibold text-slate-200 hover:text-amber-300 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Zap size={14} className="text-amber-400" />
              <span>Activate ID ($25)</span>
            </button>
            <button
              type="button"
              onClick={() => navigate(AuthenticatedUserRouters.NODE_WONDER)}
              className="py-2.5 px-3.5 rounded-xl bg-[#111622] border border-slate-800 hover:border-purple-500/40 text-xs font-semibold text-slate-200 hover:text-purple-300 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles size={14} className="text-purple-400" />
              <span>Node Wonder Loop ($100)</span>
            </button>
            <button
              type="button"
              onClick={() => navigate(AuthenticatedUserRouters.WITHDRAW)}
              className="py-2.5 px-3.5 rounded-xl bg-[#111622] border border-slate-800 hover:border-emerald-500/40 text-xs font-semibold text-slate-200 hover:text-emerald-300 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <ArrowDownLeft size={14} className="text-emerald-400" />
              <span>Request Withdrawal</span>
            </button>
            <button
              type="button"
              onClick={() => navigate(AuthenticatedUserRouters.WITHDRAWAL_HISTORY)}
              className="py-2.5 px-3.5 rounded-xl bg-[#111622] border border-slate-800 hover:border-cyan-500/40 text-xs font-semibold text-slate-200 hover:text-cyan-300 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Clock size={14} className="text-cyan-400" />
              <span>Withdrawal History</span>
            </button>
          </div>

          {/* 6. Node Wonder Loop — Completed & Waiting Users Lists (Top 10 Each) */}
          <div className="space-y-4 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-100 uppercase tracking-wider">
                  Node Wonder Loop — Completed & Waiting Users
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Top 10 users who completed $150 Node Wonder Loop income and Top 10 users currently waiting in queue.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold">
                  Completed: {nwTotalCompletedCount}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[11px] font-bold">
                  Waiting: {nwTotalWaitingCount}
                </span>
                <button
                  type="button"
                  onClick={() => navigate(AuthenticatedUserRouters.NODE_WONDER)}
                  className="px-3 py-1 rounded-full bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-200 text-[11px] font-semibold transition flex items-center gap-1 cursor-pointer"
                >
                  <span>Full Loop Details</span>
                  <ArrowUpRight size={12} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Top 10 Completed ($150) Users — Green Button */}
              <div className="rounded-2xl bg-[#111622] border border-emerald-500/30 overflow-hidden">
                <div className="px-4 py-3 border-b border-emerald-500/20 bg-emerald-500/5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                      Top 10 Completed ($150)
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-300/90">
                    Total Completed: {nwTotalCompletedCount}
                  </span>
                </div>

                <div className="p-3 space-y-2 max-h-[380px] overflow-y-auto">
                  {nwTopCompleted.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      No completed Node Wonder Loop payouts yet.
                    </div>
                  ) : (
                    nwTopCompleted.map((item, idx) => {
                      const compUsername = item.username || item.user?.username || "User";
                      const compUserId =
                        item.memberId || item.user?.id || item.userUniqueId || item.id || "—";
                      const compCycles =
                        item.cyclesCompleted || item.completedCyclesCount || item.cycleNumber || 1;
                      return (
                        <div
                          key={item.userId || item._id || idx}
                          className="p-2.5 rounded-xl bg-[#0b0e14] border border-slate-800/90 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-7 h-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-[11px] font-bold text-emerald-300 shrink-0">
                              #{item.rank || idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate">
                                {compUsername}{" "}
                                <span className="text-[11px] font-mono text-emerald-300">
                                  ({compUserId})
                                </span>
                              </p>
                              <p className="text-[11px] text-slate-400 font-mono truncate">
                                ID: {compUserId} • Cycles: {compCycles}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => navigate(AuthenticatedUserRouters.NODE_WONDER)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer transition"
                          >
                            <CheckCircle2 size={12} />
                            <span>${Number(item.totalEarned ?? item.payoutAmount ?? 150).toFixed(0)} Completed</span>
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Top 10 Waiting Users — Yellow Button */}
              <div className="rounded-2xl bg-[#111622] border border-amber-400/30 overflow-hidden">
                <div className="px-4 py-3 border-b border-amber-400/20 bg-amber-400/5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock size={16} className="text-amber-300 shrink-0" />
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      Top 10 Waiting Users
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-amber-300/90">
                    Total Waiting: {nwTotalWaitingCount}
                  </span>
                </div>

                <div className="p-3 space-y-2 max-h-[380px] overflow-y-auto">
                  {nwWaitingUsers.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                      No users currently waiting in the Node Wonder Loop queue.
                    </div>
                  ) : (
                    nwWaitingUsers.map((item, idx) => {
                      const waitUsername = item.user?.username || item.username || "User";
                      const waitUserId =
                        item.user?.id || item.memberId || item.userUniqueId || "—";
                      const waitQueuePos = item.waitingPosition || idx + 1;
                      const waitProgress = `${item.subsequentIdsCount ?? 0}/${item.requiredSubsequentIds ?? 2}`;
                      return (
                        <div
                          key={item._id || waitQueuePos || idx}
                          className="p-2.5 rounded-xl bg-[#0b0e14] border border-slate-800/90 flex items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="w-7 h-7 rounded-lg bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-[11px] font-bold text-amber-300 shrink-0">
                              #{waitQueuePos}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate">
                                {waitUsername}{" "}
                                <span className="text-[11px] font-mono text-amber-300">
                                  ({waitUserId})
                                </span>
                              </p>
                              <p className="text-[11px] text-slate-400 font-mono truncate">
                                ID: {waitUserId} • Progress: {waitProgress}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => navigate(AuthenticatedUserRouters.NODE_WONDER)}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer transition"
                          >
                            <Clock size={12} />
                            <span>Waiting</span>
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── ADMIN PANEL STATS ── */}
      {role === "ADMIN" && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#111622] border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-white uppercase tracking-wider">
                Admin Financial &amp; Investment Summary
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Lifetime ($25) + Node Wonder Loop Initial ($100) + Node Wonder Reinvestment ($100) + Income &amp; Withdrawals
              </p>
            </div>
            <div className="flex flex-wrap gap-2 text-xs font-mono">
              <span className="px-3 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-cyan-300 font-bold">
                Lifetime: ${adminLifetimeInv.toFixed(2)}
              </span>
              <span className="px-3 py-1 rounded-lg bg-purple-500/15 border border-purple-500/35 text-purple-300 font-bold">
                NW Net ($50 + 5% Ref): ${adminNwNetTotal.toFixed(2)} (Excl. $100 Reinv: ${adminNwReinvestExcluded.toFixed(2)})
              </span>
              <span className="px-3 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-bold">
                Total Income: ${adminTotalIncome.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {cardData.map((item) => (
              <StatCard
                key={item.title}
                title={item.title}
                value={item.value}
                iconImage={item.icon}
                change={item.change}
                changeType={item.changeType}
                path={item.path}
                data={item.data}
                theme={item.theme}
                badge={item.badge}
                subText={item.subText}
              />
            ))}
          </div>

          {/* Separate Dedicated Binary Matching Pool Panel */}
          <div className="rounded-2xl bg-[#111622] border border-cyan-500/30 p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-cyan-300 uppercase tracking-wider">
                  Binary Matching Pool (50%) — Separate Record &amp; Withdrawals
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Earned Binary Matching balance remaining in user wallets vs withdrawn &amp; pending requests.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate(AuthenticatedAdminRouters.MATCHING_INCOME_HISTORY)}
                className="self-start sm:self-auto px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-300 text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
              >
                <span>Open Full Binary Record</span>
                <ArrowUpRight size={13} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl bg-[#0b0e14] border border-slate-800 p-3.5">
                <div className="text-[11px] text-slate-400 uppercase font-semibold">Binary Total Earned</div>
                <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
                  ${adminBinaryEarned.toFixed(2)}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Today: +${Number(totalIncome?.todayMatching ?? 0).toFixed(2)}
                </div>
              </div>

              <div className="rounded-xl bg-[#0b0e14] border border-cyan-500/30 p-3.5">
                <div className="text-[11px] text-cyan-300 uppercase font-semibold">Remaining Withdrawable (Users)</div>
                <div className="text-xl font-bold font-mono text-white mt-1">
                  ${adminBinaryRemaining.toFixed(2)}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Available in user wallets to withdraw
                </div>
              </div>

              <div className="rounded-xl bg-[#0b0e14] border border-purple-500/30 p-3.5">
                <div className="text-[11px] text-purple-300 uppercase font-semibold">Binary Withdrawn / Utilized</div>
                <div className="text-xl font-bold font-mono text-purple-300 mt-1">
                  ${adminBinaryCompleted.toFixed(2)}{" "}
                  <span className="text-xs font-normal text-slate-400">
                    (Utilized: ${adminBinaryUtilized.toFixed(2)})
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Direct Binary Completed Payouts
                </div>
              </div>

              <div className="rounded-xl bg-[#0b0e14] border border-amber-500/30 p-3.5">
                <div className="text-[11px] text-amber-300 uppercase font-semibold">Binary Pending Withdrawals</div>
                <div className="text-xl font-bold font-mono text-amber-300 mt-1">
                  ${adminBinaryPending.toFixed(2)}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {adminBinaryPendingCount} Pending Requests
                </div>
              </div>
            </div>
          </div>

          {/* Separate Dedicated Node Wonder Loop Panel */}
          <div className="rounded-2xl bg-[#111622] border border-purple-500/30 p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-purple-300 uppercase tracking-wider">
                  Node Wonder Loop ($100) — Separate Investment, Income &amp; Withdrawals
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Separate tracking for Initial ($4,000) vs Reinvestment ($1,400), Withdrawable Income, Completed &amp; Pending Withdrawals.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => navigate(AuthenticatedAdminRouters.ADMIN_NODE_WONDER_WITHDRAWAL)}
                  className="px-3 py-1.5 rounded-lg bg-purple-500/15 hover:bg-purple-500/25 border border-purple-500/40 text-purple-200 text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
                >
                  <span>NW Withdrawals</span>
                  <ArrowUpRight size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(AuthenticatedAdminRouters.ADMIN_NODE_WONDER_QUEUE)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
                >
                  <span>Loop Queue</span>
                  <ArrowUpRight size={13} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl bg-[#0b0e14] border border-slate-800 p-3.5">
                <div className="text-[11px] text-purple-300 uppercase font-semibold">Initial + Reinvestment</div>
                <div className="text-xl font-bold font-mono text-white mt-1">
                  ${adminNwTotalInv.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Initial: <span className="text-cyan-300 font-semibold">${adminNwInitialInv.toFixed(0)}</span> ({Number(totalIncome?.nodeWonderInitialCount ?? 0)}) • Reinv:{" "}
                  <span className="text-amber-300 font-semibold">${adminNwReinvest.toFixed(0)}</span> ({Number(totalIncome?.nodeWonderReinvestCount ?? 0)})
                </div>
              </div>

              <div className="rounded-xl bg-[#0b0e14] border border-emerald-500/30 p-3.5">
                <div className="text-[11px] text-emerald-300 uppercase font-semibold">Withdrawable Earned</div>
                <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
                  ${adminNwNetTotal.toFixed(2)}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  $50 Share: ${adminNwWithdrawable.toFixed(0)} + 5% Ref: ${adminNwRefIncome.toFixed(0)} ($100 Reinv Excl: ${adminNwReinvestExcluded.toFixed(0)})
                </div>
              </div>

              <div className="rounded-xl bg-[#0b0e14] border border-cyan-500/30 p-3.5">
                <div className="text-[11px] text-cyan-300 uppercase font-semibold">NW Completed Withdrawn</div>
                <div className="text-xl font-bold font-mono text-white mt-1">
                  ${adminNwCompleted.toFixed(2)}{" "}
                  <span className="text-xs font-normal text-slate-400">({adminNwCompletedCount})</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Wallet Utilized: ${adminNwUtilized.toFixed(2)} • Remaining Left: ${adminNwRemaining.toFixed(2)}
                </div>
              </div>

              <div className="rounded-xl bg-[#0b0e14] border border-amber-500/30 p-3.5">
                <div className="text-[11px] text-amber-300 uppercase font-semibold">NW Pending Withdrawal</div>
                <div className="text-xl font-bold font-mono text-amber-300 mt-1">
                  ${adminNwPending.toFixed(2)}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {adminNwPendingCount} Pending Approval • Remaining: ${adminNwRemaining.toFixed(2)}
                </div>
              </div>
            </div>
          </div>

          {/* Package-Wise Withdrawals & Remaining Balance ($25 Lifetime vs $150 Node Wonder) */}
          <div className="rounded-2xl bg-[#111622] border border-emerald-500/30 p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-emerald-300 uppercase tracking-wider">
                  Package-Wise Withdrawals &amp; Remaining Balance ($25 Package vs $150 Node Wonder)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Clear side-by-side audit of Completed Withdrawn, Pending Withdrawals, and Remaining Balance across both packages.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => navigate(AuthenticatedAdminRouters.WITHDRAWAL_REQUEST)}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
                >
                  <span>Pending ({Number(totalIncome?.totalPendingWithdrawalCount ?? 0)})</span>
                  <ArrowUpRight size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(AuthenticatedAdminRouters.APPROVED_WITHDRAWAL_REQUEST)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1 cursor-pointer transition"
                >
                  <span>Completed (${Number(totalIncome?.totalWithdraw ?? 0).toFixed(2)})</span>
                  <ArrowUpRight size={13} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Package 1: $25 Lifetime Node Package */}
              <div className="rounded-xl bg-[#0b0e14] border border-cyan-500/30 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                      01. $25 Lifetime Node Package
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Invested: ${adminLifetimeInv.toFixed(2)} ({Number(totalIncome?.lifetimePackageCount ?? 0)} Paid IDs) • Level + Binary + Direct
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-[10px] font-mono text-cyan-300 font-bold">
                    Earned: ${adminLtEarned.toFixed(2)}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-lg bg-[#111622] border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Completed</div>
                    <div className="text-sm font-bold font-mono text-emerald-400 mt-0.5">
                      ${adminLtCompleted.toFixed(2)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Utilized: ${adminLtUtilized.toFixed(2)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#111622] border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Pending</div>
                    <div className="text-sm font-bold font-mono text-amber-300 mt-0.5">
                      ${adminLtPending.toFixed(2)}
                    </div>
                    <div className="text-[10px] text-slate-500">{adminLtPendingCount} Req</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#111622] border border-cyan-500/30">
                    <div className="text-[10px] text-cyan-300 uppercase">Remaining</div>
                    <div className="text-sm font-bold font-mono text-white mt-0.5">
                      ${adminLtRemaining.toFixed(2)}
                    </div>
                    <div className="text-[10px] text-slate-400">In User Wallets</div>
                  </div>
                </div>
              </div>

              {/* Package 2: $150 Node Wonder Loop */}
              <div className="rounded-xl bg-[#0b0e14] border border-purple-500/30 p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-purple-300">
                      02. $150 Node Wonder Loop Income
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Initial: ${adminNwInitialInv.toFixed(0)} + Reinvest: ${adminNwReinvest.toFixed(0)} • $50 Cycle + 5% Ref
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-purple-500/15 border border-purple-500/30 text-[10px] font-mono text-purple-200 font-bold">
                    Earned: ${adminNwNetTotal.toFixed(2)}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-lg bg-[#111622] border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Completed</div>
                    <div className="text-sm font-bold font-mono text-emerald-400 mt-0.5">
                      ${adminNwCompleted.toFixed(2)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Utilized: ${adminNwUtilized.toFixed(2)}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#111622] border border-slate-800">
                    <div className="text-[10px] text-slate-400 uppercase">Pending</div>
                    <div className="text-sm font-bold font-mono text-amber-300 mt-0.5">
                      ${adminNwPending.toFixed(2)}
                    </div>
                    <div className="text-[10px] text-slate-500">{adminNwPendingCount} Req</div>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#111622] border border-purple-500/30">
                    <div className="text-[10px] text-purple-300 uppercase">Remaining</div>
                    <div className="text-sm font-bold font-mono text-white mt-0.5">
                      ${adminNwRemaining.toFixed(2)}
                    </div>
                    <div className="text-[10px] text-slate-400">In User Wallets</div>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-[#0b0e14] border border-slate-800 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-300">
                Total Completed Withdrawn:{" "}
                <strong className="text-emerald-400 font-mono">
                  ${Number(totalIncome?.totalCompletedWithdrawals ?? totalIncome?.totalWithdraw ?? 0).toFixed(2)}
                </strong>{" "}
                <span className="text-slate-400">
                  (${adminLtCompleted.toFixed(2)} $25 Plan + ${adminNwCompleted.toFixed(2)} NW)
                </span>
              </span>
              <span className="text-slate-300">
                Spendable Balance Left:{" "}
                <strong className="text-cyan-300 font-mono">
                  ${Number(totalIncome?.totalUserWalletRemaining ?? (adminLtRemaining + adminNwRemaining)).toFixed(2)}
                </strong>{" "}
                {Number(totalIncome?.lockedNwReinvestReserve ?? 0) > 0 && (
                  <span className="text-slate-500">
                    (Excl. ${Number(totalIncome.lockedNwReinvestReserve).toFixed(0)} Locked NW Reinvest Reserve)
                  </span>
                )}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard1;