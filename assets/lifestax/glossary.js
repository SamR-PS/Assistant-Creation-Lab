(function (root) {
  "use strict";

  const topics = {
    budget: "Budgeting",
    work: "Pay and taxes",
    savings: "Savings and insurance",
    credit: "Credit and debt",
    housing: "Housing and cars",
    investing: "Investing and retirement"
  };

  const groups = {
    budget: [
      ["Assets", "Things you own that have financial value.", "Your cash, savings, shares, and car value all count as assets."],
      ["Arrears", "Payments that are overdue and still owed.", "In First 90 Days, the next paycheck pays overdue essentials before adding to spending cash.", "overdue late bills delinquent"],
      ["Budget", "A plan for where your income will go.", "In Finances, try sharing rent or cutting subscriptions and see how the plan changes your bills.", "spending plan"],
      ["Cash flow", "The amount and timing of money coming in and going out.", "In First 90 Days, you can have enough income over the month and still be short on rent day."],
      ["Essentials", "Costs you need to cover to live and work, such as food, housing, utilities, and transportation.", "In Make It to Payday, groceries and transport are due before dinner with friends.", "needs necessities"],
      ["Fixed expense", "A bill that stays about the same over the period you’re budgeting for.", "Your rent is a fixed expense for the term of a lease."],
      ["Liabilities", "Financial obligations you owe, such as loan balances and unpaid bills.", "Your car loan and credit card balance reduce your net worth.", "debts obligations"],
      ["Net worth", "What you own minus what you owe.", "With $2,000 in assets and $700 in debts, your net worth is $1,300."],
      ["Opportunity cost", "The value of the next best option you give up when you choose something.", "An extra shift brings in money and takes an afternoon you could have spent studying or resting."],
      ["Surplus", "Money left after expenses and required payments.", "LifeStax can move part of your surplus into savings at year-end.", "leftover positive cash flow"],
      ["Shortfall", "The gap between what you owe and the money available to pay it.", "If rent is $900 and you have $650 available, your shortfall is $250.", "deficit gap"],
      ["Unit price", "The price of one comparable unit, such as one ounce of food.", "In Finances, an 18-ounce bag for $5.40 costs 30¢ per ounce.", "per ounce comparison shopping"],
      ["Variable expense", "A bill that changes with usage, prices, or choices.", "Your grocery total can vary even when rent stays the same."],
      ["Wants", "Optional purchases or experiences that can improve your life.", "LifeStax lets you choose dinner out, a cheaper meal with friends, or waiting until payday.", "discretionary spending"]
    ],
    work: [
      ["Business profit", "Sales revenue minus the expenses of earning it.", "The lemonade stand earns a $40 profit from $55 in sales and $15 in supplies.", "side gig freelancer profit"],
      ["Gross pay", "Pay before taxes and other paycheck deductions.", "A $34,000 salary is $34,000 in annual gross pay.", "income salary before tax"],
      ["Marginal tax rate", "The tax rate on the next dollar of taxable income.", "A raise can move some dollars into a higher band while earlier dollars keep their existing rates.", "tax bracket progressive taxes"],
      ["Net pay", "The amount you take home after paycheck deductions.", "First Paycheck uses simulated income tax to estimate how much is available to spend.", "take-home take home net income paycheck"],
      ["Payroll deductions", "Amounts taken out of gross pay, such as tax withholding or benefit contributions.", "Check the difference between gross and take-home pay before budgeting rent.", "withholding paycheck deductions"],
      ["Raise", "An increase to your pay rate.", "An approved request in LifeStax increases base salary. Extra shifts increase earnings for the year."],
      ["Revenue", "Money a business receives from sales before subtracting expenses.", "$55 in lemonade sales is revenue even if the stand spends $15 on supplies."],
      ["Scholarship", "Education funding awarded under stated eligibility rules, usually without repayment when you meet those rules.", "A successful merit scholarship application in LifeStax applies up to $4,000 toward tuition.", "merit financial aid"],
      ["Grant", "Funding typically given for a specific purpose, with repayment generally unnecessary if the conditions are met.", "A simulated grant cuts the tuition amount you need to pay."],
      ["Tax withholding", "Tax taken out of a paycheck and paid on your behalf toward the amount you owe.", "The first-paycheck lesson shows why a tax set-aside reduces the cash you can spend.", "paycheck taxes tax set aside"],
      ["Take-home estimate", "An estimate of the amount of income you can spend after modeled deductions.", "LifeStax uses simplified income tax. A real pay stub can also show payroll taxes and other deductions.", "take home net pay real paycheck"],
      ["Taxable income", "The portion of income used to calculate income tax after applicable adjustments and deductions.", "LifeStax applies its own allowance and rates to calculate simulated income tax.", "tax base"]
    ],
    savings: [
      ["APY", "Annual percentage yield. The percentage a savings account would earn over a year, including compounding at its stated rate.", "At the simulated 3% APY, $100 left untouched earns $3 over a year.", "annual percentage yield savings interest"],
      ["Compounding", "Earning interest on your starting money and on interest already added.", "When quarterly savings interest stays in the account, it can earn interest in later quarters.", "compound interest"],
      ["Deductible", "The amount you pay toward covered costs before the policy begins paying for those costs, subject to the policy terms.", "In LifeStax, the lower-deductible plan leaves you with $350 of a covered $1,450 medical bill, plus premiums.", "insurance out of pocket"],
      ["Emergency fund", "Cash set aside for an unavoidable surprise or a loss of income.", "In First 90 Days, emergency savings can cover the gap on an urgent car repair.", "rainy day buffer cash reserve"],
      ["Insurance claim", "A request for an insurer to pay for an event covered by your policy.", "The simulated medical plan can cover part of a surprise bill after your deductible."],
      ["Insurance premium", "The price you pay to keep insurance coverage in place.", "LifeStax charges premiums each quarter, including quarters without a medical claim.", "insurance payment"],
      ["Interest", "Money paid for using borrowed funds, or money earned for holding funds in an account.", "Your savings earn interest. Carrying an unpaid card balance can cost interest."],
      ["Interest rate", "The percentage used to calculate interest on a balance for a stated period.", "On a simple example balance of $1,000 at 5% for a year, the interest is $50. Actual loans can charge as the balance changes."],
      ["Liquidity", "How quickly an asset can become spendable cash with little cost or loss.", "Savings can cover a surprise bill quickly. A house typically takes longer to turn into cash.", "liquid cash available"],
      ["Savings bucket", "Money set aside for a planned cost or goal.", "Set aside $20 per month to prepare for a $240 annual registration bill.", "sinking fund earmark planned savings"],
      ["Savings target", "An amount you plan to set aside for a goal.", "The game can save from available year-end surplus until your emergency fund reaches its target.", "automatic savings pay yourself first"]
    ],
    credit: [
      ["APR", "Annual percentage rate. An annualized measure of the cost of borrowing, calculated under rules that vary by product.", "LifeStax quotes APR on a car loan. Compare it with the full term and total amount paid.", "annual percentage rate borrowing interest"],
      ["Credit limit", "The maximum amount a card issuer lets you borrow on the card.", "The simulated secured card starts with a $200 limit.", "borrowing limit"],
      ["Credit report", "A record of credit accounts and reported payment activity.", "Think of the game’s card payment record as practice reading the kinds of activity that can show up on a report."],
      ["Credit score", "A number a scoring model uses to estimate credit risk from information in a credit report.", "The Credit tab starts without a score and shows how simulated payments and balances affect it.", "fico credit rating"],
      ["Credit utilization", "The percentage of your credit limit currently reported as used.", "A $20 balance on a $200 limit is 10% utilization.", "balance limit ratio"],
      ["Debt avalanche", "Pay the required minimums, then put extra money toward the highest interest rate first.", "Compare it with the snowball in Finances using the same debts and payment budget.", "highest apr interest first"],
      ["Debt snowball", "Keep up with minimums and put extra money toward the smallest eligible balance first.", "Ramsey’s version focuses on non-mortgage debts. The comparison shows how quickly the first balance is cleared.", "dave ramsey smallest balance first baby steps"],
      ["Down payment", "Part of a purchase price you pay upfront. It reduces the amount you need to borrow.", "A $2,000 down payment on a $10,000 car leaves $8,000 to finance before any fees.", "upfront payment"],
      ["Minimum payment", "The smallest amount due on a bill by its deadline to keep the account current for that billing period.", "Paying the card minimum can leave a balance that continues to accrue interest.", "monthly minimum"],
      ["Principal", "The original amount borrowed or the part of the balance to which interest is applied.", "An extra principal payment lowers the balance used to calculate future interest.", "loan balance"],
      ["Secured credit card", "A credit card backed by a refundable deposit, subject to the card agreement.", "LifeStax lets you open one at age 18 with a $200 deposit.", "credit building starter card"],
      ["Statement balance", "The amount a card issuer lists as owed at the close of a billing cycle.", "In the simulated card, paying it in full on time avoids purchase interest.", "pay in full bill"],
      ["Unsecured debt", "A debt without a specific pledged asset backing it.", "The game tracks unsecured borrowing separately from the mortgage and car loan.", "personal loan"]
    ],
    housing: [
      ["Car registration", "Official registration of a vehicle, usually renewed on a schedule for a fee.", "LifeStax charges a simulated $240 registration bill in quarter two when you own a car.", "vehicle renewal annual bill"],
      ["Depreciation", "A decrease in an asset’s value over time.", "Your car can be worth less after a year even as you pay down its loan.", "resale value"],
      ["Home equity", "The value of a home minus debt secured by it.", "A $210,000 home with a $170,000 mortgage has $40,000 in equity.", "property value ownership"],
      ["Late fee", "A charge for missing a payment deadline, subject to the agreement and applicable rules.", "The First 90 Days lease adds one simulated $25 fee per month when any rent is late.", "arrears penalty"],
      ["Lease", "An agreement that sets the terms for renting a property or using an asset for a period.", "Check due dates, deposits, and what it costs to leave early in the move-in lesson.", "rent agreement"],
      ["Loan amortization", "The process of paying off a loan over time, with each scheduled payment covering interest and reducing principal according to the loan terms.", "The car loan’s quarterly payments generally reduce the balance over four years.", "installments repayment schedule"],
      ["Loan term", "How long the loan is scheduled to take to repay.", "The LifeStax car loan is scheduled over four years. The term helps determine the payment and total interest.", "repayment duration"],
      ["Mortgage", "A loan secured by a property.", "Buying a home adds both the home’s value and a mortgage balance to your finances.", "home loan"],
      ["Rental deposit", "Money a landlord holds under a lease that may be returned, subject to the lease and applicable rules.", "The Pittsburgh profile charges a simulated refundable deposit equal to one month’s rent.", "security deposit move-in"],
      ["Total cost of ownership", "The full cost of buying, using, and eventually selling an item.", "Compare purchase price, financing, fuel, insurance, repairs, registration, and expected resale value.", "car cost lifetime fees"]
    ],
    investing: [
      ["401(k)", "A U.S. employer-sponsored retirement plan. Traditional employee contributions generally reduce current federal taxable income. Roth contributions use after-tax money.", "Use the retirement comparison to see how an employer match and withdrawal taxes can change the result.", "401k workplace retirement"],
      ["Benchmark", "A standard used to compare how an investment performs.", "The stock chart uses MKT, the simulated broad-market fund, as its benchmark.", "index comparison"],
      ["Capital gain or loss", "The gain or loss from the difference between an asset’s purchase cost and its sale proceeds.", "Buying a share for $30 and selling it for $36 gives a $6 gain before any fees or taxes.", "realized gain profit"],
      ["Cost basis", "The amount used as the starting point for calculating a gain or loss, often based on purchase price.", "LifeStax shows your average price paid for the shares you still own.", "average price paid cost per share"],
      ["Diversification", "Spreading money across different investments to reduce dependence on one holding.", "LifeStax’s broad-market fund spreads exposure across businesses. Its price can still fall.", "spread risk"],
      ["Dividend", "A payment a company or fund makes to investors who hold its shares.", "A $2 dividend adds to total return alongside the change in share price."],
      ["Drawdown", "A drop from a previous peak in an investment’s value.", "A drop from $100 to $80 is a 20% drawdown. Recovering from $80 to $100 takes a 25% rise.", "market loss recovery dip"],
      ["Employer match", "Money an employer contributes to retirement savings based on how much you contribute and the plan’s rules.", "The match job in LifeStax contributes a dollar for each dollar you save under the simulated limit.", "retirement contribution 401k 401(k) benefits"],
      ["Expense ratio", "The annual operating costs of a fund as a percentage of its assets.", "Try a higher annual fee in the retirement comparison to see its effect over time.", "fund fee"],
      ["Index fund", "A fund designed to follow a market index, which tracks a basket of investments.", "MKT is the fictional broad-market fund you can buy and compare with individual stocks.", "market index benchmark etf"],
      ["Inflation", "A rise in prices over time that reduces what a given amount of money can buy.", "Investing’s inflation scenario illustrates how prices and interest rates can put pressure on a portfolio."],
      ["Pension", "Retirement income paid under a plan’s eligibility rules.", "The simulated pension starts at age 67. Real eligibility and amounts depend on the program."],
      ["Portfolio", "The investments you own as a group.", "Your portfolio can include individual companies, the broad-market fund, and automatic investments.", "holdings asset allocation"],
      ["Price-to-earnings ratio", "Share price divided by earnings per share.", "A $100 share with $5 of earnings per share trades at 20 times earnings.", "pe p e multiple valuation eps"],
      ["Return", "A gain or loss on an investment, commonly expressed as a percentage of its starting value.", "The chart rebases returns to the first year of the range you select.", "percent gain performance"],
      ["Risk tolerance", "How much investment loss or fluctuation you’re comfortable accepting in pursuit of possible gains.", "Your investing choices can take more risk with long-term money while near-term bills stay covered by available cash."],
      ["Roth IRA", "A U.S. individual retirement account funded with after-tax money. Qualified withdrawals are generally federal-income-tax-free.", "Use the retirement comparison to explore how different tax rates today and at withdrawal affect the result.", "individual retirement account"],
      ["Share", "One unit of ownership in a company or fund.", "Buying a $32 share costs $32 of your game cash and gives you one share.", "stock equity"],
      ["Stock option", "A contract that gives its buyer the right to buy (call) or sell (put) at a set price, subject to the contract’s deadline and terms.", "In Market lab, change the price at expiration and see whether the contract earns back its premium.", "option call put premium strike expiration"],
      ["Unrealized gain or loss", "The change in value of an investment you still hold.", "A share bought for $32 and currently worth $35 has a $3 unrealized gain.", "open gain paper gain"],
      ["Volatility", "How much an investment’s price changes over time.", "Use the chart to see how a company’s price can swing more than the broad-market fund.", "market swings risk"],
      ["Vesting", "The process of earning ownership of benefits such as employer retirement contributions over time.", "Check how much of an employer match you can keep if you leave the job."],
      ["Withdrawal rate", "The share of a portfolio you take out over a period.", "The retirement summary illustrates a 4% annual withdrawal. Actual sustainable withdrawals depend on spending, time, and market returns.", "four percent 4% retirement income"]
    ]
  };

  const entries = Object.entries(groups).flatMap(([topic, items]) =>
    items.map(([term, definition, example, aliases = ""]) => ({ topic, term, definition, example, aliases })))
    .sort((a, b) => a.term.localeCompare(b.term, "en"));

  function normalize(value) {
    return value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }

  function search(query, topic = "all") {
    const text = normalize(query);
    const available = entries.filter(entry => topic === "all" || entry.topic === topic);
    if (!text) return available;
    const words = text.split(/\s+/);
    const matches = [];
    for (const entry of available) {
      const term = normalize(entry.term);
      const keywords = term + " " + normalize(entry.aliases);
      const full = keywords + " " + normalize(entry.definition + " " + entry.example);
      if (!words.every(word => full.includes(word))) continue;
      const relevance = term === text ? 0 : term.startsWith(text) ? 1 : words.every(word => keywords.includes(word)) ? 2 : 3;
      matches.push({ entry, relevance });
    }
    return matches.sort((a, b) => a.relevance - b.relevance).map(match => match.entry);
  }

  const api = { topics, entries, search };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.LifeStaxGlossary = api;
})(globalThis);
