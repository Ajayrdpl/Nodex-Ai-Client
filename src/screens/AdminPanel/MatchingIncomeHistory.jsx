import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";

import DataTable from "../../components/Screen/UserPanel/DataTable";
import { setLoading } from "../../redux/slices/loadingSlice";
import {
  getAllIncomeHistory,
  getAllLevelIncomeHistory,
  getAllMatchingIncomeHistory,
  getAllReferralIncomeHistory,
  getIncomeTotalForAdmin,
} from "../../api/admin.api";
import ServerSideTable from "../../components/Screen/UserPanel/ServerSideTable";
import { useLocation } from "react-router-dom";
import { isToday } from "../../utils/helper";
import StatCard from "../../components/Screen/UserPanel/StatCard";
import { AuthenticatedAdminRouters, AuthenticatedUserRouters } from "../../constants/routes";

const MatchingIncomeHistory = () => {
  const dispatch = useDispatch();
  const location = useLocation();
  const data = location?.state;

  const [allMatchingIncomeHistory, setAllMatchingIncomeHistory] = useState([]);
  const [totalIncome, setTotalIncome] = useState({});

  const fetchAllMatchingIncomeHistory = async () => {
    try {
      dispatch(setLoading(true));
      const response = await getAllMatchingIncomeHistory();
      if (response?.success) {
        setAllMatchingIncomeHistory(response?.data?.history || []);
      } else {
        toast.error(response?.message || "Something went wrong");
        setAllMatchingIncomeHistory([]);
      }
    } catch (err) {
      toast.error("Failed to fetch Matching Income history");
      setAllMatchingIncomeHistory([]);
    } finally {
      dispatch(setLoading(false));
    }
  };

  useEffect(() => {
    fetchAllMatchingIncomeHistory();
  }, []);

  const filteredIncomeHistory =
    data === "today"
      ? allMatchingIncomeHistory.filter((item) =>
          isToday(new Date(item.createdAt))
        )
      : allMatchingIncomeHistory;

  const columns = [
    {
      header: "S/N",
      accessor: "_id",
      cell: (_, rowIndex) => (
        <span className="font-medium text-white">{rowIndex + 1}</span>
      ),
    },
    {
      header: "Transaction ID",
      accessor: "id",
      cell: (row) => <span className="font-medium text-white">{row?.id}</span>,
    },
    {
      header: "User",
      accessor: "user.username",
      cell: (row) => (
        <div className="flex flex-col">
          <span className="font-medium text-white">{row?.user?.username || "—"}</span>
          <span className="text-[11px] font-mono text-cyan-300">{row?.user?.id || "—"}</span>
        </div>
      ),
    },
    {
      header: "Matched Volume",
      accessor: "amount",
      cell: (row) => (
        <span className="font-medium text-white text-nowrap">
          $ {Number(row?.amount || 0).toFixed(2)}
        </span>
      ),
    },
    {
      header: "Matching Income",
      accessor: "income",
      cell: (row) => (
        <span className="font-semibold text-emerald-400 text-nowrap">
          $ {Number(row?.income || 0).toFixed(2)}
        </span>
      ),
    },
    {
      header: "Level",
      accessor: "level",
      cell: (row) => (
        <span className="font-medium text-white">{row?.level}</span>
      ),
    },
    {
      header: "Days",
      accessor: "days",
      cell: (row) => (
        <span className="font-medium text-white">{row?.days}</span>
      ),
    },
    {
      header: "Type",
      accessor: "type",
      cell: (row) => (
        <span className="font-medium text-white">{row?.type}</span>
      ),
    },
    {
      header: "Reward Paid",
      accessor: "rewardPaid",
      cell: (row) => (
        <span className="font-medium text-white">{row?.rewardPaid}</span>
      ),
    },
    {
      header: "Status",
      accessor: "status",
      cell: (row) => (
        <span
          className={`font-medium ${
            row?.status === "Completed" ? "text-green-500" : "text-yellow-400"
          }`}
        >
          {row?.status}
        </span>
      ),
    },
    {
      header: "Created At",
      accessor: "createdAt",
      cell: (row) => (
        <span className="text-slate-300">
          {new Date(row?.createdAt).toLocaleString()}
        </span>
      ),
      searchValue: (row) => {
        return new Date(row?.createdAt)?.toLocaleDateString();
      },
    },
  ];

  const computedMatchingFromList = allMatchingIncomeHistory.reduce(
    (sum, item) => sum + Number(item?.income || 0),
    0
  );

  const cardData = [
    {
      title: "Total Income",
      value: `$ ${Number(totalIncome?.totalIncome ?? 0).toFixed(2)}`,
      icon: "https://img.icons8.com/3d-fluency/94/stack-of-coins.png",
      path: AuthenticatedAdminRouters.INCOME_HISTORY,
    },
    {
      title: "Total Node Wonder",
      value: `$ ${Number(totalIncome?.totalNodeWonder ?? totalIncome?.currentIncome ?? 0).toFixed(2)}`,
      icon: "https://img.icons8.com/3d-fluency/94/receive-cash.png",
      path: AuthenticatedAdminRouters.ADMIN_NODE_WONDER_INCOME,
    },
    {
      title: "Total Level Income",
      value: `$ ${Number(totalIncome?.totalLevel ?? totalIncome?.levelIncomeTotal ?? 0).toFixed(2)}`,
      icon: "https://cdn-icons-png.flaticon.com/512/10102/10102408.png",
      path: AuthenticatedAdminRouters.LEVEL_INCOME_HISTORY,
    },
    {
      title: "Total Community & Bonanza",
      value: `$ ${Number(totalIncome?.totalCommunity ?? totalIncome?.globalAchieverIncomeTotal ?? 0).toFixed(2)}`,
      icon: "https://img.icons8.com/3d-fluency/94/medal.png",
      path: AuthenticatedAdminRouters.GLOBAL_ACHIEVERS,
    },
    {
      title: "Total Matching Income",
      value: `$ ${Number(totalIncome?.totalMatching ?? totalIncome?.matchingIncomeTotal ?? computedMatchingFromList).toFixed(2)}`,
      icon: "https://img.icons8.com/3d-fluency/94/candle-sticks.png",
      path: AuthenticatedAdminRouters.MATCHING_INCOME_HISTORY,
    },
    {
      title: "Total Node Wonder Referral",
      value: `$ ${Number(totalIncome?.totalNodeWonderReferral ?? totalIncome?.referralIncomeTotal ?? 0).toFixed(2)}`,
      icon: "https://img.icons8.com/3d-fluency/94/group.png",
      path: AuthenticatedAdminRouters.ADMIN_NODE_WONDER_REFERRAL,
    },
  ];

  const fetchCardData = async (page = 1) => {
    try {
      dispatch(setLoading(true));
      const response = await getIncomeTotalForAdmin();
      if (response?.success) {
        setTotalIncome(response || {});
      } else {
        toast.error(response?.message || "Something went wrong");
        setTotalIncome({});
      }
    } catch (err) {
      toast.error("Failed to fetch income history");
    } finally {
      dispatch(setLoading(false));
    }
  };

  useEffect(() => {
    fetchCardData();
  }, []);

  return (
    <div className="space-y-5 mt-5">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cardData.map((item) => (
          <StatCard
            key={item.title}
            title={item.title}
            value={item.value}
            iconImage={item.icon}
            change={item.change}
            changeType={item.changeType}
            path={item.path}
          />
        ))}
      </div>
      <DataTable
        title="Matching Income History"
        columns={columns}
        data={filteredIncomeHistory}
        pageSize={10}
      />
    </div>
  );
};

export default MatchingIncomeHistory;
