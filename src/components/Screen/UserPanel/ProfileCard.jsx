import { useState } from "react";
import { useSelector } from "react-redux";
import {
  maskEmailAddress,
  maskWalletAddress,
  shareReferralCode,
} from "../../../utils/additionalFunc";
import { toast } from "react-toastify";
import { MdOutlineShare } from "react-icons/md";
import { TbCopyCheck, TbCopy } from "react-icons/tb";

const ProfileCard = ({ user: propUser }) => {
  const reduxUser = useSelector((state) => state?.isLoggedUser?.data);
  const user = propUser || reduxUser || {};

  const [copiedText1, setCopiedText1] = useState(null);
  const isActiveId = Boolean(
    user?.active?.isActive ?? (Number(user?.investment || user?.activeInvestment || 0) >= 25)
  );
  const location = window.location.origin;
  const userRefId = user?.referralLink || user?.id || user?.username || reduxUser?.referralLink || reduxUser?.id || reduxUser?.username || "";
  const leftReferCode = userRefId ? `${location}/register?referral=${encodeURIComponent(userRefId)}&position=LEFT` : "";
  const rightReferCode = userRefId ? `${location}/register?referral=${encodeURIComponent(userRefId)}&position=RIGHT` : "";
  const referCode = leftReferCode;
  const handleCopy = (text, key = "LEFT") => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedText1(key);
        if (!isActiveId) {
          toast.warning(`${key === "RIGHT" ? "Right" : "Left"} link copied, but ID is inactive! First activate ID ($25), then this link will work.`);
        } else {
          toast.success(`${key === "RIGHT" ? "Right" : "Left"} referral link copied!`);
        }
        setTimeout(() => setCopiedText1(null), 2000);
      })
      .catch((err) => {
        console.error("Failed to copy text: ", err);
      });
  };

  return (
    <div className="card hero-glass mt-10 border border-slate-800 rounded-3xl p-6 flex flex-col items-center h-full bg-slate-900/60 shadow-xl backdrop-blur-md">
      <img
        src={
          user?.picture || "https://api.dicebear.com/8.x/lorelei/svg?seed=NodexAiTrader"
        }
        alt="User Avatar"
        className="w-24 h-24 rounded-full border-4 border-cyan-500/50 -mt-16 shadow-xl shadow-cyan-500/20 bg-slate-950 object-cover"
      />
      <h3 className="text-xl font-black text-white mt-4 font-mono">{user?.id || "VLT000001"}</h3>
      <h4 className="text-base font-bold text-cyan-400 mb-1 capitalize">
        {user?.username || "NODEXAI Trader"}
      </h4>
      <p className="text-xs text-slate-400">Personal Trader Account</p>

      <hr className="w-full border-slate-800 my-4" />

      <div className="w-full space-y-3 text-xs">
        <div className="flex justify-between items-center">
          <span className="text-slate-400">Sponsored By:</span>
          <span className="font-mono font-bold text-white uppercase">
            {user?.sponsor?.id || user?.referral || "Direct System"}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-slate-400">Email:</span>
          <span className="font-mono font-semibold text-slate-200">
            {user?.email ? maskEmailAddress(user.email) : "N/A"}
          </span>
        </div>
        {user?.mobile && (
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Mobile:</span>
            <span className="font-mono font-semibold text-slate-200">
              {user.mobile}
            </span>
          </div>
        )}
        <div className="flex justify-between items-center">
          <span className="text-slate-400">Wallet Address:</span>
          <span className="font-mono font-semibold text-cyan-300">
            {user?.account ? maskWalletAddress(user.account) : "Not Connected"}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-slate-400">Account Status:</span>
          {isActiveId ? (
            <span className="font-bold px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/40">
              Active Trader
            </span>
          ) : (
            <span className="font-bold px-2 py-0.5 rounded-full text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40">
              Inactive (Activation Required)
            </span>
          )}
        </div>
      </div>

      <hr className="w-full border-slate-800 my-4" />

      {/* Two Referral Links (Left & Right) - Shown to ALL users; throws inactive error until $25 ID activation */}
      {referCode && (
        <div className={`w-full rounded-2xl border p-4 space-y-3 ${isActiveId ? "border-green-500/50 bg-green-500/10" : "border-amber-500/50 bg-amber-500/10"}`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <i className={`fa-solid fa-arrow-trend-up ${isActiveId ? "text-green-400" : "text-amber-400"}`}></i>
              <p className={`text-sm font-bold ${isActiveId ? "text-green-400" : "text-amber-300"}`}>
                Left &amp; Right Referral Links
              </p>
            </div>
            {!isActiveId && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
                Inactive Until $25 Activation
              </span>
            )}
          </div>
          {!isActiveId && (
            <p className="text-[11px] text-amber-200/90 leading-relaxed bg-slate-950/50 px-3 py-2 rounded-xl border border-amber-500/30">
              First activate your ID ($25), then these referral links will work. Sharing while inactive will throw an inactive sponsor error.
            </p>
          )}
          {[
            { label: "LEFT", url: leftReferCode },
            { label: "RIGHT", url: rightReferCode },
          ].map((item) => (
            <div key={item.label} className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
                {item.label} Side Link
              </span>
              <div className="relative w-full flex gap-1.5">
                <input
                  type="text"
                  readOnly
                  value={item.url}
                  disabled
                  className="w-full bg-slate-950/60 border border-green-500/30 rounded-xl py-2 px-3 text-green-300 text-xs font-mono pointer-events-none truncate"
                />
                <button
                  onClick={() => handleCopy(item.url, item.label)}
                  className="w-9 h-9 flex items-center justify-center rounded-xl bg-green-500/20 text-green-400 hover:bg-green-500/40 transition border border-green-500/40 shrink-0 cursor-pointer"
                  title={`Copy ${item.label} Link`}
                >
                  {copiedText1 === item.label ? <TbCopyCheck size={16} /> : <TbCopy size={16} />}
                </button>
                <button
                  onClick={() => shareReferralCode(item.url)}
                  className="w-9 h-9 flex items-center justify-center rounded-xl bg-green-500/20 text-green-400 hover:bg-green-500/40 transition border border-green-500/40 shrink-0 cursor-pointer"
                  title={`Share ${item.label} Link`}
                >
                  <MdOutlineShare size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProfileCard;