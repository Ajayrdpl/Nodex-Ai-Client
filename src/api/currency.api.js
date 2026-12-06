// SFP price API removed (platform operates in USD / USDT BEP-20 directly).
export const getSfpPrice = async (amount = 1) => {
  const qty = Number(amount || 1);
  return {
    success: true,
    data: {
      base: { usd: 1, inr: 85 },
      amount: qty,
      converted: { usd: qty, inr: qty * 85 },
    },
  };
};
