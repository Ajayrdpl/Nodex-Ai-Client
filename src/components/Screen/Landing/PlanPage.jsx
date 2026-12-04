export default function PlanPage() {
  const plans = [
    {
      title: "Lifetime Node Subscription",
      duration: "Lifetime Access",
      rows: [
        { range: "$25 USDT (Compulsory)", primary: "30% Level + 50% Binary Matching", secondary: "20% Booster & Bonanza" },
      ],
    },
    {
      title: "Node Wonder Loop Program",
      duration: "2-ID Queue Cycle",
      rows: [
        { range: "$100 USDT", primary: "5% Direct Ref ($5)", secondary: "$150 Cycle Payout" },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-primary text-primary px-6 py-20">
      <div className="max-w-7xl mx-auto">

        {/* PAGE HEADING */}
        <div className="text-center mb-14">
          <h1 className="text-4xl md:text-5xl font-semibold bg-gradient-to-r from-blue-300 via-blue-400 to-blue-400 bg-clip-text text-transparent">
            Official NODEXAI Packages
          </h1>
          <p className="mt-4 text-secondary">
            Choose the package that activates your NODEXAI ecosystem participation
          </p>
        </div>

        {/* GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          {plans.map((plan, index) => (
            <div
              key={index}
              className="
                rounded-2xl
                border border-light
                bg-card
                backdrop-blur-md
                overflow-hidden
                transition-all duration-300
                hover:shadow-blue
                hover:-translate-y-1
              "
            >
              {/* CARD TITLE */}
              <div className="px-8 py-6 border-b border-light bg-blue-gradient">
                <h2 className="text-2xl font-semibold text-light">
                  {plan.title} –{" "}
                  <span className="text-light">{plan.duration}</span>
                </h2>
              </div>

              {/* TABLE HEADER */}
              <div className="grid grid-cols-3 text-primary border-b border-light text-sm font-semibold">
                <div className="p-6">Entry Amount</div>
                <div className="p-6 text-center">Network Distribution</div>
                <div className="p-6 text-right">Bonus / Payout</div>
              </div>

              {/* ROWS */}
              {plan.rows.map((row, i) => (
                <div
                  key={i}
                  className="grid grid-cols-3 border-t border-light hover:bg-secondary transition-colors duration-200"
                >
                  <div className="p-6 text-lg text-primary">{row.range}</div>
                  <div className="p-6 text-center text-success font-semibold text-lg">
                    {row.primary}
                  </div>
                  <div className="p-6 text-right text-accent font-semibold text-lg">
                    {row.secondary}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}
