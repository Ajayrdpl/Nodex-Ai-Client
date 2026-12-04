import React from "react";
import { motion } from "framer-motion";
import { FiAward, FiCheckCircle, FiShield, FiTrendingUp, FiZap, FiClock, FiActivity, FiUsers, FiDollarSign } from "react-icons/fi";

const BoosterIncome = () => {
  return (
    <section id="booster" className="relative overflow-hidden bg-[#020817] py-20 px-4 sm:px-6 lg:px-8 text-white">
      {/* Background Ambience */}
      <div className="absolute top-1/2 left-1/3 w-96 h-96 bg-cyan-500/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-0 right-1/3 w-96 h-96 bg-amber-500/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cyan-950/40 border border-amber-400/25 mb-4">
            <FiAward className="text-amber-400 text-sm" />
            <span className="text-xs font-mono font-bold tracking-[0.2em] text-amber-300 uppercase">
              COMMUNITY BOOSTER &amp; BINARY 100-DAY MATCHING
            </span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black font-['Orbitron',sans-serif] tracking-tight">
            Community Booster &amp;{" "}
            <span className="bg-gradient-to-r from-amber-400 via-yellow-200 to-cyan-300 bg-clip-text text-transparent">
              50% Binary Matching
            </span>
          </h2>

          <p className="mt-4 text-slate-300 text-sm sm:text-base leading-relaxed">
            Accelerate your network&apos;s growth with our 20% Community Booster and Bonanza rewards program, coupled with our 50% Daily Binary Matching (Low $0.12 – Highest $0.30) distributed every night at 11:58 PM for up to 100 days!
          </p>
        </div>

        {/* ── 2-COLUMN SHOWCASE: COMMUNITY BOOSTER & BINARY 100-DAYS ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
          
          {/* Card 1: Community Booster & Bonanza Program (20%) */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="p-8 sm:p-9 rounded-3xl bg-gradient-to-b from-[#091a38] via-[#051125] to-[#020817] border-2 border-amber-400/40 shadow-[0_0_40px_rgba(245,158,11,0.15)] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-6">
                <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold bg-amber-400/20 text-amber-300 border border-amber-400/40 uppercase tracking-widest">
                  20% ALLOCATION PROGRAM
                </span>
                <span className="text-amber-400 font-mono font-bold text-xs flex items-center gap-1.5">
                  <FiZap /> Continuous Rewards
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-extrabold font-['Orbitron',sans-serif] text-white mb-3">
                Community Booster & Bonanza
              </h3>

              <p className="text-sm text-slate-300 leading-relaxed mb-6">
                Boost your network's growth to unlock continuous rewards and qualify for exclusive, time-bound growth incentives and bonanza bonuses.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div className="p-4 rounded-2xl bg-[#040e21] border border-amber-400/30">
                  <div className="text-3xl font-black font-['Orbitron',monospace] text-amber-400 mb-1">
                    20%
                  </div>
                  <div className="text-xs font-bold font-['Orbitron',sans-serif] text-white">Community Booster</div>
                  <p className="text-[11px] text-slate-400 mt-1">Boost network growth to unlock continuous income.</p>
                </div>

                <div className="p-4 rounded-2xl bg-[#040e21] border border-amber-400/30">
                  <div className="text-3xl font-black font-['Orbitron',monospace] text-amber-300 mb-1">
                    🏆
                  </div>
                  <div className="text-xs font-bold font-['Orbitron',sans-serif] text-white">Bonanza Bonus</div>
                  <p className="text-[11px] text-slate-400 mt-1">Qualify for exclusive, time-bound incentives.</p>
                </div>
              </div>

              <ul className="space-y-2.5 pt-4 border-t border-slate-800">
                <li className="flex items-center gap-2 text-xs text-slate-300 font-mono">
                  <FiCheckCircle className="text-amber-400 text-sm shrink-0" />
                  <span>20% reward ($5.00) allocated from every $25 subscription</span>
                </li>
                <li className="flex items-center gap-2 text-xs text-slate-300 font-mono">
                  <FiCheckCircle className="text-amber-400 text-sm shrink-0" />
                  <span>Accelerates community scaling and leadership development</span>
                </li>
                <li className="flex items-center gap-2 text-xs text-slate-300 font-mono">
                  <FiCheckCircle className="text-amber-400 text-sm shrink-0" />
                  <span>Seasonal promotional and milestone bonanza payouts</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono text-slate-400">
              <span>Program Type</span>
              <span className="text-amber-300 font-bold">20% Community & Bonanza</span>
            </div>
          </motion.div>

          {/* Card 2: 50% Binary Matching (100 Days Payout at 11:58 PM) */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="p-8 sm:p-9 rounded-3xl bg-gradient-to-b from-[#081836] via-[#041026] to-[#020817] border-2 border-cyan-400/40 shadow-[0_0_40px_rgba(0,210,255,0.15)] flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-6">
                <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold bg-cyan-400/20 text-cyan-300 border border-cyan-400/40 uppercase tracking-widest">
                  50% DAILY MATCHING (LOW $0.12 – HIGH $0.30)
                </span>
                <span className="text-cyan-400 font-mono font-bold text-xs flex items-center gap-1.5">
                  <FiClock /> Daily 11:58 PM IST
                </span>
              </div>

              <h3 className="text-2xl sm:text-3xl font-extrabold font-['Orbitron',sans-serif] text-white mb-3">
                Binary Matching 1:1 (100 Days)
              </h3>

              <p className="text-sm text-slate-300 leading-relaxed mb-6">
                50% of that day's total qualifying subscriptions allocate to daily matching (Low $0.12 – Highest $0.30 per pair), distributed every night at 11:58 PM for up to 100 DAYS!
              </p>

              {/* Official Matching Summary Box */}
              <div className="p-4 sm:p-5 rounded-2xl bg-[#040e22] border border-cyan-400/30 mb-6">
                <span className="text-[10px] font-mono font-bold text-cyan-300 uppercase tracking-wider block mb-2">
                  DAILY BINARY MATCHING METRICS
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-mono">Matching Ratio</span>
                    <strong className="text-sm font-black font-mono text-white">1 : 1 Pair</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-mono">Allocation</span>
                    <strong className="text-sm font-black font-mono text-amber-300">50% Daily</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-mono">Lowest Payout</span>
                    <strong className="text-sm font-black font-mono text-cyan-300">$0.12</strong>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-900/60 border border-slate-800">
                    <span className="text-[10px] text-slate-400 block font-mono">Highest Payout</span>
                    <strong className="text-sm font-black font-mono text-emerald-400">$0.30</strong>
                  </div>
                </div>
                <div className="mt-3 p-2.5 rounded-xl bg-gradient-to-r from-cyan-950/70 to-blue-950/70 border border-cyan-400/40 text-center">
                  <span className="text-xs font-mono text-cyan-200">
                    50% Daily Matching Payout Range: <strong className="text-amber-400 text-sm">Low $0.12 – Highest $0.30</strong> per matched pair!
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-400/30 text-xs font-mono text-amber-200 leading-relaxed">
                <strong>🛡️ 100-Day Rule:</strong> Each matched pair receives its daily allocation for up to <strong>100 DAYS</strong> from its match date. After day 100, that pair's allocation stops.
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs font-mono text-slate-400">
              <span>Matching Ratio</span>
              <span className="text-cyan-300 font-bold">1 Left : 1 Right (100 Days Payout)</span>
            </div>
          </motion.div>

        </div>

      </div>
    </section>
  );
};

export default BoosterIncome;
