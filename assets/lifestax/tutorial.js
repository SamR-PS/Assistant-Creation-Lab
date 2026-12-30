(function (root) {
  "use strict";

  const topics = [
    { id: "start", title: "How to play LifeStax", keys: "start beginner controls help turn", steps: [
      "Choose a yearly direction on the Dashboard. Select an option to see estimated changes to cash and debt before you start.",
      "Play four quarters. Each quarter gives you a choice about work, spending, or savings. Check what came in, what went out, and whether you needed to borrow.",
      "Your age goes up after quarter four. Check Last year for the full recap, then choose your direction for the next year."
    ] },
    { id: "my-life", title: "Compare college and career plans", keys: "real age major community college university transfer tuition books scholarship fafsa grants aid internships jobs", steps: [
      "Open Plan My Life from the Dashboard. Enter your age, planned major, and years of school left. Use zero community college years to view the university path on its own.",
      "Replace the example costs and aid with annual figures for your schools. Grants and scholarships lower the price. A loan covers a bill now and adds a balance you repay later.",
      "After comparing paths, start the first-semester challenge. Play through bills due before aid, then replay the same situation to compare cash needed on time and debt at graduation.",
      "Try another job search outcome to see how a delayed offer changes your first year after graduation."
    ] },
    { id: "rival", title: "Play against the computer", keys: "computer rival opponent compare compete match score", steps: [
      "Open Play against the computer from the Dashboard before starting a year. Both paths begin from your current balances and opportunities.",
      "Finish each year to see the computer’s decisions. Both paths share the same market prices, and each path can have different bills and opportunities.",
      "At age 70, open the recap from the retirement summary. Compare the final finances, then open any year to see the computer’s budget changes and quarterly choices."
    ] },
    { id: "quarters", title: "Understand a quarter’s results", keys: "calendar pay bills date receipts taxes age quarterly breakdown", steps: [
      "A quarter is three simulated months. Registration, tuition, birthdays, and holidays can show up in different quarters.",
      "Cash left is what you can still spend. Money moved to savings is still yours, and borrowing pays a bill today while leaving a balance to repay.",
      "Pick a money goal before your first quarter of the year. The takeaway shows your progress, and the quarter recap lets you compare another choice against the same events.",
      "Once you start a year, use quarterly choices to react. The annual settings and account controls are available again before you start the next year."
    ] },
    { id: "cash", title: "Cash, debt, and net worth", keys: "assets balance earning income owed", steps: [
      "Spending cash pays bills now. Savings and investments are separate balances that still count toward what you own.",
      "Debt is what you owe. Net worth subtracts everything you owe from what you own. Owning a valuable home can raise net worth even when cash is tight."
    ] },
    { id: "budget", title: "Set a budget and plan for payday", keys: "finances housing rent apartment deposit commute first paycheck taxes take home", steps: [
      "In Finances, use Budget to adjust regular costs. Pay & benefits compares salary, take-home pay, and employer benefits.",
      "Use the apartment challenge to see how a deposit and commute affect cash before payday. First 90 Days lets you practice with specific due dates."
    ] },
    { id: "saving", title: "Build an emergency fund", keys: "savings reserve APY interest move money deposit withdraw planned bills bucket", steps: [
      "Open Savings before starting a year to move money manually or set a savings target. During the year, the emergency savings choice can transfer available cash after bills.",
      "Use the emergency fund for surprises. Set aside money in a planned savings bucket for bills you know are coming, such as registration or holidays."
    ] },
    { id: "credit", title: "Use credit and pay down debt", keys: "APR loan avalanche snowball credit score minimum secured car insurance", steps: [
      "At 18, you can open a secured card in Credit if you have enough for the deposit. The results show what happens when you pay in full, pay the minimum, or miss a payment.",
      "Finances → Debt & insurance lets you choose a debt payoff order and compare the cost of different borrowing options."
    ] },
    { id: "investing", title: "Read the market and trade shares", keys: "stocks chart fund buy sell portfolio retirement return benchmark", steps: [
      "Use Investing → Market to choose a symbol and move across the price chart. The reading below the chart explains the selected point.",
      "Use Buy & sell between years. Check what the business does, how much of your trading account it would represent, and the cash your order leaves for upcoming bills.",
      "Use Market lab to forecast a range from earnings and rates, then reveal a possible result. Try Retirement accounts to see how taxes, a workplace match, time, and fees affect a Roth IRA or traditional 401(k)."
    ] },
    { id: "practice", title: "Practice a real-life decision", keys: "challenge job across town first 90 days roommate pay increase carpool apartment", steps: [
      "The Dashboard links to First 90 Days, the apartment challenge, and The Job Across Town. Each uses a separate practice budget.",
      "Try a different choice and compare the outcomes. The lessons work best when you can explain what changed in your own words."
    ] },
    { id: "saving-game", title: "Save your place or start over", keys: "checkpoint resume restart progress browser load reset", steps: [
      "Your progress saves in this browser after each step, including completed quarters. Reload to keep playing from where you stopped.",
      "Open Game menu to save or load a manual checkpoint. Starting a new game starts the main life again at age ten."
    ] }
  ];

  const context = {
    dashboard: "start", finances: "budget", savings: "saving", credit: "credit", investing: "investing",
    guide: "practice", apartment: "budget", story: "practice", timeline: "quarters", glossary: "start", myLife: "my-life", rival: "rival"
  };

  function search(value) {
    const words = value.toLowerCase().match(/[a-z0-9]+/g) || [];
    return topics.filter(topic => {
      const text = [topic.title, topic.keys, ...topic.steps].join(" ").toLowerCase();
      return words.every(word => text.includes(word));
    });
  }

  root.LifeStaxTutorial = { topics, context, search };
})(globalThis);
