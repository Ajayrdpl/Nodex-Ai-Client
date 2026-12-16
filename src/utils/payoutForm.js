import Swal from "sweetalert2";
import { toast } from "react-toastify";
import { approveWithdrawal } from "../api/admin.api";

const HTML_CHARS = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** SweetAlert `html` is not sanitised: escape every value that comes from a user. */
export const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => HTML_CHARS[char]);

/** Empty (added after the transfer) or a full BSC transaction hash. */
export const isValidPayoutHash = (hash) => !hash || /^0x[0-9a-f]{64}$/i.test(hash);

export const PAYOUT_HASH_ERROR = "Paste the full transaction hash (0x + 64 characters)";

/** Approved withdrawals whose manual transfer hash has not been recorded yet. */
export const needsPayoutHash = (row) =>
  ["completed", "approved"].includes(String(row?.status || "").toLowerCase()) &&
  !String(row?.hash || "").startsWith("0x");

/** Ask for the hash of a finished manual transfer and save it. Resolves true when saved. */
export const addPayoutHash = async (row) => {
  const id = row?._id || row?.id;
  const { value: hash } = await Swal.fire({
    title: "Add Transaction Hash",
    text: "Paste the hash of your USDT transfer for this withdrawal. It can be saved only once.",
    input: "text",
    inputPlaceholder: "0x...",
    background: "#08152c",
    color: "#f8fafc",
    showCancelButton: true,
    confirmButtonText: "Save Hash",
    inputValidator: (value) =>
      value?.trim() && isValidPayoutHash(value.trim()) ? undefined : PAYOUT_HASH_ERROR,
  });
  if (!hash) return false;

  const response = await approveWithdrawal({ id, withdrawalId: id, status: "Approved", hash: hash.trim() });
  if (response?.success) toast.success(response.message);
  else toast.error(response?.message || "Failed to save the transaction hash.");
  return Boolean(response?.success);
};
