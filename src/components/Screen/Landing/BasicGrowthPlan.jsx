import { TrendingUp, Calendar, DollarSign, Target } from "lucide-react";

export default function BasicGrowthPlan() {
  const rows = [
    { investment: "$25 USDT", allocation: "30% (10 Levels)", duration: "Lifetime", total: "50% Binary + 20% Booster", badge: "Lifetime Node" },
    { investment: "$100 USDT", allocation: "5% Direct Ref", duration: "Loop Cycle", total: "$150 Cycle Payout", badge: "Node Wonder Loop" },
  ];

  return (
    <div className="relative min-h-screen bg-transparent text-white flex items-center justify-center px-6 py-20">
      {/* Background Glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-blue-500/10 rounded-full blur-3xl"></div>
      
      <div className="relative w-full max-w-6xl">
        {/* Header Section */}
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-blue-500/10 to-blue-400/10 border border-blue-400/30 text-sm text-blue-300 mb-6">
            <TrendingUp size={16} />
            <span>Official Programs</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-bold mb-4">
            <span className="bg-gradient-to-r from-primary-blue via-neutral-white to-accent-purple bg-clip-text text-transparent">
              NODEXAI Package Plan
            </span>
          </h1>
          <p className="text-gray-300 text-lg">100% Community-Distributed Architecture</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12">
          <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-900/30 to-black/30 border border-blue-500/30 backdrop-blur-xl">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <Calendar className="text-blue-400" size={20} />
              </div>
              <span className="text-sm text-gray-400">Binary Duration</span>
            </div>
            <p className="text-2xl font-bold text-white">Up to 100 Days</p>
          </div>
          <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-900/30 to-black/30 border border-blue-500/30 backdrop-blur-xl">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <DollarSign className="text-blue-400" size={20} />
              </div>
              <span className="text-sm text-gray-400">ID Activation</span>
            </div>
            <p className="text-2xl font-bold text-white">$25 USDT</p>
          </div>
          <div className="p-6 rounded-2xl bg-gradient-to-br from-blue-900/30 to-black/30 border border-blue-500/30 backdrop-blur-xl">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-lg bg-blue-500/20">
                <Target className="text-blue-400" size={20} />
              </div>
              <span className="text-sm text-gray-400">Distribution</span>
            </div>
            <p className="text-2xl font-bold text-white">100% On-Chain</p>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-3xl border border-blue-500/30 bg-gradient-to-br from-blue-900/20 to-black/40 backdrop-blur-2xl overflow-hidden shadow-2xl">
          {/* Header */}
          <div className="grid grid-cols-5 bg-gradient-to-r from-blue-600/20 to-blue-600/20 border-b border-blue-400/30">
            <div className="p-6 font-bold text-blue-200">Program</div>
            <div className="p-6 font-bold text-blue-200">Entry Cost</div>
            <div className="p-6 text-center font-bold text-blue-200">Level / Referral</div>
            <div className="p-6 text-center font-bold text-blue-200">Cycle</div>
            <div className="p-6 text-right font-bold text-blue-200">Matching &amp; Rewards</div>
          </div>

          {/* Rows */}
          {rows.map((row, i) => (
            <div
              key={i}
              className="grid grid-cols-5 border-t border-blue-400/10 hover:bg-gradient-to-r hover:from-blue-500/10 hover:to-blue-500/10 transition-all duration-300 group"
            >
              <div className="p-6 flex items-center">
                <span className="px-3 py-1 rounded-full bg-gradient-to-r from-blue-600 to-blue-600 text-white text-xs font-bold">
                  {row.badge}
                </span>
              </div>
              <div className="p-6 flex items-center text-gray-200 font-medium">
                {row.investment}
              </div>
              <div className="p-6 flex items-center justify-center">
                <span className="px-4 py-2 rounded-lg bg-blue-500/20 text-blue-300 font-bold border border-blue-500/30">
                  {row.allocation}
                </span>
              </div>
              <div className="p-6 flex items-center justify-center text-gray-300">
                {row.duration}
              </div>
              <div className="p-6 flex items-center justify-end">
                <span className="px-4 py-2 rounded-lg bg-blue-500/20 text-blue-300 font-bold text-sm border border-blue-500/30 group-hover:scale-105 transition-transform">
                  {row.total}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Footer Note */}
        <div className="mt-8 p-6 rounded-2xl bg-gradient-to-r from-blue-900/20 to-blue-900/20 border border-blue-500/30 backdrop-blur-xl">
          <p className="text-sm text-gray-300 text-center">
            <span className="font-semibold text-white">Note:</span> Every $25 subscription is distributed 100% across Level Income (30%), Binary Matching (50% • Low $0.12 – High $0.30), and Community Booster &amp; Bonanza (20%).
          </p>
        </div>
      </div>
    </div>
  );
}
