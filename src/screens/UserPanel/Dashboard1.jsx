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
          const [summaryRes, statsRes, lvlRes, salRes, balRes, rankRes] = await Promise.allSettled([
            getIncomeSummaryApi(),
            getIncomeTotal(),
            getLevelInfoApi(),
            getSalaryHistoryApi(),
            getAvailableIncomeBalance(),
            getMySalaryRankApi(),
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

  // Consolidate User & Stats Object
  const stats = totalIncome?.data || totalIncome || incomeSummary?.data || incomeSummary || {};
  const userObj = dashboardUser || totalIncome?.user || incomeSummary?.user || userInfo || {};
  const incomes = totalIncome?.incomes || incomeSummary?.incomes || {};
  const salaryRank = totalIncome?.salaryRank || salaryRankData || {};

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
    userObj?.binary?.totalBinaryEarned ??
    stats?.binaryIncome?.total ??
    incomes?.binaryIncome?.total ??
    stats?.totalMatching ??
    incomes?.matching?.total ??
    0
  );
  const todayBinaryIncome = Number(
    userObj?.binary?.todayBinaryEarned ??
    stats?.binaryIncome?.today ??
    incomes?.binaryIncome?.today ??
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
  const totalNodeWonderCycle = Number(
    stats?.nodeWonderIncome?.total ??
    incomes?.nodeWonderIncome?.total ??
    userObj?.nodeWonderInfo?.totalEarnedFromCycles ??
    userObj?.nodeWonderInfo?.totalQueueEarned ??
    0
  );
  const totalNodeWonderRef = Number(
    stats?.nodeWonderReferral?.total ??
    incomes?.nodeWonderReferral?.total ??
    userObj?.nodeWonderInfo?.totalReferralIncome ??
    userObj?.nodeWonderInfo?.totalReferralEarned ??
    0
  );
  const totalNodeWonder = totalNodeWonderCycle + totalNodeWonderRef;

  // Aggregate Total Income
  const totalIncomeAmount = Number(
    stats?.totalIncome ??
    incomes?.total ??
    (totalDirectIncome + totalLevelIncome + totalBinaryIncome + totalClubIncome + totalCommunity + totalNodeWonder)
  );
  const todayIncomeAmount = Number(
    stats?.todayIncome ??
    incomes?.today ??
    (todayDirectIncome + todayLevelIncome + todayBinaryIncome)
  );

  // 10. TOTAL TEAM SIZE & BUSINESS
  const partnersCount = Number(
    stats?.partners ??
    userObj?.directs ??
    0
  );
  const partnerActive = Number(
    stats?.partnerActive ??
    levelInfo?.qualifiedDirects ??
    partnersCount
  );
  const totalDownlineUsers = Number(
    stats?.totalDownlineUsers ??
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
    stats?.totalWithdraw ??
    0
  );

  const isActiveId = Boolean(
    userObj?.active?.isActive ?? userObj?.isActive ?? activeInvestment >= 25
  );

  // All 10 levels unlocked unconditionally (Zero Conditions)
  const isAllLevelsUnlocked = true;
  const unlockedLevelsCount = 10;

  // Referral URL Setup (Two Links: Left Team & Right Team — unlocked only after ID activation)
  const userOwnId = userObj?.id || userInfo?.id || userObj?.username || userInfo?.username || "NODEX000000";
  const referralCodeValue = isActiveId ? (userObj?.referralLink || userObj?.referralCode || userOwnId) : null;
  const sponsorCode = userObj?.sponsor?.id || userObj?.sponsor || userObj?.referralCode || userObj?.referral || null;
  const origin = window.location.origin;
  const leftReferralLink = isActiveId && referralCodeValue ? `${origin}/register?referral=${encodeURIComponent(referralCodeValue)}&position=LEFT` : "";
  const rightReferralLink = isActiveId && referralCodeValue ? `${origin}/register?referral=${encodeURIComponent(referralCodeValue)}&position=RIGHT` : "";
  const referralLink = leftReferralLink;

  const copyReferral = (side = "LEFT") => {
    const url = side === "RIGHT" ? rightReferralLink : leftReferralLink;
    if (!isActiveId || !url) {
      toast.warning("Activate your ID ($25) first to unlock and share your Referral Links!");
      return;
    }
    navigator.clipboard.writeText(url);
    setCopiedLink(side);
    toast.success(`${side === "RIGHT" ? "Right" : "Left"} referral link copied to clipboard!`);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const copyUserId = () => {
    navigator.clipboard.writeText(userOwnId);
    setCopiedId(true);
    toast.success("User ID copied!");
    setTimeout(() => setCopiedId(false), 2000);
  };

  const copyReferralCode = () => {
    if (!isActiveId || !referralCodeValue) {
      toast.warning("Activate your ID ($25) first to unlock your Referral Code!");
      return;
    }
    navigator.clipboard.writeText(referralCodeValue);
    setCopiedId(true);
    toast.success("Referral Code copied!");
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
    // 4. BINARY MATCHING (50% Pool • 100 Days Payout at 11:58 PM)
    {
      title: "02. Binary Matching (50% Pool)",
      value: `$ ${totalBinaryIncome.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/candle-sticks.png",
      path: AuthenticatedUserRouters.MATCHING_INCOME_HISTORY,
      highlight: true,
      theme: "emerald",
      badge: "100 DAYS ALLOCATION",
      subText: `1:1 Match • Distributed at 11:58 PM`,
    },
    // 5. COMMUNITY & BONANZA (10%)
    {
      title: "03. Community & Bonanza",
      value: `$ ${totalCommunity.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/conference-call.png",
      path: AuthenticatedUserRouters.GLOBAL_ACHIEVERS,
      theme: "cyan",
      badge: "10% REWARD",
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
    // 7. NODE WONDER CYCLE INCOME ($150)
    {
      title: "04. Node Wonder Income",
      value: `$ ${totalNodeWonderCycle.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/process.png",
      path: AuthenticatedUserRouters.NODE_WONDER_INCOME_HISTORY,
      theme: "purple",
      badge: userObj?.nodeWonderInfo?.hasActivePackage ? "IN QUEUE" : "$150 / CYCLE",
      subText: `${userObj?.nodeWonderInfo?.totalCyclesCompleted || 0} Cycles Completed`,
    },
    // 8. NODE WONDER REFERRAL INCOME (5%)
    {
      title: "05. Node Wonder Referral",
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

  // Admin Card Data
  const cardData = [
    {
      title: "All Users",
      value: `${Number(totalIncome?.users ?? 0)}`,
      icon: "https://img.icons8.com/3d-fluency/94/group--v2.png",
      path: AuthenticatedAdminRouters.ALL_USERS,
    },
    {
      title: "Active Users ($25)",
      value: `${Number(totalIncome?.userActive ?? 0)}`,
      icon: "https://img.icons8.com/3d-fluency/94/group.png",
      path: AuthenticatedAdminRouters.ACTIVE_USERS,
    },
    {
      title: "Inactive Users",
      value: `${Number(totalIncome?.userInactive ?? 0)}`,
      icon: "https://img.icons8.com/3d-fluency/94/group--v4.png",
      path: AuthenticatedAdminRouters.INACTIVE_USERS,
    },
    {
      title: "Total Distributed Income",
      value: `$ ${Number(totalIncome?.totalIncome ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/stack-of-coins.png",
      path: AuthenticatedAdminRouters.INCOME_HISTORY,
    },
    {
      title: "01. Level Income (30%)",
      value: `$ ${Number(totalIncome?.totalLevel ?? totalIncome?.incomes?.levelRoi?.total ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://cdn-icons-png.flaticon.com/512/10102/10102408.png",
      path: AuthenticatedAdminRouters.LEVEL_INCOME_HISTORY,
    },
    {
      title: "02. Binary Matching (50% Pool)",
      value: `$ ${Number(totalIncome?.totalMatching ?? totalIncome?.incomes?.matching?.total ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/candle-sticks.png",
      path: AuthenticatedAdminRouters.MATCHING_INCOME_HISTORY,
    },
    {
      title: "03. Node Wonder Income",
      value: `$ ${Number(totalIncome?.totalNodeWonder ?? totalIncome?.incomes?.nodeWonder?.total ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/arrows-split-up-and-left.png",
      path: AuthenticatedAdminRouters.ADMIN_NODE_WONDER_INCOME,
    },
    {
      title: "Total Withdrawals",
      value: `$ ${Number(totalIncome?.totalWithdraw ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      icon: "https://img.icons8.com/3d-fluency/94/money-bag.png",
      path: AuthenticatedAdminRouters.APPROVED_WITHDRAWAL_REQUEST,
    },
  ];

  return (
    <div className="space-y-5 min-h-screen p-2 sm:p-4 md:p-5 bg-[#0b0e14] max-w-[1360px] mx-auto text-slate-100">
      {/* ── USER PANEL CLEAN & MINIMAL DASHBOARD ── */}
      {role === "USER" && (
        <div className="space-y-5">
          {/* 1. Minimal Header & Account / Referral Summary */}
          <div className="rounded-2xl bg-[#111622] border border-slate-800/90 p-4 sm:p-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2">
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

              {/* Two Referral Links Box (Left & Right — Unlocked only after ID Activation) */}
              {isActiveId && leftReferralLink ? (
                <div className="w-full lg:w-[440px] rounded-xl bg-[#0b0e14] border border-slate-800 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      Referral Code: <strong className="font-mono text-amber-300">{referralCodeValue}</strong>
                    </span>
                    <button
                      onClick={copyReferralCode}
                      className="text-amber-300 hover:text-amber-200 font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedId ? <Check size={12} /> : <Copy size={12} />}
                      <span>Copy Code</span>
                    </button>
                  </div>

                  {/* Left Link */}
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-1 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 w-14 text-center shrink-0">
                      LEFT
                    </span>
                    <input
                      type="text"
                      readOnly
                      value={leftReferralLink}
                      className="flex-1 bg-[#111622] border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-300 font-mono outline-none truncate"
                    />
                    <button
                      onClick={() => copyReferral("LEFT")}
                      className="px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {copiedLink === "LEFT" ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedLink === "LEFT" ? "Copied" : "Copy Left"}</span>
                    </button>
                  </div>

                  {/* Right Link */}
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-1 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 w-14 text-center shrink-0">
                      RIGHT
                    </span>
                    <input
                      type="text"
                      readOnly
                      value={rightReferralLink}
                      className="flex-1 bg-[#111622] border border-slate-800 rounded-lg px-2.5 py-1.5 text-[11px] text-slate-300 font-mono outline-none truncate"
                    />
                    <button
                      onClick={() => copyReferral("RIGHT")}
                      className="px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {copiedLink === "RIGHT" ? <Check size={12} /> : <Copy size={12} />}
                      <span>{copiedLink === "RIGHT" ? "Copied" : "Copy Right"}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="w-full lg:w-88 rounded-xl bg-[#0b0e14] border border-amber-500/30 p-3.5 flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                      <Lock size={13} />
                      <span>Referral Link Locked</span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Activate your $25 ID to unlock referrals.
                    </p>
                  </div>
                  <button
                    onClick={() => navigate(AuthenticatedUserRouters.INVEST)}
                    className="px-3 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition cursor-pointer shrink-0"
                  >
                    Activate
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 2. Node Wonder 24h Mandatory Reinvest Alert (Shown only when due) */}
          {userObj?.nodeWonderInfo?.status === "AWAITING_REINVEST" && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-amber-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-amber-300">
                    24-Hour Reinvest Window Active — You received $150 Income
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Reinvest $100 within 24 hours to stay eligible for future Node Wonder payouts.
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

          {/* 3. Primary KPI Row (4 Clean Metric Cards) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => navigate(AuthenticatedUserRouters.WITHDRAW)}
              className="text-left rounded-2xl bg-[#111622] border border-slate-800/90 hover:border-slate-700 p-4 transition cursor-pointer group"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Available Balance</span>
                <Wallet size={15} className="text-emerald-400" />
              </div>
              <div className="mt-2 text-xl sm:text-2xl font-bold text-white font-mono">
                ${withdrawalWallet.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="mt-1 text-[11px] text-slate-400 group-hover:text-emerald-400 transition flex items-center gap-1">
                <span>Min $10 • 10% Fee</span>
                <ArrowUpRight size={12} />
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate(AuthenticatedUserRouters.INCOME_HISTORY)}
              className="text-left rounded-2xl bg-[#111622] border border-slate-800/90 hover:border-slate-700 p-4 transition cursor-pointer group"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Total Income</span>
                <TrendingUp size={15} className="text-cyan-400" />
              </div>
              <div className="mt-2 text-xl sm:text-2xl font-bold text-white font-mono">
                ${totalIncomeAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="mt-1 text-[11px] text-slate-400 group-hover:text-cyan-400 transition">
                Today: +${todayIncomeAmount.toFixed(2)}
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate(AuthenticatedUserRouters.INVEST)}
              className="text-left rounded-2xl bg-[#111622] border border-slate-800/90 hover:border-slate-700 p-4 transition cursor-pointer group"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Node Subscription</span>
                <ShieldCheck size={15} className="text-amber-400" />
              </div>
              <div className="mt-2 text-xl sm:text-2xl font-bold text-white font-mono">
                ${activeInvestment.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="mt-1 text-[11px] text-slate-400 group-hover:text-amber-300 transition">
                {isActiveId ? "Active $25 Plan" : "Activate $25 Plan"}
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate(AuthenticatedUserRouters.MY_REFERRALS)}
              className="text-left rounded-2xl bg-[#111622] border border-slate-800/90 hover:border-slate-700 p-4 transition cursor-pointer group"
            >
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Direct Partners</span>
                <Users size={15} className="text-indigo-400" />
              </div>
              <div className="mt-2 text-xl sm:text-2xl font-bold text-white font-mono">
                {partnersCount}
              </div>
              <div className="mt-1 text-[11px] text-slate-400 group-hover:text-indigo-300 transition">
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
                  sub: "30% Depth (L1–L10)",
                  val: `$${totalLevelIncome.toFixed(2)}`,
                  path: AuthenticatedUserRouters.LEVEL_INCOME_HISTORY,
                  icon: <Layers size={15} className="text-cyan-400" />,
                },
                {
                  title: "Binary Matching (1:1)",
                  sub: `Strong / Weak: $${carryLeft} / $${carryRight}`,
                  val: `$${totalBinaryIncome.toFixed(2)}`,
                  path: AuthenticatedUserRouters.MATCHING_INCOME_HISTORY,
                  icon: <BarChart3 size={15} className="text-emerald-400" />,
                },
                {
                  title: "Community & Bonanza",
                  sub: "20% Growth Reward Pool",
                  val: `$${totalCommunity.toFixed(2)}`,
                  path: AuthenticatedUserRouters.GLOBAL_ACHIEVERS,
                  icon: <Award size={15} className="text-sky-400" />,
                },
                {
                  title: "Node Wonder Queue",
                  sub: `${userObj?.nodeWonderInfo?.totalCyclesCompleted || 0} Cycles Completed ($150/cycle)`,
                  val: `$${totalNodeWonderCycle.toFixed(2)}`,
                  path: AuthenticatedUserRouters.NODE_WONDER_INCOME_HISTORY,
                  icon: <Zap size={15} className="text-purple-400" />,
                },
                {
                  title: "Node Wonder Referral",
                  sub: "5% ($5.00) Direct Referral",
                  val: `$${totalNodeWonderRef.toFixed(2)}`,
                  path: AuthenticatedUserRouters.NODE_WONDER_REFERRAL_HISTORY,
                  icon: <UserCheck size={15} className="text-amber-400" />,
                },
                {
                  title: "Total Withdrawn",
                  sub: "View Withdrawal History",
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
              <span>Node Wonder ($100)</span>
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
        </div>
      )}

      {/* ── ADMIN PANEL STATS ── */}
      {role === "ADMIN" && (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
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
      )}
    </div>
  );
};

export default Dashboard1;