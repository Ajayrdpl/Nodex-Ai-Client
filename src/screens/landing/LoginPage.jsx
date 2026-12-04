import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import Swal from "sweetalert2";
import { useState } from "react";
import { MainContent } from "../../constants/mainContent";
import {
  AuthenticatedUserRouters,
  LandingRouters,
} from "../../constants/routes";
import { loginUser } from "../../redux/slices/authSlice";
import { getWalletAddress } from "../../utils/additionalFunc";
import { setLoading } from "../../redux/slices/loadingSlice";
import { loginUserApi } from "../../api/auth.api";
import WalletOptionModal from "../../components/Screen/Landing/WalletOptionModal";
import { toast } from "react-toastify";
import { Wallet, ShieldCheck, ArrowRight, Mail, Lock, Eye, EyeOff } from "lucide-react";
import { validateWalletAddress } from "../../utils/inputValidator";

const LoginPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [showWalletModal, setShowWalletModal] = useState(false);
  const [loginMode, setLoginMode] = useState("MANUAL"); // "MANUAL" | "WALLET"
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [manualWalletAddress, setManualWalletAddress] = useState("");

  const getWalletAddressConnect = async (type) => {
    try {
      dispatch(setLoading(true));
      const response = await getWalletAddress(type);
      handleLogin(response);
    } catch (error) {
      console.log(error);
      Swal.fire({
        icon: "error",
        title: "Wallet Connect Failed",
        text:
          error?.response?.data?.message ||
          error.message ||
          "Something went wrong",
      });
      dispatch(setLoading(false));
    }
  };

  const handleLogin = async (payloadOrAddress) => {
    const payload =
      typeof payloadOrAddress === "string"
        ? { walletAddress: payloadOrAddress }
        : payloadOrAddress;

    try {
      dispatch(setLoading(true));
      const response = await loginUserApi(payload);
      if (response?.success) {
        await dispatch(
          loginUser({
            token: response?.token,
            userId: response?.data?._id,
            role: response?.data?.role,
            data: response?.data,
          })
        );
        Swal.fire({
          icon: "success",
          title: "Login Success",
          text: "You have logged in successfully to NODEXAI",
          timer: 2000,
        }).then(() => {
          navigate(AuthenticatedUserRouters.DASHBOARD);
        });
      } else {
        toast.error(response?.message || "Invalid credentials or login failed");
      }
    } catch (error) {
      console.log(error);
      Swal.fire({
        icon: "error",
        title: "Login Failed",
        text:
          error?.response?.data?.message ||
          error.message ||
          "Something went wrong",
        timer: 3000,
      });
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!identifier.trim()) {
      toast.error("Please enter your Email, Username, or User ID");
      return;
    }
    if (!password) {
      toast.error("Please enter your password");
      return;
    }
    handleLogin({ email: identifier.trim(), password });
  };

  const handleManualWalletSubmit = (e) => {
    e.preventDefault();
    const cleaned = manualWalletAddress.trim();
    if (!cleaned) {
      toast.error("Please enter a wallet address");
      return;
    }
    const err = validateWalletAddress(cleaned);
    if (err) {
      toast.error(err);
      return;
    }
    handleLogin({ walletAddress: cleaned });
  };

  return (
    <>
      <WalletOptionModal
        hide={() => setShowWalletModal(false)}
        connectWallet={(wallet) => getWalletAddressConnect(wallet)}
        show={showWalletModal}
      />
      <div
        className="text-ecru pt-24 pb-12 min-h-screen flex items-center justify-center p-4 relative overflow-hidden"
        style={{ background: "#020817" }}
      >
        <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: "url(/bg.jpg)", backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat", opacity: 0.15 }} />
        <div className="absolute inset-0 pointer-events-none" style={{ background: "linear-gradient(180deg, rgba(2,8,23,0.85) 0%, rgba(2,8,23,0.5) 50%, rgba(2,8,23,0.95) 100%)" }} />

        {/* Ambient Backlight Glows */}
        <div className="absolute top-1/3 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-[140px] pointer-events-none" />
        <div className="absolute bottom-1/3 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-[140px] pointer-events-none" />

        <div className="relative z-10 w-full max-w-md hero-glass rounded-3xl p-8 shadow-2xl border border-cyan-500/20 text-center space-y-6 backdrop-blur-xl bg-[#030d1d]/80">
          {/* Logo */}
          <div className="flex flex-col items-center justify-center mb-4">
            <Link to={LandingRouters.DASHBOARD} className="group">
              <div className="relative">
                <div className="absolute -inset-1.5 bg-gradient-to-r from-cyan-500 via-amber-400 to-cyan-500 rounded-2xl blur-md opacity-60 group-hover:opacity-100 transition duration-300" />
                <img
                  src="/NodexAI.jpeg"
                  alt="NODEXAI"
                  className="relative h-24 sm:h-28 w-auto max-w-[280px] rounded-xl object-contain border border-cyan-400/40 shadow-[0_0_25px_rgba(0,210,255,0.35)] group-hover:scale-105 transition-transform duration-300"
                />
              </div>
            </Link>
            <div className="flex items-center gap-2 text-[10px] font-mono font-bold tracking-widest text-slate-400 mt-4 uppercase">
              <span className="text-amber-400">BNB SMART CHAIN</span>
              <span>•</span>
              <span className="text-cyan-400">USDT (BEP-20)</span>
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-['Orbitron',monospace] tracking-wider">
              Welcome Back
            </h1>
            <p className="text-slate-400 text-xs sm:text-sm">
              Sign in with Email &amp; Password or connect your DApp / Wallet address
            </p>
          </div>

          {/* Login Mode Switcher */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#06142a]/90 border border-cyan-500/20">
            <button
              type="button"
              onClick={() => setLoginMode("MANUAL")}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                loginMode === "MANUAL"
                  ? "bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email &amp; Password</span>
            </button>
            <button
              type="button"
              onClick={() => setLoginMode("WALLET")}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                loginMode === "WALLET"
                  ? "bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>DApp / Wallet</span>
            </button>
          </div>

          {/* Mode 1: Manual Email + Password Login */}
          {loginMode === "MANUAL" ? (
            <form onSubmit={handleManualSubmit} className="space-y-4 text-left pt-1">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Email / Username / User ID</span>
                </label>
                <input
                  type="text"
                  placeholder="Enter email, username or VLT ID"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#06142a]/85 border border-cyan-500/25 text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Password</span>
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-4 py-3 pr-10 rounded-xl bg-[#06142a]/85 border border-cyan-500/25 text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-300 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full cursor-pointer rounded-xl flex items-center justify-center gap-2 py-3.5 font-bold text-sm tracking-wider uppercase transition-all duration-300 hover:scale-[1.02] active:scale-95 shadow-[0_0_25px_rgba(0,210,255,0.3)] bg-gradient-to-r from-cyan-500 via-blue-600 to-cyan-400 text-white font-['Orbitron',monospace]"
              >
                <span>Log In</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setShowWalletModal(true)}
                  className="text-xs text-amber-300 hover:text-amber-200 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>Or Quick Connect DApp Wallet</span>
                </button>
              </div>
            </form>
          ) : (
            /* Mode 2: DApp Connect OR Manual/Dummy Wallet Address */
            <div className="space-y-4 pt-1">
              <button
                type="button"
                onClick={() => setShowWalletModal(true)}
                className="w-full cursor-pointer rounded-xl flex items-center justify-center gap-3 py-3.5 font-bold text-sm tracking-wider uppercase transition-all duration-300 hover:scale-[1.02] active:scale-95 shadow-[0_0_25px_rgba(0,210,255,0.3)] bg-gradient-to-r from-cyan-500 via-blue-600 to-cyan-400 text-white font-['Orbitron',monospace]"
              >
                <Wallet className="w-5 h-5 text-white" />
                <span>Connect DApp Wallet</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <span className="flex-1 h-px bg-slate-800" />
                <span>OR MANUAL / DUMMY WALLET ADDRESS</span>
                <span className="flex-1 h-px bg-slate-800" />
              </div>

              <form onSubmit={handleManualWalletSubmit} className="space-y-2.5 text-left">
                <input
                  type="text"
                  placeholder="Paste 0x... registered / dummy wallet address"
                  value={manualWalletAddress}
                  onChange={(e) => setManualWalletAddress(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#06142a]/85 border border-amber-500/30 text-amber-200 font-mono text-xs placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs uppercase tracking-wider cursor-pointer transition"
                >
                  Log In With Wallet Address
                </button>
              </form>

              <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Supports MetaMask, SafePal, TrustWallet &amp; registered 0x addresses</span>
              </p>
            </div>
          )}

          {/* Sign Up Link */}
          <div className="text-xs pt-4 border-t border-cyan-500/15">
            <p className="text-slate-400">
              New to NODEXAI?{" "}
              <Link
                to={LandingRouters.USER_REGISTER}
                className="font-bold text-cyan-400 hover:text-cyan-300 transition-colors ml-1"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default LoginPage;
