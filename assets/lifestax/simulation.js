(function (root) {
  "use strict";

  const chapters = [
    { start: 10, end: 17, name: "Childhood", note: "Learn habits and earn your first dollars.", icon: "spark" },
    { start: 18, end: 24, name: "Early adulthood", note: "Choose an education and enter the workforce.", icon: "school" },
    { start: 25, end: 34, name: "Building a life", note: "Build a career and weigh the cost of a home.", icon: "home" },
    { start: 35, end: 49, name: "Midlife", note: "Balance living costs with long-term goals.", icon: "briefcase" },
    { start: 50, end: 59, name: "Pre-retirement", note: "Strengthen your savings and reduce debt.", icon: "chart" },
    { start: 60, end: 70, name: "Retirement years", note: "Decide when to stop working and fund your retirement.", icon: "sun" }
  ];

  const jobs = {
    "Retail associate": 34000, "Trade apprentice": 38500, "Office coordinator": 44000,
    "Skilled technician": 59000, "Junior analyst": 62500, "Senior specialist": 82000
  };

  const budgets = {
    lean: { label: "Lean", expense: 10500, balance: 55 },
    balanced: { label: "Balanced", expense: 14400, balance: 70 },
    comfortable: { label: "Comfortable", expense: 20000, balance: 85 }
  };

  const spendingHabits = {
    meals: { title: "Plan meals and cook at home", example: "Food budget", regular: 360, cheaper: 270, tradeoff: "More time spent planning and cooking.", balance: 3 },
    phone: { title: "Switch to a basic phone plan", example: "Phone bill", regular: 55, cheaper: 30, tradeoff: "A smaller data allowance.", balance: 1 },
    subscriptions: { title: "Keep fewer subscriptions", example: "Subscriptions", regular: 45, cheaper: 15, tradeoff: "Fewer services to choose from.", balance: 2 },
    roommate: { title: "Share rent with a roommate", example: "Your share of rent", regular: 1000, cheaper: 650, tradeoff: "Less privacy. Applies when renting outside school.", balance: 6 }
  };

  const portfolios = {
    conservative: { label: "Conservative", average: .035, swing: .15 },
    balanced: { label: "Balanced", average: .06, swing: .35 },
    growth: { label: "Growth", average: .08, swing: .55 }
  };

  const securities = {
    MKT: { name: "LifeStax Market Fund", sector: "Broad index fund", initial: 50, sensitivity: 1, swing: 0 },
    NOVA: { name: "Nova Circuit", sector: "Technology", initial: 32, sensitivity: 1.45, swing: .32 },
    DAIL: { name: "Daily Market", sector: "Consumer staples", initial: 24, sensitivity: .6, swing: .17 },
    GRID: { name: "Bluegrid Power", sector: "Utilities", initial: 38, sensitivity: .7, swing: .20 },
    FORG: { name: "Forge Works", sector: "Industrials", initial: 44, sensitivity: 1.2, swing: .24 }
  };
  const marketCycles = [
    [4, "Steady expansion", .10], [6, "Technology slump", -.11, { NOVA: -.17 }],
    [8, "Recovery", .16], [9, "Broad downturn", -.24],
    [10, "Fast rebound", .24], [11, "Inflation and rate shock", -.12, { GRID: -.05 }],
    [15, "Steady expansion", .09]
  ];
  const carPrice = 10000;
  const carDown = 2000;
  const autoAPR = .08;
  const unsecuredAPR = .065;
  const mortgageAPR = .05;
  const creditTerms = { deposit: 200, limit: 200, apr: .24, charge: 20 };
  const creditModes = { full: "Pay the statement balance", minimum: "Pay the minimum", skip: "Skip payments" };
  const localCosts = { name: "Pittsburgh metro", date: "February 15, 2026", housing: 11852, food: 4565, transport: 8308 };
  const workPlans = {
    regular: { title: "Keep my current schedule", revenue: 0, costs: 0, time: 0 },
    shifts: { title: "Pick up extra shifts", revenue: 1800, costs: 0, time: 6 },
    freelance: { title: "Take a side gig", revenue: 2400, costs: 700, time: 9 },
    raise: { title: "Ask for a raise", revenue: 0, costs: 0, time: 1 }
  };
  const mortgagePaymentLimit = 168000 * mortgageAPR / (1 - (1 + mortgageAPR) ** -30);
  const savingsAPY = .03;
  const savingsQuarterlyRate = (1 + savingsAPY) ** .25 - 1;
  const cents = value => Math.round(value * 100) / 100;
  const registration = 240;
  const renewal = 48;
  const insurancePlans = {
    self: { name: "Pay medical bills yourself", premium: 0, deductible: null },
    high: { name: "Lower premium", premium: 480, deductible: 1200 },
    low: { name: "Lower deductible", premium: 960, deductible: 350 }
  };
  const jobPackages = {
    cash: { name: "All salary", salaryFactor: 1, match: 0 },
    match: { name: "Salary with retirement match", salaryFactor: .98, match: .04 }
  };
  const bucketNames = { car: "Car registration", holiday: "Holiday spending", move: "Move-in deposit" };

  function bucketsTotal(s) {
    return Object.keys(bucketNames).reduce((sum, key) => sum + (s.buckets?.[key] || 0), 0);
  }

  function bucketTransfer(s, id, direction, amount) {
    if (s.age >= 70 || !Object.hasOwn(bucketNames, id) || !Number.isFinite(amount) || amount <= 0 || cents(amount) !== amount) return s;
    const balance = s.buckets?.[id] || 0;
    if (direction === "deposit" && amount <= s.cash) {
      return { ...s, cash: cents(s.cash - amount), buckets: { ...s.buckets, [id]: cents(balance + amount) } };
    }
    if (direction === "withdraw" && amount <= balance) {
      return { ...s, cash: cents(s.cash + amount), buckets: { ...s.buckets, [id]: cents(balance - amount) } };
    }
    return s;
  }

  function bucketTargets(s) {
    const rent = s.localBudget ? localCosts.housing : 12000;
    const shared = s.spendingHabits?.includes("roommate") ? 4200 : 0;
    return { car: registration, holiday: holidayTarget(s), move: cents((rent - shared) / 12) };
  }

  function useBucket(s, id, bill) {
    const used = Math.min(bill, s.buckets[id] || 0);
    if (used) s.buckets[id] = cents(s.buckets[id] - used);
    return used;
  }

  function insuranceQuote(id, bill = 1450) {
    const { premium, deductible } = insurancePlans[id] || insurancePlans.self;
    const outOfPocket = deductible === null ? bill : Math.min(bill, deductible);
    return { premium, outOfPocket, covered: bill - outOfPocket };
  }

  function packageQuote(salary, id) {
    const plan = jobPackages[id] || jobPackages.cash;
    const pay = Math.round(salary * plan.salaryFactor);
    const contribution = cents(pay * plan.match);
    return { pay, contribution, spendable: cents(takeHomePay(pay) - contribution) };
  }

  function renewalCost(s) {
    return s.age >= 18 && !s.spendingHabits?.includes("subscriptions") ? renewal : 0;
  }

  function creditScore(s) {
    const card = s.card;
    if (!card || card.payments.length < 6) return null;
    const missed = card.payments.filter(paid => !paid).length;
    return Math.max(300, Math.min(850, Math.round(705 + Math.min(card.payments.length, 24) * 2
      - missed * 22 - Math.min(1, card.utilization) * 130)));
  }

  function carOffer(s) {
    const score = creditScore(s);
    const apr = score == null ? autoAPR : score >= 700 ? .06 : score < 620 ? .12 : autoAPR;
    return { apr, payment: carInstallment(apr) };
  }

  function carInstallment(apr) {
    const rate = apr / 4;
    return (carPrice - carDown) * rate / (1 - (1 + rate) ** -16);
  }

  function changeCard(s, action) {
    if (s.age < 18 || s.age >= 70) return s;
    if (action === "open" && !s.card && s.cash >= creditTerms.deposit) {
      return { ...s, cash: cents(s.cash - creditTerms.deposit), card: { active: true, balance: 0, mode: "full", payments: [], utilization: 0 } };
    }
    if (action === "close" && s.card?.active && !s.card.balance) {
      return { ...s, cash: cents(s.cash + creditTerms.deposit), card: { ...s.card, active: false, utilization: 0 } };
    }
    if (action === "open" && s.card && !s.card.active && s.cash >= creditTerms.deposit) {
      return { ...s, cash: cents(s.cash - creditTerms.deposit), card: { ...s.card, active: true } };
    }
    return s;
  }

  function creditQuarter(s) {
    const totals = { charges: 0, payments: 0, interest: 0, late: 0 };
    if (!s.card?.active) return totals;
    for (let month = 0; month < 3; month++) {
      const card = s.card;
      const charge = cents(Math.min(creditTerms.charge, Math.max(0, creditTerms.limit - card.balance)));
      card.balance = cents(card.balance + charge);
      s.cash += charge;
      card.utilization = card.balance / creditTerms.limit;
      const minimum = Math.min(card.balance, Math.max(15, cents(card.balance * .05)));
      const target = card.mode === "full" ? card.balance : card.mode === "minimum" ? minimum : 0;
      const payment = Math.min(target, Math.max(0, Math.floor((s.cash + 1e-8) * 100) / 100));
      s.cash -= payment;
      card.balance = cents(card.balance - payment);
      const interest = cents(card.balance * creditTerms.apr / 12);
      card.balance = cents(card.balance + interest);
      const onTime = payment >= minimum;
      card.payments = [...card.payments.slice(-23), onTime];
      totals.charges += charge;
      totals.payments += payment;
      totals.interest += interest;
      if (!onTime) totals.late++;
    }
    return totals;
  }

  function holidayTarget(s) {
    return s.holidayBudget ?? (s.age < 18 ? 20 : 180);
  }

  function transferSavings(s, direction, amount) {
    if (s.age >= 70 || !Number.isFinite(amount) || amount <= 0 || cents(amount) !== amount) return s;
    const balance = s.savings || 0;
    if (direction === "deposit" && amount <= s.cash) {
      return { ...s, cash: cents(s.cash - amount), savings: cents(balance + amount) };
    }
    if (direction === "withdraw" && amount <= balance) {
      return { ...s, cash: cents(s.cash + amount), savings: cents(balance - amount) };
    }
    return s;
  }

  function emergencyGoal(s) {
    if (s.age < 18) return { target: 100, monthly: 0 };
    const monthly = (annualLiving({ ...s, budget: "lean" }) + transportCost(s) + insuranceQuote(s.insurance, 0).premium + (s.car ? registration : 0)
      + Math.min(mortgagePaymentLimit, s.mortgage * 1.05)
      + Math.min(carInstallment(s.carAPR || autoAPR) * 4, (s.carLoan || 0) * (1 + (s.carAPR || autoAPR)))) / 12;
    return { target: Math.ceil(monthly * 3), monthly };
  }

  function exchange(s) {
    if (s.exchange) return s.exchange;
    const prices = Object.fromEntries(Object.entries(securities).map(([id, security]) => [id, security.initial]));
    return { prices, holdings: {}, realized: 0, history: [{ age: s.age, prices, news: "" }] };
  }

  function advanceExchange(s, random) {
    const current = exchange(s);
    const cycle = (s.age - 10) % 15;
    const [, news, average, tilts] = marketCycles.find(([end]) => cycle < end);
    const marketReturn = average + (random() - .5) * .20;
    const prices = Object.fromEntries(Object.entries(securities).map(([id, security]) => {
      const movement = marketReturn * security.sensitivity + (tilts?.[id] || 0)
        + (security.swing ? (random() - .5) * security.swing : 0);
      return [id, Math.max(1, Math.round(current.prices[id] * (1 + movement)))];
    }));
    return { ...current, prices, history: [...current.history, { age: s.age + 1, prices, news }] };
  }

  function marketSnapshot(s) {
    const { history, prices } = exchange(s);
    const previous = history.at(-2);
    if (!previous) return null;
    const moves = Object.keys(securities).filter(id => id !== "MKT").map(id => ({
      id, change: prices[id] / previous.prices[id] - 1
    }));
    return {
      news: history.at(-1).news, age: previous.age,
      index: prices.MKT / previous.prices.MKT - 1,
      rising: moves.filter(stock => stock.change > 0).length,
      falling: moves.filter(stock => stock.change < 0).length,
      unchanged: moves.filter(stock => stock.change === 0).length,
      mover: moves.reduce((biggest, stock) => Math.abs(stock.change) > Math.abs(biggest.change) ? stock : biggest)
    };
  }

  function shareValue(s) {
    if (!s.exchange) return 0;
    return Object.entries(s.exchange.holdings).reduce((total, [id, position]) =>
      total + s.exchange.prices[id] * position.shares, 0);
  }

  function trade(s, id, direction, shares) {
    if (s.age >= 70 || !Object.hasOwn(securities, id) || !Number.isSafeInteger(shares) || shares < 1) return s;
    const current = exchange(s);
    const position = current.holdings[id] || { shares: 0, basis: 0 };
    const amount = current.prices[id] * shares;
    if (!Number.isSafeInteger(amount)) return s;
    let realized = current.realized;
    let cash = s.cash;
    let holding;
    if (direction === "buy" && amount <= cash) {
      holding = { shares: position.shares + shares, basis: position.basis + amount };
      cash -= amount;
    } else if (direction === "sell" && shares <= position.shares) {
      const basis = position.basis * shares / position.shares;
      holding = { shares: position.shares - shares, basis: position.basis - basis };
      realized += amount - basis;
      cash += amount;
    } else return s;
    const holdings = { ...current.holdings, [id]: holding };
    if (!holding.shares) delete holdings[id];
    return { ...s, cash, exchange: { ...current, holdings, realized } };
  }

  function totalDebt(s) {
    return s.debt + s.mortgage + (s.carLoan || 0) + (s.card?.balance || 0);
  }

  function transportCost(s) {
    if (s.age < 18) return 0;
    if (s.localBudget) return s.car ? localCosts.transport + (s.car.years >= 8 ? 900 : 0) : 1200;
    if (!s.car) return 0;
    return s.car.years < 8 ? 3200 : 4100;
  }

  function takeHomePay(wages, income = wages) {
    return income ? wages - tax(income) * wages / income : 0;
  }

  const debtStrategies = { avalanche: "Avalanche · highest rate first", snowball: "Snowball · smallest balance first" };
  const loanTerms = {
    card: { name: "Credit card", apr: creditTerms.apr },
    carLoan: { name: "Car loan", apr: autoAPR },
    debt: { name: "Unsecured debt", apr: unsecuredAPR },
    mortgage: { name: "Mortgage", apr: mortgageAPR }
  };
  const debtExample = [
    { id: "medical", name: "Medical payment plan", balance: 600, apr: .065, minimum: 25 },
    { id: "card", name: "Credit card", balance: 2400, apr: .22, minimum: 65 }
  ];

  function debtOrder(loans, strategy) {
    return loans.filter(loan => loan.balance > 0 && (strategy !== "snowball" || loan.id !== "mortgage"))
      .sort((a, b) => strategy === "snowball" ? a.balance - b.balance || b.apr - a.apr : b.apr - a.apr || a.balance - b.balance);
  }

  function gameDebts(s) {
    return Object.entries(loanTerms).map(([id, terms]) => ({ id, ...terms,
      apr: id === "carLoan" ? s.carAPR || terms.apr : terms.apr,
      balance: id === "card" ? s.card?.balance || 0 : s[id] || 0 }));
  }

  function debtPriority(s) {
    return debtOrder(gameDebts(s), s.debtStrategy)[0] || null;
  }

  function payExtra(loans, strategy, amount, payments) {
    let remaining = amount;
    for (const loan of debtOrder(loans, strategy)) {
      const paid = Math.min(loan.balance, remaining);
      loan.balance -= paid;
      payments[loan.id] = (payments[loan.id] || 0) + paid;
      remaining -= paid;
    }
    return amount - remaining;
  }

  function payPrincipal(s, budget, payments) {
    const loans = gameDebts(s);
    const paid = payExtra(loans, s.debtStrategy, Math.min(s.cash, budget), payments);
    for (const loan of loans) {
      if (loan.id === "card") {
        if (s.card) s.card.balance = cents(loan.balance);
      } else s[loan.id] = loan.balance;
    }
    s.cash -= paid;
    return paid;
  }

  function compareDebtPayoff(extra) {
    if (!Number.isFinite(extra) || extra < 0) return null;
    const budget = debtExample.reduce((sum, loan) => sum + loan.minimum, extra);
    return Object.fromEntries(Object.keys(debtStrategies).map(strategy => {
      const loans = debtExample.map(loan => ({ ...loan }));
      let months = 0;
      let interest = 0;
      let first = null;
      while (loans.some(loan => loan.balance > 0)) {
        months++;
        const open = loans.filter(loan => loan.balance > 0);
        let minimumPaid = 0;
        for (const loan of open) {
          const charge = cents(loan.balance * loan.apr / 12);
          interest += charge;
          loan.balance = cents(loan.balance + charge);
          const payment = Math.min(loan.balance, loan.minimum);
          loan.balance = cents(loan.balance - payment);
          minimumPaid += payment;
        }
        payExtra(loans, strategy, cents(budget - minimumPaid), {});
        for (const loan of open) loan.balance = cents(loan.balance);
        const cleared = open.filter(loan => loan.balance === 0);
        if (!first && cleared.length) first = { name: cleared.length === 1 ? cleared[0].name : "Both debts", months };
      }
      return [strategy, { months, interest: cents(interest), first }];
    }));
  }

  function chapter(age) {
    return chapters.findIndex(item => age <= item.end);
  }

  function newGame() {
    return {
      version: 1, age: 10, cash: 125, savings: 0, autoEmergency: true, debt: 0, invested: 0, home: 0, mortgage: 0,
      education: "", study: 0, skills: 0, job: "", salary: 0, retired: false,
      budget: "balanced", spendingHabits: [], monthlySavings: 0,
      portfolio: "balanced", savingsRate: 20, debtRate: 0, debtStrategy: "avalanche", car: null, carLoan: 0,
      history: [{ age: 10, worth: 125 }], log: [],
      totals: { income: 0, taxes: 0, events: 0, rejections: 0 }
    };
  }

  function netWorth(s) {
    return cents(s.cash + (s.savings || 0) + s.invested + (s.retirementFund || 0) + bucketsTotal(s) + s.home + (s.car?.value || 0)
      + (s.rentDeposit || 0) + (s.card?.active ? creditTerms.deposit : 0) + shareValue(s) - totalDebt(s));
  }

  function tax(income) {
    const taxable = Math.max(0, income - 15000);
    return Math.min(taxable, 12000) * .10
      + Math.min(Math.max(0, taxable - 12000), 36000) * .12
      + Math.max(0, taxable - 48000) * .22;
  }

  function spendingPlan(s) {
    let housing = s.home ? 4200 : s.study ? 6500 : s.localBudget ? localCosts.housing : 12000;
    let everyday = budgets[s.budget].expense + (s.localBudget ? localCosts.food - 4320 : 0);
    let annualSavings = 0;
    let balanceCost = 0;
    for (const id of s.spendingHabits || []) {
      if (id === "roommate" && (s.home || s.study)) continue;
      const habit = spendingHabits[id];
      const cut = (habit.regular - habit.cheaper) * 12;
      if (id === "roommate") housing -= cut;
      else everyday -= cut;
      annualSavings += cut;
      balanceCost += habit.balance;
    }
    return { housing, everyday, annualSavings, balanceCost };
  }

  function annualLiving(s) {
    if (s.age < 18) return 0;
    const plan = spendingPlan(s);
    return plan.housing + plan.everyday;
  }

  function retirement(s) {
    const plan = spendingPlan({ ...s, study: 0 });
    const spending = plan.housing + plan.everyday + transportCost({ ...s, age: 70 }) + insuranceQuote(s.insurance, 0).premium + (s.car ? registration : 0);
    const benefit = 18000;
    const target = Math.max(0, spending - benefit + tax(benefit)) * 25;
    const available = Math.max(0, s.cash + (s.savings || 0) + s.invested + (s.retirementFund || 0) + bucketsTotal(s) + shareValue(s) - totalDebt(s));
    return { spending, benefit, target, available, coverage: target ? available / target : 1 };
  }

  function scenario(title, description, choices, icon = "spark") {
    return { title, description, choices, icon };
  }

  function choice(id, title, description, effect, icon, detail) {
    return { id, title, description, effect, icon, detail };
  }

  function application(s) {
    if (!s.job) {
      if (s.education === "University") return "Junior analyst";
      if (s.education === "Trade school") return "Skilled technician";
      return s.skills >= 4 ? "Office coordinator" : "Retail associate";
    }
    if (s.job === "Trade apprentice" && s.education === "Trade school") return "Skilled technician";
    return Object.keys(jobs).find(job => jobs[job] >= s.salary * 1.09
      && (job !== "Skilled technician" || s.education === "Trade school")
      && (job !== "Junior analyst" || s.education === "University")
      && (job !== "Senior specialist" || jobs[s.job] >= 44000)
      && (job !== "Trade apprentice" || s.education === "Trade school"));
  }

  const payday = {
    cash: 100, groceries: 45, transportation: 25,
    options: [
      { id: "payday-out", title: "Meet friends for dinner", description: "Enjoy the original plan and use $40 before payday.", cost: 40, balance: 5, icon: "sun" },
      { id: "payday-home", title: "Invite friends over", description: "Spend $12 on extra ingredients and eat together at home.", cost: 12, balance: 3, icon: "shop" },
      { id: "payday-wait", title: "Wait until payday", description: "Reschedule dinner and keep the cash available this week.", cost: 0, balance: 0, icon: "piggy" }
    ],
    surprises: [
      { title: "No extra bill this week", cost: 0 },
      { title: "An essential trip costs extra after a transit cancellation", cost: 18 },
      { title: "You need a prescription refill before payday", cost: 35 }
    ]
  };

  function paydayCash(option, surpriseCost = 0) {
    return payday.cash - payday.groceries - payday.transportation - option.cost - surpriseCost;
  }

  function paydaySurprise(random = Math.random) {
    return payday.surprises[Math.floor(random() * payday.surprises.length)];
  }

  function decision(s) {
    if (s.age === 10) return scenario("Plan your summer", "You have a whole summer ahead of you. How will you spend it?", [
      choice("lemonade", "Run a lemonade stand", "Buy supplies ahead of summer and earn money when school is out.", "+$40 profit · +1 skill", "shop", { income: 55, cost: 15, skills: 1 }),
      { ...choice("camp", "Join a summer camp", "Spend a little now to get a head start on practical skills.", "−$25 cash · +2 skills", "school", { cost: 25, skills: 2 }), locked: s.cash < 25 },
      choice("save", "Keep your allowance", "Put your extra allowance aside and keep your summer free.", "+$20 cash", "piggy", { income: 20 }),
      choice("yard-sale", "Run a small yard sale", "Sort things you no longer use and sell them with help from family.", "+$30 cash · +1 skill", "shop", { income: 30, skills: 1 })
    ], "school");

    if (s.age < 18) {
      const isTeen = s.age >= 15;
      const earnings = isTeen ? 1800 + (s.age - 15) * 400 : 70 + (s.age - 11) * 25;
      return scenario(isTeen ? "Make your first paycheck count" : "A little money, a big choice",
        isTeen ? "Decide how to balance work, learning and your time outside school."
          : "You have time to earn, learn a skill, or keep your plans simple.", [
          choice("work", isTeen ? "Take a part-time job" : "Help around the neighborhood", "Trade some free time for earnings and work experience.", "+$" + earnings.toLocaleString("en-US") + " income · +1 skill", "briefcase", { income: earnings, skills: 1 }),
          { ...choice("learn", "Build a new skill", "Pay for supplies and build skills that improve your job applications.", "−$45 cash · +2 skills", "school", { cost: 45, skills: 2 }), locked: s.cash < 45 },
          choice("keep", "Keep costs low", "Keep your time free and put a small allowance aside.", "+$30 cash", "piggy", { income: 30 })
        ], "school");
    }

    if (s.age === 18 || (s.age === 19 && s.education === "Gap year")) return scenario("Choose your next step", "Your education will shape your debt, starting salary, and career options.", [
      choice("degree", "Go to university", "Study for four years with part-time earnings. A degree opens analyst roles.", "4 years · $9,000 tuition/year", "school", { education: "University", study: 4 }),
      choice("trade", "Train for a trade", "Train for two years while earning apprentice wages.", "2 years · $4,500 tuition/year", "briefcase", { education: "Trade school", study: 2, job: "Trade apprentice" }),
      choice("direct", "Enter the workforce", "Start with a retail offer and earn a salary immediately.", "$34,000 starting salary", "wallet", { education: "High school", job: "Retail associate" }),
      ...(s.age === 18 ? [choice("gap", "Work for a year before deciding", "Earn retail pay this year. You can choose school or work again at 19.", "$34,000 salary · revisit school at 19", "briefcase", { education: "Gap year", job: "Retail associate" })] : [])
    ], "school");

    if (s.study) return scenario("Pay your way through school", "You have " + s.study + (s.study === 1 ? " year" : " years") + " of training left. How will you spend this year?", [
      choice("study", "Focus on your studies", "Build skills that improve your chances of landing a job after graduation.", "+3 skills", "school", { skills: 3 }),
      choice("shift", "Take extra shifts", "Earn more this year with less time for professional development.", "+$4,500 income · +1 skill", "wallet", { income: 4500, skills: 1 }),
      choice("aid", "Apply for a grant", "A grant can help with tuition. Award decisions are uncertain.", "65% chance of $3,000", "spark", { odds: .65, aid: 3000, skills: 1 }),
      choice("scholarship", "Apply for a merit scholarship", "Build skills to improve your odds. An award covers part of this year’s tuition.", Math.round(Math.min(.85, .35 + s.skills * .025) * 100)
        + "% chance of $4,000", "school", { odds: Math.min(.85, .35 + s.skills * .025), aid: 4000, scholarship: true, skills: 1 })
    ], "school");

    if (s.age === (s.education === "University" ? 22 : 20)) {
      return scenario("Make it to payday", "In this example week, you have $100 until payday. Groceries and transportation are due first. An extra essential bill could arrive before you get paid.",
        payday.options.map(option => choice(option.id, option.title, option.description, "$" + option.cost + " optional spending",
          option.icon, { cost: option.cost, payday: option, balance: option.balance })), "wallet");
    }

    if (s.age >= 60 && !s.retired && s.age % 3 === 0) return scenario("Is it time to retire?", "Retiring ends your wages. A simulated pension begins at age 67 whether you work or retire.", [
      choice("retire", "Retire this year", "Cover expenses from your cash and investments. This choice is permanent.", "End employment", "sun", { retire: true }),
      choice("continue", "Keep working", "Give your savings more time to grow and revisit retirement in three years.", "Keep your current income", "briefcase", {}),
      choice("prepare", "Cut living costs", "Switch to a lean budget while you prepare to retire.", "Set a lean budget", "wallet", { budget: "lean" })
    ], "sun");

    if (s.age >= 19 && (s.age - 19) % 4 === 0 && !(s.age >= 25 && s.age % 5 === 0 && s.job)) {
      if (s.car) return scenario("Keep your car or sell it?", "Compare what your car is worth today with what it costs you to keep on the road.", [
        choice("keep-car", "Keep your car", "Keep the convenience and continue paying for insurance, fuel, and maintenance.", "$" + transportCost(s).toLocaleString("en-US") + " per year to run", "car", {}),
        choice("sell-car", "Sell your car", "Use the sale proceeds to clear any car loan and return to your previous transport budget.", "$" + Math.max(0, s.car.value - (s.carLoan || 0)).toLocaleString("en-US") + " estimated proceeds", "wallet", { sellCar: true })
      ], "car");
      const offer = carOffer(s);
      if (!s.retired && (s.age < 30 || s.cash >= carDown)) return scenario(s.hasOwnedCar ? "Buy another used car?" : "Buy your first car?", "A $10,000 used car offers more flexibility. Compare the down payment, interest, and running costs.", [
        { ...choice("cash-car", "Buy in cash", "Pay the full price up front and skip interest charges.", "$10,000 today", "car", { buyCar: true }), locked: s.cash < carPrice },
        { ...choice("loan-car", "Finance the car", "Pay $2,000 up front and repay the rest over four years at " + Math.round(offer.apr * 100) + "% APR.", "$2,000 down · $" + Math.round(offer.payment).toLocaleString("en-US") + "/quarter", "debt", { buyCar: true, financeCar: true }), locked: s.cash < carDown || !s.job, lockReason: !s.job ? "Requires a job" : "" },
        choice("no-car", "Wait and keep saving", "Stick with your current transport budget and keep the money available.", "No car payment", "piggy", {})
      ], "car");
    }

    if (s.retired) return scenario("Make retirement sustainable", "Choose how much you'll spend this year. Available cash covers bills first, then investments.", [
      choice("quiet", "Keep things lean", "Keep annual living costs at their lowest.", "Set a lean budget", "piggy", { budget: "lean" }),
      choice("steady", "Keep a balanced budget", "Make room for everyday comforts in your annual budget.", "Set a balanced budget", "wallet", { budget: "balanced" }),
      choice("enjoy", "Spend on experiences", "Increase your budget for travel, hobbies, and time with friends.", "Set a comfortable budget", "sun", { budget: "comfortable" })
    ], "sun");

    if (s.age >= 25 && s.age % 5 === 0 && s.job) {
      const canBuy = s.cash >= 42000;
      return scenario(s.home ? "What’s next for your home?" : "Rent or put down roots?",
        s.home ? "Your home is part of your net worth. Keeping it ties up money in equity."
          : "A $210,000 home builds equity and adds a mortgage. Renting keeps more cash available.", [
        s.home
          ? choice("sell", "Sell your home", "Use the proceeds to clear the mortgage, then return to renting.", "6% selling fee", "home", { sell: true })
          : { ...choice("buy", "Buy a home", "Make a 20% down payment on a 30-year mortgage at 5%.", "$42,000 down payment", "home", { buy: true }), locked: !canBuy },
        choice("stay", s.home ? "Stay in your home" : "Keep renting", "Stick with your current housing costs and keep your options open.", "Keep current housing", "wallet", {}),
        choice("lean", "Tighten your budget", "Spend less in other categories to make more room for housing costs.", "Set a lean budget", "piggy", { budget: "lean" })
      ], "home");
    }

    const role = application(s);
    const odds = Math.min(.9, .42 + s.skills * .035);
    if ((!s.job || s.age % 3 === 1) && role) return scenario("Take the next step in your career", "An offer could increase your income. Your skills affect the odds, and applications can be rejected.", [
      choice("apply", "Apply for " + role.toLowerCase(), "Apply for an opening without giving up your existing wages.", Math.round(odds * 100) + "% chance · $" + jobs[role].toLocaleString("en-US") + "/yr", "briefcase", { apply: role, odds }),
      choice("train", "Invest in job training", "Pay for a course to improve the odds of your next application.", "−$550 cash · +3 skills", "school", { cost: 550, skills: 3 }),
      choice("gig", "Pick up freelance work", "Supplement your income for the year while you consider your options.", "+$3,200 income · +1 skill", "wallet", { income: 3200, skills: 1 })
    ], "briefcase");

    return scenario("Put this year’s money to work", "Your budget, debt and investment choices determine how much of your income you keep.", [
      choice("buffer", "Build a cash buffer", "Keep this year’s surplus in cash instead of making automatic contributions.", "Pause investing for one year", "piggy", { pauseInvesting: true }),
      choice("invest", "Invest more of the surplus", "Invest at least half of this year’s surplus after bills and debt payments.", "Invest 50% or more of surplus", "chart", { invest: true }),
      debtPriority(s)
        ? choice("debt", "Pay debt down faster", "Use up to $6,000 of available cash for extra principal payments.", "Up to $6,000 extra payment", "wallet", { payDebt: true })
        : choice("train", "Invest in job training", "Pay for a course to improve the odds of your next application.", "−$550 cash · +3 skills", "school", { cost: 550, skills: 3 })
    ], "chart");
  }

  const playerGoals = {
    emergency: "Build an emergency fund",
    move: "Save for a move",
    cash: "Keep a spending cash buffer",
    debt: "Pay down debt"
  };

  function canChangeGoal(s) {
    return s.age < 70 && !s.year?.plans.length;
  }

  function setPlayerGoal(s, id, target) {
    if (!canChangeGoal(s) || !Object.hasOwn(playerGoals, id)
      || !Number.isSafeInteger(target) || target < 1 || target > 1000000) return s;
    const baseline = id === "debt" ? (s.playerGoal?.id === id ? s.playerGoal.baseline : cents(totalDebt(s))) : 0;
    if (id === "debt" && target > baseline) return s;
    return { ...s, playerGoal: { id, target, baseline } };
  }

  function playerGoalProgress(s, quarter) {
    const goal = s.playerGoal;
    if (!goal) return null;
    const amounts = {
      emergency: quarter ? quarter.savings : s.savings || 0,
      move: quarter ? quarter.moveFund : s.buckets?.move || 0,
      cash: quarter ? quarter.cash : s.cash,
      debt: goal.baseline - (quarter ? quarter.debt : totalDebt(s))
    };
    if (!Number.isFinite(amounts[goal.id])) return null;
    const amount = cents(Math.max(0, amounts[goal.id]));
    return { ...goal, amount, label: playerGoals[goal.id], left: cents(Math.max(0, goal.target - amount)) };
  }

  function quarterChoices(s) {
    const adult = s.age >= 18;
    const work = adult ? 240 : 20;
    const reserve = adult ? 150 : 20;
    const leisure = adult ? 45 : 12;
    return {
      regular: { title: "Keep my current plan", description: "Let your scheduled income and bills go through.", effect: "No changes" },
      earn: { title: adult ? "Take on a small side job" : "Do some paid chores", description: "Use some free time to earn extra money.",
        effect: "+$" + work + (adult ? " before tax" : " cash"), income: work, balance: -3 },
      reserve: { title: "Put money in emergency savings", description: "After bills, move available cash into savings.",
        effect: "Save up to $" + reserve, reserve },
      ...(s.playerGoal?.id === "move" ? { moveFund: { title: "Set money aside for my move", description: "Send available cash to your move-in bucket after bills.",
        effect: "Set aside up to $" + reserve, moveFund: reserve } } : {}),
      enjoy: { title: "Make room for some fun", description: "Spend cash left after bills on something you enjoy. Skip it if the cash isn’t there.",
        effect: "Up to $" + leisure + " from cash", leisure },
      ...(adult ? { cut: { title: "Cut optional spending", description: "Cook with what you have and skip a few convenience purchases.",
        effect: "Up to $90 fewer bills", cut: 90, balance: -1 } } : {})
    };
  }

  function seededRandom(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function beginYear(s, decisionId, seed = Math.floor(Math.random() * 4294967296), shared = Boolean(s.rival)) {
    if (s.year || s.age >= 70 || !decision(s).choices.some(option => option.id === decisionId && !option.locked)) return s;
    return { ...s, year: { decisionId, seed, plans: [], ...(shared ? { shared: true } : {}) } };
  }

  function sharedYearRolls(seed) {
    const categories = ["application", "grant", "raise", "payday", "event", "housing", "portfolio", "exchange", "birthday"];
    return Object.fromEntries(categories.map((name, index) =>
      [name, seededRandom((seed ^ Math.imul(index + 1, 2654435761)) >>> 0)]));
  }

  function simulateOpenYear(s, plans) {
    const { year, ...opening } = s;
    return settle(opening, year.decisionId, seededRandom(year.seed), null, plans,
      year.shared ? sharedYearRolls(year.seed) : null);
  }

  function yearProgress(s) {
    if (!s.year) return null;
    const count = s.year.plans.length;
    const selectable = decision(s).choices.find(option => option.id === s.year.decisionId);
    const quarters = count ? simulateOpenYear(s, s.year.plans).log.at(-1).quarters.slice(0, count) : [];
    return { title: selectable.title, count, quarters, latest: quarters.at(-1) };
  }

  function advanceQuarter(s, action) {
    if (!s.year || !Object.hasOwn(quarterChoices(s), action) || s.year.plans.length >= 4) return s;
    const plans = [...s.year.plans, action];
    if (plans.length < 4) return { ...s, year: { ...s.year, plans } };
    const next = simulateOpenYear(s, plans);
    const alternatives = Object.entries(quarterChoices(s)).filter(([id]) => id !== action)
      .map(([id, option]) => {
        const row = simulateOpenYear(s, [...plans.slice(0, -1), id]).log.at(-1).quarters[3];
        return { id, title: option.title, ...quarterSnapshot(row) };
      });
    return { ...next, lastQuarterReplay: alternatives };
  }

  function quarterSnapshot(row) {
    return { cash: cents(row.cash), savings: cents(row.savings), debt: cents(row.debt), moveFund: cents(row.moveFund) };
  }

  function quarterReplayOptions(s) {
    if (s.year) {
      if (!s.year.plans.length) return [];
      const latest = s.year.plans.at(-1);
      return Object.entries(quarterChoices(s)).filter(([id]) => id !== latest)
        .map(([id, option]) => ({ id, title: option.title }));
    }
    return s.lastQuarterReplay || [];
  }

  function compareQuarter(s, id) {
    const alternative = quarterReplayOptions(s).find(option => option.id === id);
    if (!alternative) return null;
    if (!s.year) {
      const actual = s.log.at(-1)?.quarters?.[3];
      return actual ? { actual, alternate: alternative, title: alternative.title, count: 4 } : null;
    }
    const count = s.year.plans.length;
    const actual = yearProgress(s).latest;
    const alternate = simulateOpenYear(s, [...s.year.plans.slice(0, -1), id]).log.at(-1).quarters[count - 1];
    return { actual, alternate, title: alternative.title, count };
  }

  function settle(s, choiceId, random = Math.random, forecast = null, quarterPlans = [], sharedRolls = null) {
    if (s.age >= 70 || s.year) return s;
    const prompt = decision(s);
    const selected = prompt.choices.find(option => option.id === choiceId && !option.locked);
    if (!selected) return s;
    const d = selected.detail;
    const roll = key => sharedRolls?.[key] || random;
    const next = { ...s, totals: { ...s.totals } };
    delete next.lastQuarterReplay;
    next.buckets = { ...s.buckets };
    next.retirementFund = s.retirementFund || 0;
    if (s.card) next.card = { ...s.card };
    next.savings = s.savings || 0;
    const age = s.age;
    const notes = [];
    let income = d.income || 0;
    let tuition = 0;
    let grant = 0;
    let eventValue = 0;
    let eventQuarter = 0;
    let eventLabel = "";
    let homeFlow = 0;
    let carFlow = 0;
    next.carLoan = s.carLoan || 0;

    next.skills += d.skills || 0;
    if (d.education) next.education = d.education;
    if (d.study) next.study = d.study;
    if (d.budget) next.budget = d.budget;
    if (d.job) {
      next.job = d.job;
      next.salary = jobs[d.job];
    }
    if (d.apply) {
      if (forecast ? forecast.approved : roll("application")() < d.odds) {
        next.job = d.apply;
        next.salary = jobs[d.apply];
        notes.push("You received the " + d.apply.toLowerCase() + " offer.");
      } else {
        next.totals.rejections++;
        notes.push("Your job application was declined.");
      }
    }
    if (d.aid) {
      const awarded = forecast ? forecast.approved : roll("grant")() < d.odds;
      if (awarded) grant = d.aid;
      const aidName = d.scholarship ? "scholarship" : "grant";
      notes.push(awarded ? "You earned a $" + d.aid.toLocaleString("en-US") + " " + aidName + " toward tuition."
        : "Your " + aidName + " application was declined.");
      if (awarded && d.scholarship) next.totals.scholarships = (next.totals.scholarships || 0) + d.aid;
    }
    if (d.retire) {
      next.retired = true;
      next.job = "";
      next.salary = 0;
    }
    if (d.buy) {
      next.home = 210000;
      next.mortgage = 168000;
      homeFlow = -42000;
    }
    if (d.sell) {
      homeFlow = next.home * .94 - next.mortgage;
      next.home = 0;
      next.mortgage = 0;
    }
    if (d.buyCar) {
      next.car = { value: carPrice, years: 0 };
      next.hasOwnedCar = true;
      next.carLoan = d.financeCar ? carPrice - carDown : 0;
      if (d.financeCar) next.carAPR = carOffer(s).apr;
      carFlow = next.carLoan - carPrice;
    }
    if (d.sellCar) {
      carFlow = next.car.value - next.carLoan;
      next.car = null;
      next.carLoan = 0;
      delete next.carAPR;
    }

    let work = workPlans[s.workPlan] || workPlans.regular;
    if (age < 18 || next.retired || (!next.job && (s.workPlan === "shifts" || s.workPlan === "raise"))) work = workPlans.regular;
    if (work === workPlans.raise && age - (s.lastRaiseRequest ?? -10) >= 3) {
      next.lastRaiseRequest = age;
      if (!forecast) {
        if (roll("raise")() < .55) {
          next.salary = Math.round(next.salary * 1.04);
          notes.push("Your raise was approved. Your base salary increased by 4%.");
        } else notes.push("Your raise request was declined.");
      }
    }
    income += work.revenue;
    const packagePay = packageQuote(next.salary, s.jobPackage);
    const pension = age >= 67 ? 18000 : 0;
    if (age >= 18) {
      income += packagePay.pay + pension;
      if (next.study) {
        const university = next.education === "University";
        tuition = university ? 9000 : 4500;
        if (university) income += 11500;
      }
    }

    const regularIncome = income - (d.income || 0);
    const wages = age >= 18 ? income - pension - work.costs : 0;
    const plan = spendingPlan(next);
    const housing = age < 18 ? 0 : plan.housing;
    const everyday = age < 18 ? 0 : plan.everyday;
    const living = housing + everyday;
    const transport = transportCost(next);
    const premiums = age >= 18 ? insuranceQuote(s.insurance, 0).premium : 0;
    const registrationFee = next.car ? registration : 0;
    const billRenewal = s.cancelRenewalAge === age ? 0 : renewalCost(s);
    let insurerPaid = 0;
    const depositRefund = age >= 18 && (next.home || next.study) ? s.rentDeposit || 0 : 0;
    const moveInDeposit = age >= 18 && s.localBudget && !next.home && !next.study && !s.rentDeposit ? cents(housing / 12) : 0;
    next.rentDeposit = cents((s.rentDeposit || 0) + moveInDeposit - depositRefund);
    const openingNotes = [...notes];
    if (!forecast && d.payday) {
      const surprise = paydaySurprise(roll("payday"));
      eventLabel = surprise.title;
      const left = paydayCash(d.payday, surprise.cost);
      eventValue = -surprise.cost;
      if (surprise.cost) next.totals.events++;
      notes.push(surprise.title + (surprise.cost ? " ($" + surprise.cost + ")." : "."));
      notes.push(left < 0
        ? "Your week’s budget came up $" + -left + " short before payday."
        : "Your week’s budget had $" + left + " left before payday.");
    } else if (!forecast && age >= 11 && roll("event")() < .22) {
      const events = age < 18
        ? [{ title: "A neighbor tipped you for helping", value: 35 }, { title: "Replace a broken bike tire", value: -50 }]
        : [{ title: "An unexpected medical bill", value: -1450, medical: true }, { title: "A repair you couldn’t put off", value: -2100 }, { title: "A small windfall", value: 1800 }];
      const event = events[Math.min(events.length - 1, Math.floor(roll("event")() * events.length))];
      eventLabel = event.title;
      const savingsAvailable = s.autoEmergency !== false ? next.savings : 0;
      if (event.medical) insurerPaid = insuranceQuote(s.insurance, -event.value).covered;
      const value = age < 18 ? Math.max(event.value, -Math.max(0, s.cash + savingsAvailable + income - (d.cost || 0))) : event.value + insurerPaid;
      eventQuarter = age < 18 ? 3 : Math.min(3, Math.floor(roll("event")() * 4));
      eventValue = value;
      if (value > 0) income += value;
      next.totals.events++;
      if (insurerPaid) {
        notes.push("Insurance covered $" + insurerPaid.toLocaleString("en-US") + " of a medical bill. You owed $" + (-value).toLocaleString("en-US") + ".");
      } else if (value > event.value) {
        notes.push("Your family helped cover a bike repair. You paid $" + Math.abs(value).toLocaleString("en-US") + ".");
      } else {
        notes.push(event.title + (value > 0 ? " added $" : " cost $") + Math.abs(value).toLocaleString("en-US") + ".");
      }
    }

    let expenses = (d.cost || 0) + tuition - grant + living + transport + work.costs + premiums + registrationFee + billRenewal - Math.min(0, eventValue);
    const taxableIncome = income - work.costs;
    const taxes = age < 18 ? 0 : tax(taxableIncome);
    const mortgageStart = next.mortgage;
    const mortgageInterest = next.mortgage * mortgageAPR;
    const mortgagePayment = Math.min(mortgagePaymentLimit, next.mortgage + mortgageInterest);
    next.mortgage = Math.round(Math.max(0, next.mortgage + mortgageInterest - mortgagePayment));
    if (next.home && !forecast) next.home = Math.round(next.home * (1 + (roll("housing")() - .35) * .10));

    const allocation = portfolios[s.portfolio];
    const portfolioReturn = age >= 18 && !forecast ? allocation.average + (roll("portfolio")() - .5) * allocation.swing : 0;
    if (!forecast) next.exchange = advanceExchange(s, roll("exchange"));
    const birthday = !forecast && roll("birthday")() < (age < 18 ? .65 : .25)
      ? [25, 50, 75, 100][Math.min(3, Math.floor(roll("birthday")() * 4))] : 0;
    const indexReturn = forecast ? 0 : next.exchange.prices.MKT / exchange(s).prices.MKT - 1;
    const market = age >= 18 ? portfolioReturn * .55 + indexReturn * .45 : 0;
    const quarterlyReturn = (1 + market) ** .25 - 1;
    const quarters = [];
    let newDebt = 0;
    let newInterest = 0;
    let cashDraw = 0;
    let investedFlow = 0;
    let extraPayment = 0;
    let carPayments = 0;
    let carInterest = 0;
    let savingsInterest = 0;
    let emergencyUsed = 0;
    let holiday = 0;
    let cardInterest = 0;
    let latePayments = 0;
    let extraEarnings = 0;
    let extraTaxes = 0;
    let quarterExpenseDelta = 0;
    let quarterBalance = 0;
    const yearlyAutoAPR = next.carAPR || autoAPR;
    next.retirementFund *= 1 + market;

    const plans = quarterChoices(s);
    for (let quarter = 0; quarter < 4; quarter++) {
      const quarterPlan = plans[quarterPlans[quarter]] || plans.regular;
      const workEarned = quarterPlan.income || 0;
      extraEarnings += workEarned;
      const newExtraTaxes = age < 18 ? 0 : tax(taxableIncome + extraEarnings) - taxes;
      const quarterTax = taxes / 4 + newExtraTaxes - extraTaxes;
      extraTaxes = newExtraTaxes;
      quarterBalance += quarterPlan.balance || 0;
      let event = quarter === eventQuarter ? eventValue : 0;
      const cut = Math.min(everyday / 4, quarterPlan.cut || 0);
      const dayToDay = everyday / 4 - cut;
      quarterExpenseDelta -= cut;
      const housingCost = housing / 4 + mortgagePayment / 4;
      const school = quarter % 2 === 0 ? (tuition - grant) / 2 : 0;
      const autoInterest = next.carLoan * yearlyAutoAPR / 4;
      const loanDue = next.carLoan + autoInterest;
      const autoBill = quarter === 3 && next.car?.years >= 3 ? loanDue : Math.min(carInstallment(yearlyAutoAPR), loanDue);
      next.carLoan = Math.max(0, next.carLoan + autoInterest - autoBill);
      carInterest += autoInterest;
      carPayments += autoBill;
      const purchase = quarter === 0 ? (d.cost || 0) - Math.min(0, homeFlow) - Math.min(0, carFlow) : 0;
      const earnings = regularIncome / 4 + (quarter === 2 ? d.income || 0 : 0)
        + (quarter === 0 ? Math.max(0, homeFlow) + Math.max(0, carFlow) + depositRefund : 0)
        + Math.max(0, event) + (quarter === 2 ? birthday : 0) + workEarned;
      if (age < 18 && event < 0) {
        const payable = Math.min(-event, Math.max(0, next.cash + earnings - purchase) + (s.autoEmergency !== false ? next.savings : 0));
        quarterExpenseDelta += payable + event;
        event = -payable;
      }
      const regularBills = dayToDay + housingCost + school + purchase + transport / 4 + autoBill + work.costs / 4
        + premiums / 4 + (quarter === 0 ? moveInDeposit : 0) + (quarter === 1 ? registrationFee : 0)
        + (quarter === 2 ? billRenewal : 0) - Math.min(0, event);
      if (quarter === 3) holiday = age < 18
        ? Math.min(holidayTarget(s), Math.max(0, next.cash + earnings - regularBills) + (next.buckets.holiday || 0)) : holidayTarget(s);
      const bills = regularBills + (quarter === 3 ? holiday : 0);
      const bucketUsed = quarter === 0 ? useBucket(next, "move", moveInDeposit)
        : quarter === 1 ? useBucket(next, "car", registrationFee)
          : quarter === 3 ? useBucket(next, "holiday", holiday) : 0;
      const interest = newDebt * unsecuredAPR / 4;
      newDebt += interest;
      newInterest += interest;
      next.invested *= 1 + quarterlyReturn;
      next.cash += earnings + bucketUsed - bills - quarterTax;
      const card = creditQuarter(next);
      cardInterest += card.interest;
      latePayments += card.late;
      const emergency = s.autoEmergency !== false && event < 0
        ? Math.min(next.savings, -event, Math.max(0, -next.cash)) : 0;
      next.savings -= emergency;
      next.cash += emergency;
      emergencyUsed += emergency;
      const bankInterest = next.savings * savingsQuarterlyRate;
      next.savings += bankInterest;
      savingsInterest += bankInterest;
      const withdrawal = Math.min(Math.max(0, -next.cash), next.invested);
      next.invested -= withdrawal;
      next.cash += withdrawal;
      investedFlow -= withdrawal;
      const retirementWithdrawal = age >= 60 ? Math.min(Math.max(0, -next.cash), next.retirementFund) : 0;
      next.retirementFund -= retirementWithdrawal;
      next.cash += retirementWithdrawal;
      const borrowed = Math.max(0, -next.cash);
      cashDraw += borrowed;
      newDebt += borrowed;
      next.cash += borrowed;
      const repaid = Math.min(next.cash, newDebt);
      newDebt -= repaid;
      next.cash -= repaid;
      const saved = Math.min(next.cash, quarterPlan.reserve || 0);
      next.cash -= saved;
      next.savings += saved;
      const moveSaved = Math.floor(Math.min(next.cash, quarterPlan.moveFund || 0) * 100) / 100;
      next.cash -= moveSaved;
      if (moveSaved) next.buckets.move = cents((next.buckets.move || 0) + moveSaved);
      const leisure = next.cash >= (quarterPlan.leisure || 0) ? quarterPlan.leisure || 0 : 0;
      next.cash -= leisure;
      if (leisure) quarterBalance += 2;
      quarterExpenseDelta += leisure;
      const remainingMortgage = mortgageStart + (next.mortgage - mortgageStart) * (quarter + 1) / 4;
      quarters.push({ earnings, bills: bills + leisure, dayToDay, housing: housingCost, school, purchase, event,
        eventLabel: quarter === eventQuarter ? eventLabel : "", openingNotes: quarter === 0 ? openingNotes : [],
        plan: quarterPlan.title, saved, moveSaved, moveFund: next.buckets.move || 0,
        leisure, leisurePlanned: quarterPlan.leisure || 0, workEarned, cut, savings: next.savings,
        debt: next.debt + newDebt + remainingMortgage + next.carLoan + (next.card?.balance || 0),
        birthday: quarter === 2 ? birthday : 0, holiday: quarter === 3 ? holiday : 0,
        moveInDeposit: quarter === 0 ? moveInDeposit : 0, depositRefund: quarter === 0 ? depositRefund : 0,
        registration: quarter === 1 ? registrationFee : 0, renewal: quarter === 2 ? billRenewal : 0,
        premiums: premiums / 4, bucketUsed, retirementWithdrawal,
        aid: quarter % 2 === 0 ? grant / 2 : 0, workCosts: work.costs / 4, card,
        transport: transport / 4, carPayment: autoBill, taxes: quarterTax, emergency, borrowed, withdrawal, repaid, interest, cash: next.cash });
    }

    if (emergencyUsed > 0) notes.push("Your emergency fund covered $" + cents(emergencyUsed).toLocaleString("en-US") + " of an unexpected bill.");
    if (birthday) notes.push("You received $" + birthday + " in birthday gifts.");
    if (latePayments) notes.push("You missed " + latePayments + " credit card payment" + (latePayments === 1 ? "." : "s."));
    expenses += holiday + cardInterest + quarterExpenseDelta;
    income += extraEarnings;

    const debtInterest = s.debt * unsecuredAPR + newInterest;
    next.debt = s.debt * (1 + unsecuredAPR) + newDebt;
    const totalTaxes = taxes + extraTaxes;
    const surplus = income + birthday - totalTaxes - expenses - mortgagePayment - carPayments - newInterest;
    const minimum = Math.min(s.debt * (1 + unsecuredAPR), next.cash, Math.max(0, surplus) * .18);
    next.debt -= minimum;
    next.cash -= minimum;
    const planTarget = Math.round(takeHomePay(wages + extraEarnings, taxableIncome + extraEarnings) * (s.debtRate || 0) / 100);
    const extraByDebt = {};
    const planPaid = planTarget && totalDebt(next) ? payPrincipal(next, planTarget, extraByDebt) : 0;
    if (d.payDebt) extraPayment = payPrincipal(next, 6000, extraByDebt);

    const surplusAfterDebt = surplus - minimum - planPaid - extraPayment;
    const matchedContribution = Math.max(0, Math.min(next.cash, surplusAfterDebt, packagePay.contribution));
    next.cash -= matchedContribution;
    next.retirementFund += matchedContribution * 2;
    const annualSurplus = surplusAfterDebt - matchedContribution;
    const fundGap = (s.monthlySavings || 0) > 0 ? emergencyGoal(next).target - next.savings : 0;
    const automaticSavings = Math.max(0, Math.min(next.cash, annualSurplus, fundGap, (s.monthlySavings || 0) * 12));
    next.cash -= automaticSavings;
    next.savings += automaticSavings;
    const investableSurplus = annualSurplus - automaticSavings;
    if (age >= 18 && !next.retired && !d.pauseInvesting && !d.payDebt && investableSurplus > 0) {
      const fraction = (d.invest ? Math.max(50, s.savingsRate) : s.savingsRate) / 100;
      const deposit = Math.min(next.cash, investableSurplus * fraction);
      next.cash -= deposit;
      next.invested += deposit;
      investedFlow += deposit;
    }

    if (next.study) {
      next.study--;
      if (!next.study) notes.push("You finished " + next.education.toLowerCase() + ".");
    }
    if (next.job && !next.study) next.salary = Math.round(next.salary * 1.02);
    for (const key of ["invested", "debt", "mortgage"]) next[key] = Math.round(next[key]);
    next.cash = cents(next.cash);
    next.retirementFund = cents(next.retirementFund);
    next.savings = cents(next.savings);
    next.carLoan = Math.round(next.carLoan * 100) / 100;
    if (next.car) next.car = { years: next.car.years + 1, value: Math.round(next.car.value * .85) };

    next.age++;
    next.totals.income += Math.round(income + birthday);
    next.totals.taxes += Math.round(totalTaxes);
    next.history = [...s.history, { age: next.age, worth: netWorth(next) }];
    const timeTradeoff = ({ lemonade: -4, camp: 3, save: 5, work: -8, shift: -12, gig: -8, train: -4 })[choiceId] || 0;
    const balance = Math.max(0, Math.min(100, (age < 18 ? 70 : budgets[next.budget].balance)
      + timeTradeoff + quarterBalance + (d.balance || 0) - work.time - (age < 18 ? 0 : plan.balanceCost) + (next.retired ? 5 : 0) + (next.car ? 8 : 0)));
    next.totals.balance = (s.totals.balance || 0) + balance;
    next.totals.balanceYears = (s.totals.balanceYears || 0) + 1;
    next.log = [...s.log, {
      age, decision: selected.title, income: Math.round(income + birthday), taxes: Math.round(totalTaxes),
      expenses: Math.round(expenses), debtPayment: Math.round(minimum + extraPayment + planPaid),
      debtInterest: Math.round(debtInterest), mortgage: Math.round(mortgagePayment),
      investedFlow: Math.round(investedFlow), market, worth: netWorth(next), notes, quarters, balance, cashDraw,
      planTarget, planPaid, extraByDebt, carPayments, carInterest, transport, indexReturn,
      birthday, holiday: cents(holiday), moveInDeposit, aid: grant, scholarship: d.scholarship ? grant : 0,
      workRevenue: work.revenue, workCosts: work.costs,
      matchedContribution: cents(matchedContribution), insurerPaid, premiums, renewalAvoided: s.cancelRenewalAge === age ? renewalCost(s) : 0,
      cardInterest: cents(cardInterest), latePayments,
      emergencyUsed: cents(emergencyUsed), savingsInterest: cents(savingsInterest),
      automaticSavings: cents(automaticSavings), spendingSavings: age < 18 ? 0 : plan.annualSavings,
      cashChange: next.cash - s.cash, investmentChange: next.invested + next.retirementFund + shareValue(next) - s.invested - (s.retirementFund || 0) - shareValue(s),
      debtChange: totalDebt(next) - totalDebt(s), worthChange: netWorth(next) - netWorth(s)
    }];
    return next;
  }

  function isSave(s) {
    if (!s || s.version !== 1 || !Number.isInteger(s.age) || s.age < 10 || s.age > 70) return false;
    const balances = ["cash", "debt", "invested", "home", "mortgage", "study", "skills", "salary", "savingsRate"];
    if (!balances.every(key => Number.isFinite(s[key]) && s[key] >= 0) || s.savingsRate > 100) return false;
    if (s.savings !== undefined && (!Number.isFinite(s.savings) || s.savings < 0)) return false;
    if (s.autoEmergency !== undefined && typeof s.autoEmergency !== "boolean") return false;
    if (s.monthlySavings !== undefined && (!Number.isSafeInteger(s.monthlySavings) || s.monthlySavings < 0)) return false;
    if (s.spendingHabits !== undefined && (!Array.isArray(s.spendingHabits)
      || new Set(s.spendingHabits).size !== s.spendingHabits.length
      || !s.spendingHabits.every(id => typeof id === "string" && Object.hasOwn(spendingHabits, id)))) return false;
    if (s.debtRate !== undefined && (!Number.isInteger(s.debtRate) || s.debtRate < 0 || s.debtRate > 100)) return false;
    if (s.debtStrategy !== undefined && !Object.hasOwn(debtStrategies, s.debtStrategy)) return false;
    if (s.localBudget !== undefined && typeof s.localBudget !== "boolean") return false;
    if (s.insurance !== undefined && !Object.hasOwn(insurancePlans, s.insurance)) return false;
    if (s.jobPackage !== undefined && !Object.hasOwn(jobPackages, s.jobPackage)) return false;
    if (s.retirementFund !== undefined && (!Number.isFinite(s.retirementFund) || s.retirementFund < 0)) return false;
    if (s.cancelRenewalAge !== undefined && !Number.isInteger(s.cancelRenewalAge)) return false;
    if (s.buckets !== undefined && (!s.buckets || typeof s.buckets !== "object" || Array.isArray(s.buckets)
      || !Object.entries(s.buckets).every(([id, value]) => Object.hasOwn(bucketNames, id) && Number.isFinite(value) && value >= 0))) return false;
    if (s.rentDeposit !== undefined && (!Number.isFinite(s.rentDeposit) || s.rentDeposit < 0)) return false;
    if (s.holidayBudget !== undefined && (!Number.isSafeInteger(s.holidayBudget) || s.holidayBudget < 0 || s.holidayBudget > 10000)) return false;
    if (s.workPlan !== undefined && !Object.hasOwn(workPlans, s.workPlan)) return false;
    if (s.lastRaiseRequest !== undefined && !Number.isInteger(s.lastRaiseRequest)) return false;
    if (s.carAPR !== undefined && ![.06, .08, .12].includes(s.carAPR)) return false;
    if (s.card && (typeof s.card.active !== "boolean" || !Object.hasOwn(creditModes, s.card.mode)
      || !Number.isFinite(s.card.balance) || s.card.balance < 0 || (!s.card.active && s.card.balance > 0)
      || !Number.isFinite(s.card.utilization) || s.card.utilization < 0 || !Array.isArray(s.card.payments)
      || s.card.payments.length > 24 || !s.card.payments.every(paid => typeof paid === "boolean"))) return false;
    if (s.car && (!Number.isInteger(s.car.years) || s.car.years < 0 || !Number.isFinite(s.car.value) || s.car.value < 0)) return false;
    if (s.carLoan !== undefined && (!Number.isFinite(s.carLoan) || s.carLoan < 0 || (s.carLoan > 0 && !s.car))) return false;
    if (s.exchange && !validExchange(s.exchange, s.age)) return false;
    if (!Object.hasOwn(budgets, s.budget) || !Object.hasOwn(portfolios, s.portfolio)) return false;
    if (typeof s.education !== "string" || typeof s.job !== "string" || typeof s.retired !== "boolean") return false;
    if (!s.totals || !["income", "taxes", "events", "rejections"].every(key => Number.isFinite(s.totals[key]))) return false;
    if (s.playerGoal !== undefined && (!s.playerGoal || !Object.hasOwn(playerGoals, s.playerGoal.id)
      || !Number.isSafeInteger(s.playerGoal.target) || s.playerGoal.target < 1 || s.playerGoal.target > 1000000
      || !Number.isFinite(s.playerGoal.baseline) || s.playerGoal.baseline < 0
      || (s.playerGoal.id === "debt" && s.playerGoal.target > s.playerGoal.baseline))) return false;
    if (s.lastQuarterReplay !== undefined && (!Array.isArray(s.lastQuarterReplay) || s.lastQuarterReplay.length > 6
      || !s.lastQuarterReplay.every(item => item && typeof item.id === "string" && typeof item.title === "string"
        && ["cash", "savings", "debt", "moveFund"].every(key => Number.isFinite(item[key]) && item[key] >= 0)))) return false;
    if (s.year !== undefined && (!s.year || s.age >= 70 || !Number.isInteger(s.year.seed) || s.year.seed < 0 || s.year.seed > 4294967295
      || (s.year.shared !== undefined && s.year.shared !== true)
      || !Array.isArray(s.year.plans) || s.year.plans.length > 3
      || !s.year.plans.every(plan => Object.hasOwn(quarterChoices(s), plan))
      || !decision(s).choices.some(option => option.id === s.year.decisionId && !option.locked))) return false;
    if (!["balance", "balanceYears"].every(key => s.totals[key] === undefined || Number.isFinite(s.totals[key]))) return false;
    return Array.isArray(s.history) && s.history.length === s.age - 9
      && s.history.every(entry => entry && Number.isFinite(entry.age) && Number.isFinite(entry.worth))
      && Array.isArray(s.log) && s.log.length === s.age - 10
      && s.log.every(entry => entry && typeof entry.decision === "string"
        && Array.isArray(entry.notes) && entry.notes.every(note => typeof note === "string")
        && ["age", "income", "taxes", "expenses", "debtPayment", "debtInterest", "mortgage", "investedFlow", "market", "worth"]
          .every(key => Number.isFinite(entry[key]))
        && (entry.quarters === undefined || (Array.isArray(entry.quarters) && entry.quarters.length === 4
          && entry.quarters.every(q => q && ["earnings", "bills", "dayToDay", "housing", "school", "purchase", "event",
            "taxes", "borrowed", "withdrawal", "repaid", "interest", "cash"].every(key => Number.isFinite(q[key])))
          && ["balance", "cashDraw", "cashChange", "investmentChange", "debtChange", "worthChange"]
            .every(key => Number.isFinite(entry[key])))));
  }

  function validExchange(book, age) {
    const validPrices = prices => prices && Object.keys(securities).every(id => Number.isSafeInteger(prices[id]) && prices[id] > 0);
    return validPrices(book.prices) && Number.isFinite(book.realized) && book.holdings
      && Object.entries(book.holdings).every(([id, p]) => Object.hasOwn(securities, id) && p
        && Number.isSafeInteger(p.shares) && p.shares > 0 && Number.isFinite(p.basis) && p.basis >= 0)
      && Array.isArray(book.history) && book.history.length > 0 && book.history.length <= 61
      && book.history.at(-1)?.age === age && book.history.every(entry => entry && Number.isInteger(entry.age)
        && typeof entry.news === "string" && validPrices(entry.prices));
  }

  function preview(s, id) {
    const option = decision(s).choices.find(item => item.id === id && !item.locked);
    if (!option || s.age >= 70) return null;
    const estimate = approved => settle(s, id, null, { approved });
    const base = estimate(false);
    const log = base.log.at(-1);
    let graduation = null;
    if (option.detail.study) {
      let student = base;
      while (student.study) student = settle(student, "study", null, { approved: false });
      graduation = { age: student.age, debt: student.debt };
    }
    return {
      log, graduation, odds: option.detail.odds,
      improved: option.detail.odds ? estimate(true).log.at(-1) : null
    };
  }

  function canRepeat(s, id) {
    if (s.age >= 70) return false;
    const prompt = decision(s);
    return ((prompt.icon === "chart" && ["buffer", "invest"].includes(id))
      || (s.retired && prompt.icon === "sun" && ["quiet", "steady", "enjoy"].includes(id)));
  }

  function repeat(s, id, random = Math.random) {
    if (!canRepeat(s, id)) return s;
    let next = s;
    for (let years = 0; years < 3 && canRepeat(next, id); years++) {
      const previous = next;
      next = settle(next, id, random);
      const log = next.log.at(-1);
      if (next.age === 67 || chapter(previous.age) !== chapter(next.age)
        || log.notes.length || log.cashDraw > 0 || (previous.invested > 0 && log.market < -.10)
        || (shareValue(previous) > 0 && log.indexReturn < -.10)) break;
    }
    return next;
  }

  const api = { chapters, budgets, portfolios, securities, exchange, marketSnapshot, trade, shareValue, totalDebt,
    savingsAPY, transferSavings, emergencyGoal, spendingHabits, spendingPlan, payday, paydayCash, paydaySurprise,
    debtStrategies, loanTerms, debtExample, debtPriority, compareDebtPayoff,
    creditTerms, creditModes, creditScore, changeCard, carOffer, localCosts, workPlans, holidayTarget,
    bucketNames, bucketTargets, bucketTransfer, bucketsTotal, jobPackages, packageQuote, insurancePlans, insuranceQuote, renewalCost,
    transportCost, takeHomePay, chapter, newGame, netWorth, tax, annualLiving, retirement,
    decision, settle, preview, canRepeat, repeat, isSave, quarterChoices, beginYear, advanceQuarter, yearProgress,
    playerGoals, canChangeGoal, setPlayerGoal, playerGoalProgress, quarterReplayOptions, compareQuarter };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.LifeStax = api;
})(globalThis);
