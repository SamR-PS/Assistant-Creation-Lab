(function (root) {
  "use strict";

  const research = {
    MKT: ["Holds a basket of simulated companies across industries.", "Watch broad earnings, inflation, and interest rates. A downturn can affect many holdings at once."],
    NOVA: ["Makes chips and equipment. Sales depend on technology spending and new product demand.", "Compare order growth with what buyers already expect. A strong sales report can disappoint if investors expected more."],
    DAIL: ["Sells everyday goods. Customers may keep buying essentials through a weak economy.", "Watch sales volumes and margins. Rising supplier costs can squeeze profit even when revenue grows."],
    GRID: ["Operates a utility network. Demand can be fairly steady, but the business relies on costly infrastructure.", "Watch borrowing costs and regulated rates. Higher rates can make improvements more expensive."],
    FORG: ["Sells factory equipment. Demand tends to rise or fall with business investment.", "Watch new orders, input costs, and whether customers are delaying purchases."]
  };

  const forecastCases = {
    earnings: {
      title: "Earnings are growing",
      clues: "A chipmaker earns $5 per share today and trades at $100. Management expects new orders to boost profit, but investors already expect strong growth.",
      outcomes: [
        { eps: 6.50, multiple: 22, reason: "Orders beat expectations, and buyers paid a higher multiple for future growth." },
        { eps: 6, multiple: 16, reason: "Profit grew 20%, but the market paid less for each dollar of profit. Expectations were already high." },
        { eps: 4, multiple: 17, reason: "Customers delayed orders and lowered their outlook. Both earnings and the multiple fell." }
      ]
    },
    rates: {
      title: "Interest rates might rise",
      clues: "A utility earns $5 per share today and trades at $100. It needs to refinance large loans while inflation is still running high. Demand for power is fairly steady.",
      outcomes: [
        { eps: 5.40, multiple: 21, reason: "Inflation cooled, borrowing costs eased, and demand stayed steady." },
        { eps: 5, multiple: 20, reason: "Rates stayed high as expected, and steady results kept the price flat." },
        { eps: 4.50, multiple: 17, reason: "Higher rates raised financing costs, and buyers were willing to pay less for future profits." }
      ]
    }
  };

  const directions = { down: "Down more than 5%", flat: "Within 5% either way", up: "Up more than 5%" };
  const cents = value => Math.round(value * 100) / 100;
  const percent = x => x / 100;

  function resolveForecast(id, direction, draw = Math.random()) {
    if (!Object.hasOwn(forecastCases, id) || !Object.hasOwn(directions, direction)
      || !Number.isFinite(draw) || draw < 0 || draw >= 1) return null;
    const outcomes = forecastCases[id].outcomes.map(outcome => ({ ...outcome, price: cents(outcome.eps * outcome.multiple) }));
    const outcome = outcomes[Math.floor(draw * outcomes.length)];
    const change = cents(outcome.price - 100);
    const actual = change < -5 ? "down" : change > 5 ? "up" : "flat";
    return { outcomes, outcome, change, actual, matched: actual === direction };
  }

  function tradePreview(cash, total, price, position, shares) {
    const amount = price * shares;
    if (!Number.isSafeInteger(shares) || shares < 1 || !Number.isSafeInteger(amount)) return null;
    const available = amount <= cash;
    const sellable = shares <= position.shares;
    return {
      amount, available, sellable, cashAfter: cents(cash - amount),
      concentration: (position.shares * price + amount) / (total + amount),
      saleGain: sellable ? cents(amount - position.basis * shares / position.shares) : null,
      lower: cents(amount * .8), higher: cents(amount * 1.2)
    };
  }

  function optionExample(kind, finalPrice) {
    if (!["call", "put"].includes(kind) || !Number.isFinite(finalPrice) || finalPrice < 0 || finalPrice > 200) return null;
    const strike = 50;
    const premium = 3;
    const value = Math.max(0, kind === "call" ? finalPrice - strike : strike - finalPrice) * 100;
    return { value: cents(value), cost: premium * 100, net: cents(value - premium * 100), breakEven: kind === "call" ? strike + premium : strike - premium };
  }

  function retirementExample({ salary, monthly, years, currentTax, retirementTax, match, growth, fee = 0 }) {
    // Same reduction in take-home pay. Annual deposits are made at the end of each year.
    const outOfPocket = monthly * 12;
    const employee = outOfPocket / (1 - percent(currentTax));
    const employer = Math.min(employee, salary * percent(match));
    const rate = (1 + percent(growth)) * (1 - percent(fee)) - 1;
    const factor = rate ? Math.expm1(years * Math.log1p(rate)) / rate : years;
    const traditional = (employee + employer) * factor;
    return {
      employee: cents(employee), employer: cents(employer), roth: cents(outOfPocket * factor),
      traditional: cents(traditional), traditionalAfterTax: cents(traditional * (1 - percent(retirementTax))),
      personalCost: cents(outOfPocket * years), employerTotal: cents(employer * years), netRate: cents(rate * 100)
    };
  }

  const api = { research, forecastCases, directions, resolveForecast, tradePreview, optionExample, retirementExample };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.InvestingLab = api;
})(globalThis);
