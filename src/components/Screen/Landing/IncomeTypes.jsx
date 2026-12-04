import React from "react";
import { motion } from "framer-motion";
import { FiTrendingUp, FiZap, FiLayers, FiAward, FiGlobe, FiCheck, FiClock, FiActivity } from "react-icons/fi";

const INCOME_STREAMS = [
  {
    key: "level",
    num: "01",
    title: "Level Income (30% Total)",
    tag: "10 Generations Residual",
    highlight: "30%",
    highlightLabel: "$7.50 Across 10 Levels",
    desc: "Earn multi-tier income across 10 generations (30% Total = $7.50 per $25 subscription). All 10 generations open with zero prerequisites.",
    color: "#00D2FF",
    icon: <FiLayers className="w-6 h-6" />,
    points: [
      "Level 1: 10% ($2.50) | Level 2: 5% ($1.25)",
      "Level 3: 3% ($0.75)",
      "Level 4 to 8: 2% ($0.50 each level)",
      "Level 9 to 10: 1% ($0.25 each level)",
      "Total 30% allocated across all 10 generations",
    ],
  },
  {
    key: "binary",
    num: "02",
    title: "Binary Income (50% Daily Matching)",
    tag: "Low $0.12 – High $0.30 • 100 Days",
    highlight: "50%",
    highlightLabel: "Daily Matching at 11:58 PM",
    desc: "50% of today's total subscription volume goes into daily binary matching, distributed every night at 11:58 PM IST (Low $0.12 – Highest $0.30) for up to 100 days per matched pair.",
    color: "#10b981",
    icon: <FiActivity className="w-6 h-6" />,
    points: [
      "1:1 Pair Matching (Strong Leg vs Weak Leg volume)",
      "Daily Payout Range: Low $0.12 – Highest $0.30 per pair",
      "50% of daily total subscriptions allocated to matching",
      "Each matched pair receives daily dividend for up to 100 Days",
      "Unmatched stronger leg volume carries forward",
    ],
  },
  {
    key: "community",
    num: "03",
    title: "Community Booster & Bonanza",
    tag: "20% Growth Program",
    highlight: "20%",
    highlightLabel: "Continuous Rewards + Bonanza",
    desc: "Accelerate your community's growth and maximize your earnings with our 20% Community Booster and Bonanza rewards program.",
    color: "#fbbf24",
    icon: <FiAward className="w-6 h-6" />,
    points: [
      "20% ($5.00) Community Booster Continuous Rewards",
      "Exclusive Time-Bound Growth Incentives & Bonanza",
      "Accelerates network expansion and team milestones",
      "Automated global promotional incentives",
    ],
  },
  {
    key: "node-wonder",
    num: "04",
    title: "Node Wonder Loop & Referral",
    tag: "$150 Payout • Global 2-ID Loop",
    highlight: "$150",
    highlightLabel: "$150 Payout / $100 Entry",
    desc: "Simple global loop program: whenever any 2 new IDs join after your position, you receive $150 payout. Plus 5% ($5.00) unconditional direct sponsor bonus with zero requirements.",
    color: "#a855f7",
    icon: <FiZap className="w-6 h-6" />,
    points: [
      "$100 Node Wonder Loop Global Entry",
      "$150.00 Payout when 2 new IDs join globally",
      "Simple sequential global line (2 IDs = $150 cycle payout)",
      "5% ($5.00) unconditional direct referral bonus",
      "Unlimited re-entries and continuous cycling",
    ],
  },
];

const IncomeTypes = () => {
  return (
    <section id="income" className="relative overflow-hidden bg-[#020817] py-20 px-4 sm:px-6 lg:px-8 text-white">
      {/* Background Lighting */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cyan-950/40 border border-cyan-400/25 mb-4">
            <FiZap className="text-cyan-400 text-sm" />
            <span className="text-xs font-mono font-bold tracking-[0.2em] text-cyan-300 uppercase">
              NODEXAI OFFICIAL REVENUE STREAMS
            </span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black font-['Orbitron',sans-serif] tracking-tight">
            100% Distributed{" "}
            <span className="bg-gradient-to-r from-amber-400 via-yellow-200 to-cyan-300 bg-clip-text text-transparent">
              Income Architecture
            </span>
          </h2>

          <p className="mt-4 text-slate-300 text-sm sm:text-base leading-relaxed">
            Every $25 Lifetime Node Subscription in NODEXAI is transparently distributed: 30% Level Income, 50% Daily Binary Matching (100 Days Payout at 11:58 PM), and 20% Community Booster &amp; Bonanza!
          </p>
        </div>

        {/* Incomes Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {INCOME_STREAMS.map((stream, idx) => (
            <motion.div
              key={stream.key}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
              className="p-7 rounded-3xl bg-gradient-to-b from-[#071630]/90 to-[#030d1f]/95 border border-slate-800 hover:border-amber-400/50 backdrop-blur-xl shadow-xl transition-all duration-300 hover:-translate-y-1.5 flex flex-col justify-between group"
            >
              <div>
                {/* Top Badge & Number */}
                <div className="flex items-center justify-between mb-5">
                  <span
                    className="w-10 h-10 rounded-2xl flex items-center justify-center font-bold border transition-transform group-hover:scale-110"
                    style={{
                      backgroundColor: `${stream.color}15`,
                      borderColor: `${stream.color}40`,
                      color: stream.color,
                      boxShadow: `0 0 15px ${stream.color}20`,
                    }}
                  >
                    {stream.icon}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-slate-300">
                      {stream.tag}
                    </span>
                    <span className="font-['Orbitron',monospace] font-black text-slate-600 text-base">
                      {stream.num}
                    </span>
                  </div>
                </div>

                {/* Stream Title */}
                <h3 className="text-lg font-bold font-['Orbitron',sans-serif] text-white mb-2">
                  {stream.title}
                </h3>

                {/* Highlight */}
                <div className="my-3 flex items-baseline gap-2">
                  <span
                    className="text-3xl font-black font-['Orbitron',monospace]"
                    style={{ color: stream.color }}
                  >
                    {stream.highlight}
                  </span>
                  <span className="text-xs font-mono text-slate-400 font-semibold">
                    {stream.highlightLabel}
                  </span>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed mb-5">
                  {stream.desc}
                </p>

                {/* Bullet Points */}
                <ul className="space-y-2 pt-4 border-t border-slate-800">
                  {stream.points.map((pt, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-300 font-mono">
                      <FiCheck
                        className="mt-0.5 text-xs shrink-0"
                        style={{ color: stream.color }}
                      />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Card Footer */}
              <div className="mt-6 pt-4 border-t border-slate-800 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-500">Automated Protocol</span>
                <span className="text-amber-400 font-bold">BNB Smart Chain</span>
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
};

export default IncomeTypes;
