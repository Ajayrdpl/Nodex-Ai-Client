import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiZap,
  FiTrendingUp,
  FiShield,
  FiCheck,
  FiArrowRight,
  FiUsers,
  FiAward,
  FiLayers,
  FiActivity,
  FiGift,
  FiMaximize2,
  FiX,
  FiClock,
} from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { LandingRouters } from "../../../constants/routes";

const OFFICIAL_SLIDES = [
  {
    id: "sub",
    title: "Lifetime Node Subscription $25",
    subtitle: "LET'S TUNED WITH AI • COMPULSORY TO ACTIVATE ID",
    image: "/plan/nodex_subscription_25.jpg",
  },
  {
    id: "lvl",
    title: "30% Total Level Income",
    subtitle: "LEVEL 1 (10%) TO LEVEL 10 (1%)",
    image: "/plan/nodex_level_income.jpg",
  },
  {
    id: "bin",
    title: "50% Binary Matching Bonus • 1:1 Matching",
    subtitle: "100 DAYS ALLOCATION • DISTRIBUTED AT 11:58 PM NIGHT",
    image: "/plan/nodex_binary_income.jpg",
  },
  {
    id: "bon",
    title: "Community Booster & Bonanza 10%",
    subtitle: "CONTINUOUS REWARDS & TIME-BOUND BONANZA",
    image: "/plan/nodex_community_bonanza.jpg",
  },
  {
    id: "loop",
    title: "Node Wonder Loop Program",
    subtitle: "72H MANDATORY ENTRY • 2 IDs JOIN -> $150 • 24H REINVEST",
    image: "/plan/nodex_node_wonder_loop.jpg",
  },
  {
    id: "nwref",
    title: "Node Wonder 5% Referral Bonus",
    subtitle: "$5.00 INSTANT UNCONDITIONAL REFERRAL INCOME",
    image: "/plan/nodex_node_wonder_referral.jpg",
  },
];

const PackageSection = () => {
  const navigate = useNavigate();
  const [activeModalImage, setActiveModalImage] = useState(null);

  return (
    <section id="packages" className="relative overflow-hidden bg-[#020817] py-20 px-4 sm:px-6 lg:px-8 text-white">
      {/* Ambient Lighting */}
      <div className="absolute top-10 left-1/3 w-96 h-96 bg-cyan-500/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 right-1/3 w-96 h-96 bg-amber-500/10 rounded-full blur-[140px] pointer-events-none" />

      <div className="relative z-10 max-w-7xl mx-auto">
        
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cyan-950/40 border border-cyan-400/25 mb-4">
            <FiZap className="text-cyan-400 text-sm" />
            <span className="text-xs font-mono font-bold tracking-[0.2em] text-cyan-300 uppercase">
              NODEXAI OFFICIAL SUBSCRIPTION PLAN • LET'S TUNED WITH AI
            </span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-black font-['Orbitron',sans-serif] tracking-tight">
            Lifetime Node Subscription{" "}
            <span className="bg-gradient-to-r from-amber-400 via-yellow-200 to-cyan-300 bg-clip-text text-transparent">
              $25 USDT
            </span>
          </h2>

          <p className="mt-4 text-slate-300 text-sm sm:text-base leading-relaxed">
            Get lifetime access to NODEXAI's high-end automated AI platform. Taking this $25 Lifetime Node Subscription is compulsory to activate your ID, unlocking 30% Level Income, 50% Binary Matching Pool (100 Days Payout), and Community Booster.
          </p>
        </div>

        {/* ── HERO SUBSCRIPTION CARD ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="relative max-w-4xl mx-auto mb-16 p-8 sm:p-10 rounded-3xl bg-gradient-to-b from-[#081836] via-[#041026] to-[#020817] border-2 border-amber-400/50 shadow-[0_0_50px_rgba(245,158,11,0.2)] overflow-hidden"
        >
          <div className="absolute -top-24 -right-24 w-72 h-72 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

          <div className="flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="space-y-4 text-center md:text-left">
              <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold bg-amber-400/20 text-amber-300 border border-amber-400/40 tracking-widest uppercase">
                COMPULSORY TO ACTIVATE ID • LIFETIME ACCESS
              </span>
              <h3 className="text-3xl sm:text-4xl font-extrabold font-['Orbitron',monospace] text-white">
                LIFE TIME NODE SUBSCRIPTION — <span className="text-amber-400">$25</span>
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 max-w-md leading-relaxed">
                Unlock your financial future with artificial intelligence. 1:1 Binary Matching Pool distributed every night at 11:58 PM for up to 100 days, plus 30% 10-level residual income!
              </p>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 pt-2">
                <div className="flex items-center gap-1.5 text-xs text-slate-300 font-mono">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span>BNB Smart Chain (BEP-20)</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-300 font-mono">
                  <span className="w-2 h-2 rounded-full bg-cyan-400" />
                  <span>Instant Activation</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-amber-300 font-mono font-bold">
                  <FiClock className="text-amber-400" />
                  <span>11:58 PM Daily Pool</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center gap-4 shrink-0">
              <div className="text-center p-6 rounded-2xl bg-[#06142e]/90 border border-amber-400/40 shadow-inner">
                <span className="text-[11px] font-mono text-slate-400 uppercase tracking-widest">Subscription Fee</span>
                <div className="text-4xl sm:text-5xl font-black font-['Orbitron',monospace] text-amber-400 mt-1">
                  $25<span className="text-sm text-slate-400 font-normal">.00</span>
                </div>
                <span className="text-[10px] text-cyan-300 font-mono mt-1 block font-bold">LIFETIME ACCESS</span>
              </div>
              <button
                onClick={() => navigate(LandingRouters.USER_REGISTER)}
                className="w-full px-6 py-3.5 rounded-xl font-bold text-xs uppercase tracking-wider text-black bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-110 shadow-[0_0_25px_rgba(245,158,11,0.4)] flex items-center justify-center gap-2 cursor-pointer transition-all duration-300 hover:scale-105 font-['Orbitron',monospace]"
              >
                <span>Activate $25 Subscription</span>
                <FiArrowRight />
              </button>
            </div>
          </div>
        </motion.div>

      </div>

      {/* ── IMAGE ZOOM MODAL ── */}
      <AnimatePresence>
        {activeModalImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveModalImage(null)}
            className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full bg-[#08152c] border border-amber-400/60 rounded-3xl overflow-hidden shadow-[0_0_60px_rgba(245,158,11,0.3)]"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#040c1a]">
                <div>
                  <h3 className="text-sm sm:text-base font-bold font-['Orbitron',sans-serif] text-white">
                    {activeModalImage.title}
                  </h3>
                  <span className="text-[10px] font-mono text-amber-300">{activeModalImage.subtitle}</span>
                </div>
                <button
                  onClick={() => setActiveModalImage(null)}
                  className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
                >
                  <FiX size={18} />
                </button>
              </div>

              <div className="p-4 sm:p-6 max-h-[75vh] overflow-auto flex items-center justify-center bg-black/40">
                <img
                  src={activeModalImage.image}
                  alt={activeModalImage.title}
                  className="max-h-[70vh] w-auto object-contain rounded-xl shadow-2xl"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default PackageSection;
