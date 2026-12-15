import Swal from "sweetalert2";

/**
 * Remembers an on-chain payment until the backend has credited it. If the page
 * closes, the network drops or the signature expires after the user has paid,
 * the next attempt finishes that payment instead of charging them again.
 */

const PREFIX = "pendingPayment:";
const storageKey = (kind, wallet) => `${PREFIX}${kind}:${String(wallet).toLowerCase()}`;

/** Clears localStorage on logout but keeps payments that are not credited yet. */
export const clearLocalStorage = () => {
  Object.keys(localStorage)
    .filter((key) => !key.startsWith(PREFIX))
    .forEach((key) => localStorage.removeItem(key));
};

export const savePendingPayment = (kind, wallet, payment) =>
  localStorage.setItem(storageKey(kind, wallet), JSON.stringify(payment));

export const clearPendingPayment = (kind, wallet) =>
  localStorage.removeItem(storageKey(kind, wallet));

const readPendingPayment = (kind, wallet) => {
  try {
    const payment = JSON.parse(localStorage.getItem(storageKey(kind, wallet)));
    return payment?.txnHash && payment?.payload ? payment : null;
  } catch {
    return null;
  }
};

/**
 * Returns the earlier payment if the user wants to finish it, or null to pay
 * normally. Throws if they close the dialog.
 */
export const askPendingPayment = async (kind, wallet) => {
  const payment = readPendingPayment(kind, wallet);
  if (!payment) return null;

  const result = await Swal.fire({
    icon: "info",
    title: "Unfinished payment found",
    text: `You already sent a payment (${payment.txnHash.slice(0, 14)}...) that is not activated yet. Finish it without paying again?`,
    showCancelButton: true,
    showDenyButton: true,
    confirmButtonText: "Finish it",
    denyButtonText: "Make a new payment",
    confirmButtonColor: "#10B981",
    allowOutsideClick: false,
    // Keep the dialog above the full-page loader shown during payment
    didOpen: (popup) => {
      popup.parentElement.style.zIndex = "2147483647";
    },
  });
  if (result.isConfirmed) return payment;
  if (result.isDenied) return null;
  throw new Error("Payment cancelled.");
};

/**
 * Clears the saved payment once the backend has settled it.
 * Returns true if this payment had already been used before.
 */
export const settlePendingPayment = (kind, wallet, response) => {
  const isAlreadyUsed = !response?.success && /already been used/i.test(response?.message || "");
  if (response?.success || isAlreadyUsed) clearPendingPayment(kind, wallet);
  return isAlreadyUsed;
};
