import { Axios } from "../constants/mainContent";
import { signMessageWithWallet } from "./walletSignature.api";

const userApi = "/user";
const adminApi = "/admin";

/**
 * Proves wallet ownership: asks the backend for a one-time message and signs it
 * in the user's wallet (free, no gas). Returns { challengeToken, signature }
 * to send along with login / register.
 */
export async function signWalletChallenge({ walletAddress, walletType, purpose = "login" }) {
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

  const signature = await signMessageWithWallet({ message: challenge.message, walletAddress, walletType });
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
