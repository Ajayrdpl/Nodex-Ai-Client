import { ethers } from "ethers";
import { toast } from "react-toastify";
import { Axios } from "../constants/mainContent";
import { getInjectedProvider } from "../utils/additionalFunc";

export const isUserRejection = (err) =>
  err?.code === 4001 ||
  err?.code === "ACTION_REJECTED" ||
  /reject|denied|cancel/i.test(err?.message || "");

const shortAddress = (address) => `${address.slice(0, 6)}...${address.slice(-4)}`;

/** Asks the wallet to sign a message with exactly this address (free, no gas). */
export async function signMessageWithWallet({ message, walletAddress, walletType }) {
  const provider = getInjectedProvider(
    walletType || sessionStorage.getItem("walletProviderType") || "metamask"
  );
  if (!provider) throw new Error("Wallet not detected. Please open this site in your wallet app.");

  let signer;
  try {
    signer = await new ethers.BrowserProvider(provider).getSigner();
  } catch (err) {
    if (isUserRejection(err)) throw new Error("Wallet connection was rejected.");
    // Some mobile DApp browsers do not support this path; personal_sign is used below
  }

  if (signer && signer.address.toLowerCase() !== walletAddress.toLowerCase()) {
    throw new Error(
      `Please switch your wallet to your registered address ${shortAddress(walletAddress)} and try again.`
    );
  }

  try {
    if (signer) return await signer.signMessage(message);
  } catch (err) {
    if (isUserRejection(err)) {
      throw new Error("Signature request was rejected. Please sign to continue (it is free, no gas).");
    }
  }

  // Fallback for mobile DApp browsers (Trust Wallet / SafePal / TokenPocket)
  try {
    return await provider.request({
      method: "personal_sign",
      params: [ethers.hexlify(ethers.toUtf8Bytes(message)), walletAddress],
    });
  } catch (err) {
    throw new Error(
      isUserRejection(err)
        ? "Signature request was rejected. Please sign to continue (it is free, no gas)."
        : err?.message || "Your wallet could not sign the message."
    );
  }
}

/**
 * Gets a one-time message for this exact action + payload and signs it with the
 * registered wallet. Send the returned proof together with the SAME payload.
 */
export async function signWalletAction(action, payload = {}) {
  // The password is never needed for signing
  const { password: _password, ...signedPayload } = payload;

  let challenge;
  try {
    const response = await Axios.post("/user/action-challenge", { action, payload: signedPayload });
    challenge = response?.data?.data;
  } catch (error) {
    throw new Error(error?.response?.data?.message || "Could not start wallet verification.");
  }
  if (!challenge?.message || !challenge?.challengeToken) {
    throw new Error("Could not start wallet verification.");
  }

  toast.info("Please sign the verification message in your wallet (free, no gas).");
  const signature = await signMessageWithWallet({
    message: challenge.message,
    walletAddress: challenge.walletAddress,
  });
  return { challengeToken: challenge.challengeToken, signature };
}

/**
 * Signs and sends a money request. Sent once only: the nonce is single-use, so
 * a failed request needs a new signature and can never run twice.
 */
export async function signedPost(url, payload = {}, action) {
  const proof = await signWalletAction(action, payload);
  try {
    const response = await Axios.post(url, { ...payload, ...proof });
    return response?.data;
  } catch (error) {
    if (error?.response?.data?.message) error.message = error.response.data.message;
    throw error;
  }
}
