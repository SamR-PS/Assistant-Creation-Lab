(function (root) {
  "use strict";

  const lab = root.InvestingLab;
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const dollars = value => money.format(Math.round(value) || 0);
  const signed = value => (value > 0 ? "+" : "") + dollars(value);
  const retirementFields = [
    ["salary", "Annual salary ($)", 50000, 10000, 300000, 1000],
    ["monthly", "Monthly take-home pay to set aside ($)", 200, 0, 500, 5],
    ["years", "Years you contribute", 30, 1, 50, 1],
    ["match", "Employer matches up to this % of pay", 4, 0, 10, 1],
    ["currentTax", "Estimated marginal income tax now (%)", 22, 0, 40, 1],
    ["retirementTax", "Illustrative income tax at withdrawal (%)", 22, 0, 40, 1],
    ["growth", "Illustrative annual growth before fees (%)", 6, -8, 12, .5],
    ["fee", "Annual fund fee (%)", .2, 0, 2, .05]
  ];
  let retirementSettings = Object.fromEntries(retirementFields.map(([key, , value]) => [key, value]));
  let scenario = "earnings";
  let forecast;
  let contract = "call";
  let expiration = 55;

  function detail(title, content) {
    return '<details class="year-report"><summary>' + title + '</summary>' + content + '</details>';
  }

  function forecastReport() {
    if (!forecast) return "";
    const { outcome, change, matched, actual, outcomes } = forecast;
    return '<div class="lesson"><strong>' + (matched ? 'Your forecast matched this draw' : 'This draw landed outside your forecast')
      + '</strong><p>The stock ended at ' + dollars(outcome.price) + ' (' + (change > 0 ? "+" : "") + change + '%). '
      + outcome.reason + ' ' + lab.directions[actual] + ' was one possible result.</p></div>'
      + '<table class="life-table"><thead><tr><th scope="col">Possible ending price</th><th scope="col">Earnings per share</th><th scope="col">Price / earnings</th></tr></thead><tbody>'
      + outcomes.map(item => '<tr><th scope="row">' + dollars(item.price) + (outcome === item ? ' · This draw' : '')
        + '</th><td>$' + item.eps.toFixed(2) + '</td><td>' + item.multiple + '×</td></tr>').join("")
      + '</tbody></table><p class="model-note">The lab samples three equally likely fictional outcomes for practice. Those odds belong to this exercise.</p>';
  }

  function optionsExample() {
    const result = lab.optionExample(contract, expiration);
    return '<strong>' + signed(result.net) + ' per contract at expiration</strong>'
      + '<p>Value ' + dollars(result.value) + ' less the ' + dollars(result.cost) + ' premium. Break-even is '
      + dollars(result.breakEven) + ' per share. Buying one contract in this example can lose the whole ' + dollars(result.cost) + ' premium.</p>';
  }

  function learn() {
    return '<div class="investing-grid investing-lessons"><section class="panel detail"><h2>Make a market forecast</h2>'
      + '<p>Use the clues to pick a range. Then reveal one possible outcome and see why the same clues can support different results.</p>'
      + '<form id="market-forecast-form" class="market-learning-form">'
      + '<label>Scenario<select name="scenario">' + Object.entries(lab.forecastCases).map(([key, item]) =>
        '<option value="' + key + '"' + (key === scenario ? ' selected' : '') + '>' + item.title + '</option>').join("") + '</select></label>'
      + '<p class="model-note" id="forecast-clues">' + lab.forecastCases[scenario].clues + '</p>'
      + '<label>Your price forecast<select name="direction" required><option value="">Choose a range</option>'
      + Object.entries(lab.directions).map(([key, name]) => '<option value="' + key + '">' + name + '</option>').join("")
      + '</select></label><button type="submit" class="primary">Reveal one outcome</button></form>'
      + '<div id="forecast-result" role="status">' + forecastReport() + '</div></section>'
      + '<section class="panel detail"><h2>What moves stock prices?</h2>'
      + detail("Prices and expectations", '<p>Buyers and sellers set the price when they trade. News changes what people expect a business to earn. A strong quarter can send a stock down if the market had priced in even better results.</p>')
      + detail("Read earnings and valuation together", '<p>Earnings per share (EPS) is profit per share. A $100 stock earning $5 per share trades at 20 times earnings. If EPS reaches $6 but investors pay only 16 times earnings, the price becomes $96. The lab uses this simple relationship to explore scenarios.</p>')
      + detail("Rates, inflation, and market cycles", '<p>Rates affect borrowing costs and what investors will pay for future profits. Inflation can squeeze margins and influence rates. Recessions, recoveries, and sector shifts affect businesses differently. Prices can turn before economic data does.</p>')
      + detail("Compare with a benchmark", '<p>Compare your stock and a broad fund over the same dates. Watch how much each fell from a peak, how long recovery took, and whether any gain came from one company or much of the market.</p>')
      + detail("Make a forecast you can change", '<p>Write down your upside case, downside case, and which new fact would change your mind. Compare that range with what you can afford to lose. Past prices and a single news story cannot reliably predict the next move.</p>')
      + '</section><section class="panel detail"><h2>Stock options, explained</h2><p>A call gives its buyer the right to buy at a set strike price. A put gives its buyer the right to sell at that strike. Both have a deadline and an upfront premium.</p>'
      + '<form id="stock-option-form" class="market-learning-form"><label>Contract type<select name="contract"><option value="call"'
      + (contract === "call" ? ' selected' : '') + '>Buy a call</option><option value="put"'
      + (contract === "put" ? ' selected' : '') + '>Buy a put</option></select></label><label>Stock price at expiration ($)'
      + '<input type="number" name="expiration" min="0" max="200" step=".01" required value="' + expiration + '"></label>'
      + '<button type="submit" class="save">Calculate payoff</button></form><div class="lesson" id="stock-option-result" role="status">' + optionsExample() + '</div>'
      + '<p class="model-note">Practice only · $50 strike, $3 premium per share, 100 shares per contract, before fees. The exercise values a bought option at expiration. Risk can be very different for option sellers.</p></section></div>';
  }

  function retirementReport() {
    const result = lab.retirementExample(retirementSettings);
    const rows = [
      ["Annual employee contribution", result.employee, retirementSettings.monthly * 12],
      ["Annual employer contribution", result.employer, 0],
      ["Balance before withdrawal taxes", result.traditional, result.roth],
      ["Illustrative amount after withdrawal taxes", result.traditionalAfterTax, result.roth]
    ];
    return '<p class="model-note">Same take-home pay cost for each account over ' + retirementSettings.years + ' years, '
      + dollars(result.personalCost) + ' total. Net annual return in this example is ' + result.netRate + '%.</p>'
      + '<table class="life-table"><thead><tr><th scope="col">What changes</th><th scope="col">Traditional 401(k)</th><th scope="col">Roth IRA</th></tr></thead><tbody>'
      + rows.map(([label, traditional, roth]) => '<tr><th scope="row">' + label + '</th><td>' + dollars(traditional) + '</td><td>'
        + dollars(roth) + '</td></tr>').join("") + '</tbody></table>';
  }

  function retirement() {
    return '<div class="investing-grid investing-lessons"><section class="panel detail retirement-lab"><h2>Compare retirement accounts</h2>'
      + '<p>Keep the same reduction in monthly take-home pay. Change the employer match, taxes, fees, or years and see what each account could leave you.</p>'
      + '<form id="retirement-lab-form" class="market-learning-form"><div class="retirement-inputs">'
      + retirementFields.map(([name, label, , min, max, step]) => '<label>' + label
        + '<input type="number" name="' + name + '" required min="' + min + '" max="' + max + '" step="' + step
        + '" value="' + retirementSettings[name] + '"></label>').join("")
      + '</div><button type="submit" class="primary">Compare accounts</button></form>'
      + '<div id="retirement-lab-result" role="status">' + retirementReport() + '</div>'
      + '<p class="model-note">U.S. teaching example in nominal dollars. Assumes end-of-year deposits, a dollar-for-dollar match up to the selected percentage, full vesting, a fixed return, and a qualified Roth withdrawal. Actual limits, eligibility, tax rates, and returns vary.</p></section>'
      + '<section class="panel detail"><h2>What each account does</h2>'
      + detail("Why a Roth IRA can matter", '<p>Contribute after-tax money, then let investments compound. Qualified withdrawals, including earnings, are generally federal-income-tax-free. This can be valuable when your tax rate is lower now than it may be later. Contribution limits and income eligibility apply. Regular contributions can generally be withdrawn tax- and penalty-free. For a typical retirement withdrawal of earnings to qualify, you must be at least 59½ and meet the five-year rule.</p>')
      + detail("Why a workplace 401(k) can matter", '<p>Payroll contributions make saving automatic. Traditional contributions generally reduce current federal taxable income, and withdrawals are generally taxable. Some employers add a match. Check the formula, how much you must contribute to get it, and when the matched money becomes yours under vesting rules.</p>')
      + detail("Other accounts and investments", '<p>A Roth 401(k) uses after-tax employee contributions through work. A traditional IRA may offer a deduction, depending on income and workplace coverage, with taxable withdrawals on pre-tax amounts. A taxable brokerage account offers flexible access, with possible taxes on dividends and realized gains. An account is where you hold investments. A fund, bond, or share is what you buy inside it.</p>')
      + detail("Time, fees, and investment choices", '<p>Earlier deposits can compound for more years. Try raising the annual fee in the comparison and watch the ending value change. Broad funds can spread company risk. Bonds lend money to an issuer and can lose value, especially when interest rates rise or the issuer weakens.</p>')
      + '<p class="model-note"><a href="https://www.irs.gov/retirement-plans/roth-iras" target="_blank" rel="noopener">IRS Roth IRA rules</a> · '
      + '<a href="https://www.irs.gov/retirement-plans/401k-plans" target="_blank" rel="noopener">IRS 401(k) rules</a></p></section></div>';
  }

  document.addEventListener("change", event => {
    const field = event.target;
    if (field.form?.id !== "market-forecast-form" || field.name !== "scenario") return;
    scenario = field.value;
    forecast = null;
    field.form.elements.direction.value = "";
    document.querySelector("#forecast-clues").textContent = lab.forecastCases[scenario].clues;
    document.querySelector("#forecast-result").innerHTML = "";
  });

  document.addEventListener("submit", event => {
    const form = event.target;
    if (form.id === "market-forecast-form") {
      event.preventDefault();
      const result = lab.resolveForecast(scenario, form.elements.direction.value);
      if (!result) return;
      forecast = result;
      document.querySelector("#forecast-result").innerHTML = forecastReport();
    } else if (form.id === "retirement-lab-form") {
      event.preventDefault();
      retirementSettings = Object.fromEntries(retirementFields.map(([key]) => [key, form.elements[key].valueAsNumber]));
      document.querySelector("#retirement-lab-result").innerHTML = retirementReport();
    } else if (form.id === "stock-option-form") {
      event.preventDefault();
      contract = form.elements.contract.value;
      expiration = form.elements.expiration.valueAsNumber;
      document.querySelector("#stock-option-result").innerHTML = optionsExample();
    }
  });

  root.InvestingView = { learn, retirement };
})(globalThis);
