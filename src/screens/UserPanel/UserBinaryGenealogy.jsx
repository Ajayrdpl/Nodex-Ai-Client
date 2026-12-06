import React, { useEffect, useState, useCallback, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  GitBranch,
  Users,
  Search,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  Home,
  Copy,
  Check,
  UserPlus,
  Layers,
  Award,
  X,
  ArrowRight,
  ChevronRight,
  CheckCircle2,
  XCircle,
} from "lucide-react";

import {
  getBinaryTreeApi,
  getBinaryStatusApi,
  getTeamDivision,
} from "../../api/user.api";
import { UserService } from "../../api/services.api";
import { setLoading } from "../../redux/slices/loadingSlice";
import { maskWalletAddress } from "../../utils/additionalFunc";

const BinaryNodeCard = ({
  node,
  sideLabel,
  depth = 1,
  maxDepth = 4,
  onDrilldown,
  onSelect,
  onCopyLegLink,
}) => {
  if (!node) {
    return (
      <div className="flex flex-col items-center">
        <div
          className={`w-[136px] sm:w-[156px] rounded-2xl border border-dashed p-3 text-center transition ${
            sideLabel === "LEFT"
              ? "border-cyan-500/35 bg-cyan-950/15"
              : "border-amber-500/35 bg-amber-950/15"
          }`}
        >
          <div
            className={`text-[10px] font-mono font-bold uppercase ${
              sideLabel === "LEFT" ? "text-cyan-400" : "text-amber-400"
            }`}
          >
            {sideLabel} SLOT
          </div>
          <div className="my-1.5 flex justify-center">
            <div className="w-8 h-8 rounded-full border border-dashed border-slate-700 bg-slate-900/60 flex items-center justify-center text-slate-500">
              <UserPlus className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-[11px] font-semibold text-slate-400">Available</div>
          {onCopyLegLink && (
            <button
              type="button"
              onClick={() => onCopyLegLink(sideLabel)}
              className={`mt-2 w-full py-1 px-2 rounded-lg text-[10px] font-bold cursor-pointer transition ${
                sideLabel === "LEFT"
                  ? "bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30"
                  : "bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30"
              }`}
            >
              Invite {sideLabel}
            </button>
          )}
        </div>
      </div>
    );
  }

  const isRoot = depth === 1;
  const sideColor =
    isRoot
      ? "border-emerald-400/60 bg-gradient-to-b from-emerald-950/40 to-[#0e1525]"
      : sideLabel === "LEFT"
      ? "border-cyan-500/45 bg-[#10192b]"
      : "border-amber-500/45 bg-[#171622]";

  return (
    <div className="flex flex-col items-center">
      {/* Member Card */}
      <div
        onClick={() => onSelect?.(node)}
        className={`w-[152px] sm:w-[172px] rounded-2xl border p-3 text-left shadow-md transition hover:-translate-y-0.5 cursor-pointer ${sideColor}`}
      >
        <div className="flex items-center justify-between gap-1 mb-1">
          <span
            className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
              isRoot
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                : sideLabel === "LEFT"
                ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30"
                : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
            }`}
          >
            {isRoot ? "ROOT" : sideLabel}
          </span>
          <span
            className={`inline-flex items-center gap-1 text-[9px] font-bold ${
              node.isActive ? "text-emerald-400" : "text-rose-400"
            }`}
          >
            {node.isActive ? (
              <CheckCircle2 className="w-3 h-3" />
            ) : (
              <XCircle className="w-3 h-3" />
            )}
            {node.isActive ? "Active" : "Inactive"}
          </span>
        </div>

        <div className="text-xs font-bold text-white truncate">
          {node.username || "User"}
        </div>
        <div className="text-[10px] font-mono text-slate-400 truncate">
          {node.id || "—"}
        </div>

        <div className="grid grid-cols-2 gap-1.5 mt-2 pt-2 border-t border-slate-800/80 text-[10px] font-mono">
          <div>
            <span className="text-slate-500 block text-[9px]">L / R Vol</span>
            <span className="text-cyan-300 font-semibold">
              ${node.leftVolume || 0} / ${node.rightVolume || 0}
            </span>
          </div>
          <div className="text-right">
            <span className="text-slate-500 block text-[9px]">Pairs</span>
            <span className="text-emerald-400 font-bold">
              {node.totalPairsMatched || 0}
            </span>
          </div>
        </div>

        {!isRoot && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDrilldown?.(node);
            }}
            className="mt-2 w-full py-1 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-[10px] font-semibold text-slate-200 flex items-center justify-center gap-1 cursor-pointer transition"
          >
            <span>Open Subtree</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        )}
      </div>

      {/* Left & Right Branches */}
      {depth < maxDepth && (
        <>
          <div className="w-px h-5 bg-slate-600/80" />
          <div className="relative flex items-start justify-center gap-4 sm:gap-8">
            <div className="absolute top-0 left-1/4 right-1/4 h-px bg-slate-600/80" />

            <div className="flex flex-col items-center">
              <div className="w-px h-4 bg-cyan-500/60" />
              <BinaryNodeCard
                node={node.left}
                sideLabel="LEFT"
                depth={depth + 1}
                maxDepth={maxDepth}
                onDrilldown={onDrilldown}
                onSelect={onSelect}
                onCopyLegLink={onCopyLegLink}
              />
            </div>

            <div className="flex flex-col items-center">
              <div className="w-px h-4 bg-amber-500/60" />
              <BinaryNodeCard
                node={node.right}
                sideLabel="RIGHT"
                depth={depth + 1}
                maxDepth={maxDepth}
                onDrilldown={onDrilldown}
                onSelect={onSelect}
                onCopyLegLink={onCopyLegLink}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const flattenBinaryNodes = (node, depth = 1, side = "ROOT", list = []) => {
  if (!node) return list;
  list.push({ ...node, depth, side });
  if (node.left) flattenBinaryNodes(node.left, depth + 1, "LEFT", list);
  if (node.right) flattenBinaryNodes(node.right, depth + 1, "RIGHT", list);
  return list;
};

const UserBinaryGenealogy = () => {
  const dispatch = useDispatch();
  const userInfo = useSelector((state) => state?.userInfo?.userInfo);
  const userObj = userInfo?.user || userInfo || {};
  const isActiveId = Boolean(userObj?.active?.isActive);
  const referralCodeValue = userObj?.referralLink || userObj?.id || userObj?.username || "";

  const [treeData, setTreeData] = useState(null);
  const [treeMeta, setTreeMeta] = useState(null);
  const [binaryStatus, setBinaryStatus] = useState(null);
  const [division, setDivision] = useState(null);
  const [directPartners, setDirectPartners] = useState([]);

  const [depth, setDepth] = useState(4);
  const [zoom, setZoom] = useState(100);
  const [searchQuery, setSearchQuery] = useState("");
  const [breadcrumbs, setBreadcrumbs] = useState([]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [activeTab, setActiveTab] = useState("tree"); // "tree" | "legs" | "directs"
  const [legFilter, setLegFilter] = useState("ALL"); // "ALL" | "LEFT" | "RIGHT"
  const [copiedKey, setCopiedKey] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const canvasRef = useRef(null);

  const loadData = useCallback(
    async (targetId = null, targetDepth = depth, isManual = false) => {
      try {
        if (isManual) setRefreshing(true);
        else dispatch(setLoading(true));

        const params = { depth: targetDepth };
        if (targetId && String(targetId).trim()) {
          params.userId = String(targetId).trim();
        }

        const [treeRes, statusRes, divRes, partnersRes] = await Promise.allSettled([
          getBinaryTreeApi(params),
          getBinaryStatusApi(),
          getTeamDivision(),
          UserService.getDirectPartners(),
        ]);

        if (treeRes.status === "fulfilled") {
          if (treeRes.value?.success) {
            setTreeData(treeRes.value.data || null);
            setTreeMeta(treeRes.value.meta || null);
          } else if (targetId) {
            toast.error(treeRes.value?.message || "Member not found in your binary tree");
          }
        }

        if (statusRes.status === "fulfilled" && statusRes.value?.success) {
          setBinaryStatus(statusRes.value.data || null);
        }

        if (divRes.status === "fulfilled" && divRes.value?.success) {
          setDivision(divRes.value.data || null);
        }

        if (partnersRes.status === "fulfilled") {
          const pd = partnersRes.value?.data || partnersRes.value || {};
          const arr = Array.isArray(pd)
            ? pd
            : Array.isArray(pd?.partners)
            ? pd.partners
            : Array.isArray(pd?.data)
            ? pd.data
            : [];
          setDirectPartners(arr);
        }
      } catch (err) {
        console.error("Binary genealogy error:", err);
        toast.error("Failed to load Binary Genealogy");
      } finally {
        dispatch(setLoading(false));
        setRefreshing(false);
      }
    },
    [dispatch, depth]
  );

  useEffect(() => {
    loadData(null, depth);
  }, [depth, loadData]);

  const handleCopy = (text, key, label = "Copied!") => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast.success(label);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleCopyLegLink = (side) => {
    if (!isActiveId || !referralCodeValue) {
      toast.warning("Activate your $25 ID first to unlock referral links!");
      return;
    }
    const url = `${window.location.origin}/register?referral=${encodeURIComponent(referralCodeValue)}&position=${side}`;
    handleCopy(url, `LEG-${side}`, `${side} leg referral link copied!`);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setBreadcrumbs([]);
      loadData(null, depth, true);
      return;
    }
    setBreadcrumbs([{ id: q, label: q }]);
    loadData(q, depth, true);
  };

  const handleDrilldown = (node) => {
    if (!node?._id) return;
    const nodeKey = node.id || node.username || node._id;
    setBreadcrumbs((prev) => [...prev, { id: node.id || node._id, label: node.username || nodeKey }]);
    loadData(node.id || node._id, depth, true);
  };

  const handleResetToRoot = () => {
    setSearchQuery("");
    setBreadcrumbs([]);
    loadData(null, depth, true);
  };

  const flatNodes = flattenBinaryNodes(treeData);
  const filteredFlatNodes = flatNodes.filter((n) => {
    if (legFilter === "ALL") return true;
    return n.side === legFilter || n.position === legFilter;
  });

  const leftMembers = division?.leftLeg?.members || [];
  const rightMembers = division?.rightLeg?.members || [];

  return (
    <div className="space-y-5 mt-3 pb-10 text-white w-full overflow-x-hidden">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0d1628] via-[#0a101d] to-[#080c15] border border-cyan-500/25 p-4 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px] font-mono font-bold uppercase">
              <GitBranch className="w-3.5 h-3.5" />
              <span>1:1 Binary Genealogy Plan</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white font-['Orbitron',monospace] tracking-wide">
              Binary Tree Genealogy (Left vs Right)
            </h1>
            <p className="text-xs text-slate-400">
              Your complete 2-leg Binary network ($25 per ID • 1 Left + 1 Right = 1 Pair). Click any member to inspect or drill down.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleCopyLegLink("LEFT")}
              className="px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              {copiedKey === "LEG-LEFT" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>Copy Left Link</span>
            </button>
            <button
              type="button"
              onClick={() => handleCopyLegLink("RIGHT")}
              className="px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              {copiedKey === "LEG-RIGHT" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>Copy Right Link</span>
            </button>
            <button
              type="button"
              onClick={() => loadData(breadcrumbs[breadcrumbs.length - 1]?.id || null, depth, true)}
              disabled={refreshing}
              className="px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Row (4 Clean Binary Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl bg-[#111622] border border-cyan-500/30 p-4 space-y-1">
          <div className="text-xs font-semibold text-cyan-300 flex items-center justify-between">
            <span>Left Leg Team</span>
            <Users className="w-4 h-4" />
          </div>
          <div className="text-xl font-bold font-mono text-white">
            {binaryStatus?.leftTeamCount ?? treeMeta?.leftCount ?? 0} Members
          </div>
          <p className="text-[11px] text-slate-400">
            Active: <span className="text-emerald-400 font-semibold">{binaryStatus?.leftActiveCount ?? treeMeta?.leftActive ?? 0}</span> • Real Vol:{" "}
            <span className="text-cyan-300 font-mono">${binaryStatus?.totalAvailableLeft ?? 0}</span>
            {Number(binaryStatus?.digitalPowerLeft || 0) > 0 && (
              <> • Power: <span className="text-emerald-300 font-mono font-bold">${Number(binaryStatus.digitalPowerLeft).toLocaleString()}</span></>
            )}
          </p>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-amber-500/30 p-4 space-y-1">
          <div className="text-xs font-semibold text-amber-300 flex items-center justify-between">
            <span>Right Leg Team</span>
            <Users className="w-4 h-4" />
          </div>
          <div className="text-xl font-bold font-mono text-white">
            {binaryStatus?.rightTeamCount ?? treeMeta?.rightCount ?? 0} Members
          </div>
          <p className="text-[11px] text-slate-400">
            Active: <span className="text-emerald-400 font-semibold">{binaryStatus?.rightActiveCount ?? treeMeta?.rightActive ?? 0}</span> • Real Vol:{" "}
            <span className="text-amber-300 font-mono">${binaryStatus?.totalAvailableRight ?? 0}</span>
            {Number(binaryStatus?.digitalPowerRight || 0) > 0 && (
              <> • Power: <span className="text-emerald-300 font-mono font-bold">${Number(binaryStatus.digitalPowerRight).toLocaleString()}</span></>
            )}
          </p>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-emerald-500/30 p-4 space-y-1">
          <div className="text-xs font-semibold text-emerald-300 flex items-center justify-between">
            <span>Matched Pairs (1:1)</span>
            <Layers className="w-4 h-4" />
          </div>
          <div className="text-xl font-bold font-mono text-white">
            {binaryStatus?.totalPairsMatched ?? 0} Pairs
          </div>
          <p className="text-[11px] text-slate-400">
            Active 100d: <span className="text-emerald-400 font-semibold">{binaryStatus?.activePairsCount ?? 0}</span> • Earned:{" "}
            <span className="text-emerald-300 font-mono">${Number(binaryStatus?.totalBinaryEarned || 0).toFixed(2)}</span>
          </p>
        </div>

        <div className="rounded-2xl bg-[#111622] border border-purple-500/30 p-4 space-y-1">
          <div className="text-xs font-semibold text-purple-300 flex items-center justify-between">
            <span>Direct Partners</span>
            <Award className="w-4 h-4" />
          </div>
          <div className="text-xl font-bold font-mono text-white">
            {directPartners.length} Directs
          </div>
          <p className="text-[11px] text-slate-400">
            Carry L/R: <span className="text-cyan-300 font-mono">${binaryStatus?.carryLeft ?? 0}</span> /{" "}
            <span className="text-amber-300 font-mono">${binaryStatus?.carryRight ?? 0}</span>
          </p>
        </div>
      </div>

      {/* Controls Bar: Tabs, Search, Depth & Zoom */}
      <div className="rounded-2xl bg-[#111622] border border-slate-800 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "tree", label: "Binary Tree" },
            { id: "legs", label: `Left & Right Lists (${leftMembers.length + rightMembers.length})` },
            { id: "directs", label: `Directs (${directPartners.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                activeTab === tab.id
                  ? "bg-cyan-500 text-slate-950"
                  : "bg-[#0b0e14] text-slate-300 border border-slate-800 hover:border-slate-700"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1 max-w-md min-w-0">
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID (NDX-...), username, or wallet"
              className="w-full min-w-0 bg-[#0b0e14] border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-500"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold shrink-0 cursor-pointer"
          >
            Find
          </button>
        </form>

        {activeTab === "tree" && (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={depth}
              onChange={(e) => setDepth(Number(e.target.value))}
              className="bg-[#0b0e14] border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-200 outline-none"
            >
              {[2, 3, 4, 5].map((d) => (
                <option key={d} value={d}>
                  Depth: {d} Levels
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1 bg-[#0b0e14] border border-slate-800 rounded-xl px-1.5 py-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(60, z - 10))}
                className="p-1 hover:text-cyan-400 cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-mono px-1 text-slate-300">{zoom}%</span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(120, z + 10))}
                className="p-1 hover:text-cyan-400 cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Breadcrumbs when drilled down */}
      {breadcrumbs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs bg-[#111622] border border-slate-800 rounded-xl px-3.5 py-2">
          <button
            type="button"
            onClick={handleResetToRoot}
            className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-semibold cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span>My Root</span>
          </button>
          {breadcrumbs.map((bc, i) => (
            <React.Fragment key={`${bc.id}-${i}`}>
              <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
              <button
                type="button"
                onClick={() => {
                  const next = breadcrumbs.slice(0, i + 1);
                  setBreadcrumbs(next);
                  loadData(bc.id, depth, true);
                }}
                className="text-slate-200 hover:text-white font-mono cursor-pointer"
              >
                {bc.label}
              </button>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* TAB 1: Binary Tree */}
      {activeTab === "tree" && (
        <div className="space-y-4">
          <div
            ref={canvasRef}
            className="rounded-2xl bg-[#0b0f19] border border-slate-800 p-4 sm:p-6 overflow-x-auto custom-scrollbar"
          >
            {treeData ? (
              <div
                style={{
                  transform: `scale(${zoom / 100})`,
                  transformOrigin: "top center",
                }}
                className="min-w-max flex justify-center py-2"
              >
                <BinaryNodeCard
                  node={treeData}
                  sideLabel="ROOT"
                  depth={1}
                  maxDepth={depth}
                  onDrilldown={handleDrilldown}
                  onSelect={setSelectedNode}
                  onCopyLegLink={handleCopyLegLink}
                />
              </div>
            ) : (
              <div className="text-center py-10 text-xs text-slate-400">
                No binary tree data found.
              </div>
            )}
          </div>

          {/* Mobile-friendly Compact Tree List View */}
          <div className="rounded-2xl bg-[#111622] border border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Quick Leg Explorer ({filteredFlatNodes.length} Visible)
              </h3>
              <div className="flex items-center gap-1.5">
                {["ALL", "LEFT", "RIGHT"].map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => setLegFilter(pos)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                      legFilter === pos
                        ? "bg-cyan-500 text-slate-950"
                        : "bg-[#0b0e14] text-slate-400 border border-slate-800"
                    }`}
                  >
                    {pos}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredFlatNodes.map((n) => (
                <div
                  key={`${n._id}-${n.depth}`}
                  onClick={() => setSelectedNode(n)}
                  className="p-3 rounded-xl bg-[#0b0e14] border border-slate-800 hover:border-cyan-500/40 cursor-pointer flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold ${
                          n.side === "LEFT"
                            ? "bg-cyan-500/15 text-cyan-300"
                            : n.side === "RIGHT"
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-emerald-500/15 text-emerald-300"
                        }`}
                      >
                        {n.side} • L{n.depth}
                      </span>
                      <span className="text-xs font-bold text-white truncate">{n.username}</span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
                      {n.id} • {n.isActive ? "Active" : "Inactive"}
                    </div>
                  </div>
                  <div className="text-right shrink-0 text-[10px] font-mono">
                    <div className="text-emerald-400 font-bold">{n.totalPairsMatched || 0} Pairs</div>
                    <div className="text-slate-400">${n.investment || 0}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Left & Right Leg Lists */}
      {activeTab === "legs" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[
            { title: "Left Leg Members", members: leftMembers, accent: "border-cyan-500/30 text-cyan-300" },
            { title: "Right Leg Members", members: rightMembers, accent: "border-amber-500/30 text-amber-300" },
          ].map((col) => (
            <div key={col.title} className={`rounded-2xl bg-[#111622] border ${col.accent.split(" ")[0]} p-4 space-y-3`}>
              <div className="flex items-center justify-between">
                <h3 className={`text-sm font-bold ${col.accent.split(" ")[1]}`}>
                  {col.title} ({col.members.length})
                </h3>
              </div>
              {col.members.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">No members placed in this leg yet.</p>
              ) : (
                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1 custom-scrollbar">
                  {col.members.map((m) => (
                    <div
                      key={m._id}
                      className="p-3 rounded-xl bg-[#0b0e14] border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{m.username}</div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          {m.id} • {maskWalletAddress(m.account)}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className={`text-[10px] font-bold ${m.isActive ? "text-emerald-400" : "text-rose-400"}`}>
                          {m.isActive ? "Active" : "Inactive"}
                        </div>
                        <div className="text-xs font-mono text-slate-200">${m.investment || 0}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: Direct Partners */}
      {activeTab === "directs" && (
        <div className="rounded-2xl bg-[#111622] border border-slate-800 p-4 overflow-x-auto">
          {directPartners.length === 0 ? (
            <p className="text-xs text-slate-400 py-8 text-center">No direct referrals yet.</p>
          ) : (
            <table className="w-full text-left text-xs border-collapse min-w-[520px]">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] text-slate-400 uppercase">
                  <th className="py-2.5 px-3">Member</th>
                  <th className="py-2.5 px-3">ID / Code</th>
                  <th className="py-2.5 px-3">Binary Leg</th>
                  <th className="py-2.5 px-3">Investment</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {directPartners.map((p) => (
                  <tr key={p._id || p.id} className="hover:bg-slate-900/40">
                    <td className="py-2.5 px-3 font-semibold text-white">{p.username || "—"}</td>
                    <td className="py-2.5 px-3 font-mono text-cyan-300">{p.referralLink || p.id || "—"}</td>
                    <td className="py-2.5 px-3 font-mono">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          (p.binary?.position || p.preferredBinaryLeg) === "RIGHT"
                            ? "bg-amber-500/15 text-amber-300"
                            : "bg-cyan-500/15 text-cyan-300"
                        }`}
                      >
                        {p.binary?.position || p.preferredBinaryLeg || "LEFT"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono">${p.investment || 0}</td>
                    <td className="py-2.5 px-3">
                      <span className={p.active?.isActive ? "text-emerald-400 font-semibold" : "text-rose-400"}>
                        {p.active?.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Member Details Modal */}
      {selectedNode && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedNode(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#111622] border border-cyan-500/40 p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">{selectedNode.username}</h3>
                <p className="text-xs font-mono text-cyan-300">{selectedNode.id}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNode(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-[#0b0e14] border border-slate-800">
                <div className="text-slate-400 text-[10px]">Position</div>
                <div className="font-mono font-bold text-white">{selectedNode.position || "LEFT"}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#0b0e14] border border-slate-800">
                <div className="text-slate-400 text-[10px]">Status</div>
                <div className={`font-bold ${selectedNode.isActive ? "text-emerald-400" : "text-rose-400"}`}>
                  {selectedNode.isActive ? "Active ($25+)" : "Inactive"}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#0b0e14] border border-slate-800">
                <div className="text-slate-400 text-[10px]">Left / Right Vol</div>
                <div className="font-mono font-bold text-cyan-300">
                  ${selectedNode.leftVolume || 0} / ${selectedNode.rightVolume || 0}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-[#0b0e14] border border-slate-800">
                <div className="text-slate-400 text-[10px]">Matched Pairs</div>
                <div className="font-mono font-bold text-emerald-400">{selectedNode.totalPairsMatched || 0}</div>
              </div>
            </div>

            {selectedNode.account && (
              <div className="p-3 rounded-xl bg-[#0b0e14] border border-slate-800 flex items-center justify-between gap-2 text-xs font-mono">
                <span className="truncate text-slate-300">{maskWalletAddress(selectedNode.account)}</span>
                <button
                  type="button"
                  onClick={() => handleCopy(selectedNode.account, "modal-wallet", "Wallet copied!")}
                  className="text-cyan-400 hover:text-cyan-300 shrink-0 cursor-pointer"
                >
                  {copiedKey === "modal-wallet" ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const node = selectedNode;
                  setSelectedNode(null);
                  handleDrilldown(node);
                }}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                View Binary Subtree
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserBinaryGenealogy;
