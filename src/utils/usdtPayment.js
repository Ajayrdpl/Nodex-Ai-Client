import { ethers } from "ethers";
import { toast } from "react-toastify";
import { resolveInvestmentPaymentConfig } from "../api/user.api";
import { isUserRejection, signWalletAction } from "../api/walletSignature.api";
import { getInjectedProvider } from "./additionalFunc";
import {
  askPendingPayment,
  clearPendingPayment,
  savePendingPayment,
  settlePendingPayment,
} from "./pendingPayment";

const USDT_ABI = [
  "function transfer(address to, uint256 amount) returns (bool)",
  "function balanceOf(address account) view returns (uint256)",
];
const USDT_DECIMALS = 18; // USDT on BNB Smart Chain
const BSC_CHAIN_ID = 56;
const BSC_NETWORK = {
  chainId: "0x38",
  chainName: "Binance Smart Chain",
  nativeCurrency: { name: "BNB", symbol: "BNB", decimals: 18 },
  rpcUrls: ["https://bsc-dataseed1.binance.org/"],
  blockExplorerUrls: ["https://bscscan.com/"],
};
// The server accepts a payment after this many confirmations
const CONFIRMATIONS = 3;

async function connectBscWallet() {
  const provider = getInjectedProvider(sessionStorage.getItem("walletProviderType") || "metamask");
  if (!provider) throw new Error("Wallet not detected. Please unlock your wallet and refresh the page.");

  const accounts = await provider.request({ method: "eth_requestAccounts" });
  if (!accounts?.length) throw new Error("No accounts found. Please unlock your wallet.");

  try {
    await provider.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: BSC_NETWORK.chainId }],
    });
  } catch (error) {
    if (error.code === 4902 || error.data?.originalError?.code === 4902) {
      await provider.request({ method: "wallet_addEthereumChain", params: [BSC_NETWORK] });
    }
    // Any other failure is caught by the network check below
  }
  if (Number(await provider.request({ method: "eth_chainId" })) !== BSC_CHAIN_ID) {
    throw new Error("Please switch your wallet to BNB Smart Chain and try again.");
  }
  return new ethers.BrowserProvider(provider).getSigner();
}

async function assertBalance(usdt, wallet, units) {
  let balance;
  try {
    balance = await usdt.balanceOf(wallet);
  } catch {
    return; // Balance could not be read; the wallet itself blocks an unfunded transfer
  }
  if (balance < units) {
    const format = (value) => Number(ethers.formatUnits(value, USDT_DECIMALS)).toFixed(2);
    throw new Error(`Insufficient USDT balance in your wallet. (Balance: ${format(balance)} USDT, Required: ${format(units)} USDT)`);
  }
}

/** Waits for the payment and returns its final hash (it changes if the user speeds it up). */
async function waitForPayment(tx, kind, wallet) {
  try {
    await tx.wait(CONFIRMATIONS);
    return tx.hash;
  } catch (error) {
    const isSpedUp = error?.code === "TRANSACTION_REPLACED" && !error.cancelled;
    if (isSpedUp && error.receipt?.status !== 0) return error.replacement.hash;

    if (error?.code === "TRANSACTION_REPLACED" || error?.code === "CALL_EXCEPTION") {
      // No USDT moved, so there is nothing to finish later
      clearPendingPayment(kind, wallet);
      throw new Error("The payment was cancelled or failed on the blockchain. No USDT was charged.");
    }
    // Only the status check failed; the server checks the blockchain itself
    return tx.hash;
  }
}

/**
 * One flow for every on-chain investment:
 * connect -> sign (one-time nonce) -> pay USDT -> submit for server verification.
 *
 * Nothing is paid until the registered wallet has signed. A payment is
 * remembered until the server has credited it, so a retry never pays twice.
 *
 * @param {object}   p
 * @param {string}   p.kind     key for the saved payment
 * @param {string}   p.action   signed action name known by the server
 * @param {number}   p.amount   USDT to pay
 * @param {object}   p.payload  request details covered by the signature
 * @param {Function} p.submit   (request, proof) => API response
 * @returns {Promise<{response: object, txnHash: string, payload: object}>}
 */
export async function payWithUsdt({ kind, action, amount, payload, submit }) {
  const signer = await connectBscWallet();
  const wallet = signer.address;
  const { recipientAddress, usdtAddress } = await resolveInvestmentPaymentConfig();
  const usdt = new ethers.Contract(usdtAddress, USDT_ABI, signer);
  const units = ethers.parseUnits(String(amount), USDT_DECIMALS);

  const pending = await askPendingPayment(kind, wallet);
  if (!pending) await assertBalance(usdt, wallet, units);

  // An unfinished payment must be submitted with its original details
  const request = pending?.payload || payload;
  const proof = await signWalletAction(action, request);

  let txnHash = pending?.txnHash;
  if (!txnHash) {
    toast.info("Please confirm the USDT payment in your wallet...");
    const tx = await usdt.transfer(recipientAddress, units).catch((error) => {
      throw isUserRejection(error) ? new Error("Payment was rejected in your wallet. Nothing was charged.") : error;
    });
    savePendingPayment(kind, wallet, { txnHash: tx.hash, payload: request });

    toast.info("Waiting for blockchain confirmation...");
    txnHash = await waitForPayment(tx, kind, wallet);
    savePendingPayment(kind, wallet, { txnHash, payload: request });
  }

  const response = await submit({ ...request, txnHash }, proof);
  const isAlreadyUsed = settlePendingPayment(kind, wallet, response);
  if (isAlreadyUsed) {
    throw new Error("This payment was already submitted earlier. Please check your investment history.");
  }
  if (!response?.success) {
    throw new Error(
      `${response?.message || "Could not record your payment."} Your payment is saved: try again to finish it without paying twice. Hash: ${txnHash}`
    );
  }
  return { response, txnHash, payload: request };
}
