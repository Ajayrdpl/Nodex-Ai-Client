import { ethers } from "ethers";
import { Axios } from "../constants/mainContent";
import { getInjectedProvider } from "../utils/additionalFunc";

const userApi = "/user";
const adminApi = "/admin";

/**
 * Proves wallet ownership: asks the backend for a one-time message and signs it
 * in the user's wallet (free, no gas). Returns { challengeToken, signature }
 * to send along with login / register.
 */
export async function signWalletChallenge({ walletAddress, walletType, purpose = "login" }) {
  const provider = getInjectedProvider(walletType || sessionStorage.getItem("walletProviderType") || "metamask");
  if (!provider) throw new Error("Wallet not detected. Please open this site in your wallet app.");

  let challenge;
  try {
    const response = await Axios.post(`${userApi}/auth-challenge`, { walletAddress, purpose });
    challenge = response?.data?.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || "Could not start wallet verification.");
  }
  if (!challenge?.message || !challenge?.challengeToken) {
    throw new Error("Could not start wallet verification.");
  }

  let signature;
  try {
    // Standard path (MetaMask, most DApp browsers)
    const browserProvider = new ethers.BrowserProvider(provider);
    const signer = await browserProvider.getSigner();
    const signerAddress = await signer.getAddress();
    if (signerAddress.toLowerCase() !== String(walletAddress).toLowerCase()) {
      throw new Error("Please switch your wallet to the connected account and try again.");
    }
    signature = await signer.signMessage(challenge.message);
  } catch (err) {
    // User pressed "Reject" in the wallet
    if (err?.code === 4001 || err?.code === "ACTION_REJECTED" || /reject|denied|cancel/i.test(err?.message || "")) {
      throw new Error("Signature request was rejected. Please sign to log in (it is free, no gas).");
    }
    if (/switch your wallet/i.test(err?.message || "")) throw err;
    // Fallback for mobile DApp browsers (Trust Wallet / SafePal / TokenPocket)
    const hexMessage = ethers.hexlify(ethers.toUtf8Bytes(challenge.message));
    signature = await provider.request({
      method: "personal_sign",
      params: [hexMessage, walletAddress],
    });
  }
  return { challengeToken: challenge.challengeToken, signature };
}

export async function createUserApi(payload) {
  try {
    const response = await Axios.post(`${userApi}/register`, payload);
    return response?.data;
  } catch (error) {
    return error?.response?.data || { success: false, message: error.message || "Registration failed" };
  }
}

export async function loginUserApi(payload) {
  try {
    const response = await Axios.post(`${userApi}/login`, payload);
    return response?.data;
  } catch (error) {
    return error?.response?.data || { success: false, message: error.message || "Login failed" };
  }
}

export async function getUserProfileApi() {
  try {
    const response = await Axios.get(`${userApi}/profile`);
    return response?.data;
  } catch (error) {
    return error?.response?.data || { success: false, message: error.message || "Failed to fetch user profile" };
  }
}

export async function getIncomeTotal() {
  try {
    const response = await Axios.get(`${userApi}/dashboard-stats`);
    return response?.data;
  } catch (error) {
    return error?.response?.data || { success: false, message: error.message || "Failed to fetch dashboard stats" };
  }
}

export async function getTransactionHistory() {
  try {
    const response = await Axios.get(`${userApi}/get-transaction-history`);
    return response?.data;
  } catch (error) {
    return error?.response?.data || { success: false, message: error.message || "Failed to fetch transaction history" };
  }
}

export async function getIncomeHistory() {
  try {
    const response = await Axios.get(`${userApi}/get-income-history`);
    return response?.data;
  } catch (error) {
    return error?.response?.data || { success: false, message: error.message || "Failed to fetch income history" };
  }
}

export async function getSponsorByReferralApi(referralCode) {
  try {
    const response = await Axios.post(`${userApi}/get-sponsor-by-referral`, { referralCode });
    return response?.data;
  } catch (error) {
    return error?.response?.data || { success: false, message: error.message || "Failed to fetch sponsor details" };
  }
}
