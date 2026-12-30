"use strict";

const sim = window.LifeStax;
const rivalModel = window.ComputerRival;
const view = document.querySelector("#view");
const notice = document.querySelector("#notice");
const confirmBox = document.querySelector("#confirm");
const tutorial = document.querySelector("#tutorial");
const tutorialModel = window.LifeStaxTutorial;
const playerGoalDialog = document.querySelector("#player-goal-dialog");
const storage = { current: "lifestax.current.v1", checkpoint: "lifestax.checkpoint.v1" };
const labels = { dashboard: "Dashboard", finances: "Finances", savings: "Savings", investing: "Investing", credit: "Credit", timeline: "Life timeline", guide: "First 90 days", glossary: "Glossary", apartment: "Apartment challenge", story: "The Job Across Town", myLife: "Plan My Life", rival: "Computer rival" };
const anchors = {
  finances: "#finances", savings: "#savings", investing: "#investing", credit: "#credit",
  timeline: "#timeline", guide: "#first-90-days", glossary: "#glossary", apartment: "#apartment", story: "#job-across-town", myLife: "#plan-my-life", rival: "#computer-rival"
};
const glossaryModel = window.LifeStaxGlossary;
const learningTopics = { guide: "budget", finances: "budget", savings: "savings", credit: "credit", investing: "investing", apartment: "housing", story: "work" };
const sections = {
  finances: { budget: "Budget", income: "Pay & benefits", debt: "Debt & insurance", activity: "Balances & history", practice: "Practice" },
  savings: { emergency: "Emergency fund", bills: "Planned bills", practice: "Practice" },
  investing: { market: "Market", trade: "Buy & sell", learn: "Market lab", retirement: "Retirement accounts" }
};
const openSections = { finances: "budget", savings: "emergency", investing: "market" };
const guideModel = window.First90;
const guideKey = "lifestax.first90.v1";
const apartmentModel = window.ApartmentPractice;
const skillKey = "lifestax.apartment.skills.v1";
const storyModel = window.JobAcrossTown;
const storyKey = "lifestax.job-across-town.v1";
const format = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const precise = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const money = value => format.format(Math.round(value));
const signed = value => (value > 0 ? "+" : "") + money(value);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const escapeText = value => String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

const paths = {
  grid: "M3.5 3.5H10V10H3.5ZM14 3.5H20.5V10H14ZM3.5 14H10V20.5H3.5ZM14 14H20.5V20.5H14Z",
  wallet: "M20 7H5A2 2 0 0 1 5 3H17M3 5V19A2 2 0 0 0 5 21H20A1 1 0 0 0 21 20V8A1 1 0 0 0 20 7ZM21 11H16A3 3 0 0 0 16 17H21M16 14H16.1",
  timeline: "M6 7V17M6 3A2 2 0 1 0 6 7A2 2 0 1 0 6 3M6 17A2 2 0 1 0 6 21A2 2 0 1 0 6 17M11 5H21M11 12H18M11 19H21",
  folder: "M3 6A2 2 0 0 1 5 4H9L12 7H19A2 2 0 0 1 21 9V18A2 2 0 0 1 19 20H5A2 2 0 0 1 3 18Z",
  reset: "M4 11A8 8 0 1 1 5.5 17M4 5V11H10",
  save: "M4 3H17L21 7V20H3V4ZM7 3V9H16V3M7 20V14H17V20",
  calendar: "M4 6H20V21H4ZM4 10H20M8 3V8M16 3V8M8 14H9M12 14H13M16 14H17M8 17H9M12 17H13",
  debt: "M3 6H21V18H3ZM3 10H21M7 14H11",
  chart: "M3 18H21M5 14L10 9L14 12L20 5M16 5H20V9",
  spark: "M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5ZM19 3V7M17 5H21",
  school: "M2 9L12 4L22 9L12 14ZM6 11V16Q12 21 18 16V11M22 9V15",
  home: "M3 11L12 3L21 11M5 10V21H19V10M10 21V15H14V21",
  briefcase: "M3 7H21V20H3ZM8 7V4H16V7M3 12Q12 16 21 12M12 13V16",
  car: "M4 17V20H7V17M17 17V20H20V17M4 10L6.5 5H17.5L20 10M3 11L4 10H20L21 11V17H3ZM7 13H8M16 13H17",
  sun: "M12 2V4M12 20V22M2 12H4M20 12H22M5 5L7 7M17 17L19 19M5 19L7 17M17 7L19 5M12 7A5 5 0 1 0 12 17A5 5 0 1 0 12 7",
  shop: "M4 10V21H20V10M3 10L5 4H19L21 10M3 10Q5 15 9 10Q12 15 15 10Q19 15 21 10M9 21V15H15V21",
  piggy: "M5 13Q3 12 3 10M5 13Q5 7 13 7H16L19 5V10L22 12V16H19L18 20H15L14 18H10L9 20H6L6 16ZM11 10H14M17 12H17.1",
  target: "M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2M12 6A6 6 0 1 0 12 18A6 6 0 1 0 12 6M12 10A2 2 0 1 0 12 14A2 2 0 1 0 12 10",
  arrow: "M4 12H20M14 6L20 12L14 18",
  chevron: "M9 5L16 12L9 19",
  check: "M4 12L9 17L20 6",
  clock: "M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2M12 6V12L16 14"
};

const icon = name => '<span class="ico" data-icon="' + name + '" aria-hidden="true"></span>';
const drawnIcons = new Map();
function paintIcons() {
  for (const node of document.querySelectorAll(".ico")) {
    const color = getComputedStyle(node).color;
    const key = node.dataset.icon + color;
    if (!drawnIcons.has(key)) {
      const canvas = document.createElement("canvas");
      canvas.width = 48;
      canvas.height = 48;
      const context = canvas.getContext("2d");
      context.scale(2, 2);
      context.strokeStyle = color;
      context.lineWidth = 1.8;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.stroke(new Path2D(paths[node.dataset.icon]));
      drawnIcons.set(key, canvas.toDataURL());
    }
    node.style.backgroundImage = "url(" + drawnIcons.get(key) + ")";
    node.setAttribute("aria-hidden", "true");
  }
}

function read(key) {
  try {
    const record = JSON.parse(localStorage.getItem(key));
    return sim.isSave(record) && rivalModel.validMatch(record) ? record : null;
  } catch {
    return null;
  }
}

let state = read(storage.current) || sim.newGame();
let route = readLocation();
let glossaryTopic = "all";
let glossaryQuery = "";
let glossaryFrom = "";
let guideReplay = false;
const guideDraft = {};
let guide = guideModel.newRun();
let story = storyModel.fresh();
let apartmentCase = 0;
let apartmentDraft = {};
let apartmentAttempt = null;
const practicedSkills = new Set();
try {
  const savedSkills = JSON.parse(localStorage.getItem(skillKey));
  if (Array.isArray(savedSkills)) {
    for (const skill of savedSkills) if (Object.hasOwn(apartmentModel.skills, skill)) practicedSkills.add(skill);
  }
} catch {
  // The checklist can still update while the tab is open.
}
try {
  const saved = JSON.parse(localStorage.getItem(guideKey));
  if (guideModel.isRun(saved)) guide = saved;
} catch {
  // Practice also works when browser storage is unavailable.
}
try {
  const savedStory = JSON.parse(localStorage.getItem(storyKey));
  if (storyModel.valid(savedStory)) story = savedStory;
} catch {
  // Stories also work without browser storage.
}
let choiceId = null;
let selectedSecurity = "MKT";
let sampleBill = 500;
let paydayAttempt = null;
let comparisonExtra = 100;
let roommatesInExample = false;
let chartRange = "all";
let chartPosition = null;
let noticeTimer;
let yearView = null;

const yearForms = new Set(["bucket-transfer", "share-order", "debt-plan", "savings-transfer", "savings-plan", "work-plan", "holiday-plan"]);
const yearButtons = new Set(["cancel-renewal", "open-credit", "close-credit", "apply-local-budget", "remove-local-budget"]);
const locksDuringYear = "[data-setting], [data-habit], #credit-mode, #auto-emergency";

function showTutorialTopics() {
  const query = tutorial.querySelector("#tutorial-search").value;
  const context = query.trim() ? "" : state.year && route === "dashboard" ? "quarters" : tutorialModel.context[route] || "start";
  const topics = tutorialModel.search(query);
  if (context) topics.sort((a, b) => Number(b.id === context) - Number(a.id === context));
  tutorial.querySelector("#tutorial-topics").innerHTML = topics.length ? topics.map(topic => '<details class="tutorial-topic"'
    + (topic.id === context || topics.length === 1 ? ' open' : '') + '><summary>' + escapeText(topic.title) + '</summary><ul>'
    + topic.steps.map(step => '<li>' + escapeText(step) + '</li>').join("") + '</ul></details>').join("")
    : '<p class="model-note">Try a shorter phrase or search the money glossary below.</p>';
}

function announce(message) {
  notice.textContent = message;
  notice.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice.hidden = true; }, 5200);
}

function write(key) {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    announce("Browser storage is unavailable. The game can still be played in this tab.");
    return false;
  }
}

function stat(iconName, tone, label, value, helper) {
  return '<article class="stat"><div class="stat-top"><div class="icon-box ' + tone + '">' + icon(iconName) + '</div><span>' + label
    + '</span></div><strong>' + value + '</strong><small>' + helper + '</small></article>';
}

function heading(kicker, title, description) {
  const learningTopic = learningTopics[route];
  return '<div class="heading"><div class="eyebrow"><span></span>' + kicker + '</div><h1 tabindex="-1">' + title
    + '</h1><p>' + description + '</p>'
    + (learningTopic ? '<button type="button" class="text-button glossary-shortcut" data-view="glossary" data-glossary-open="'
      + learningTopic + '">Look up ' + glossaryModel.topics[learningTopic].toLowerCase() + ' terms ' + icon("arrow") + '</button>' : '')
    + '</div>';
}

function sectionPicker(page) {
  return '<div class="section-picker" role="group" aria-label="' + labels[page] + ' sections">'
    + Object.entries(sections[page]).map(([id, title]) => '<button type="button" data-view="' + page
      + '" data-section="' + id + '" aria-pressed="' + (id === openSections[page]) + '">' + title + '</button>').join("") + '</div>';
}

function glossaryResults(entries) {
  if (!entries.length) return '<section class="panel detail glossary-empty"><h2>No terms found</h2>'
    + '<p>Try a different word or search all topics.</p><button type="button" class="save" id="reset-glossary">Reset search and topic</button></section>';
  return entries.map(entry => '<article class="panel detail glossary-entry"><span class="age-tag">'
    + glossaryModel.topics[entry.topic] + '</span><h2>' + escapeText(entry.term) + '</h2><p>' + escapeText(entry.definition)
    + '</p><div class="glossary-example"><strong>In LifeStax</strong><p>' + escapeText(entry.example) + '</p></div></article>').join("");
}

function glossaryView() {
  const entries = glossaryModel.search(glossaryQuery, glossaryTopic);
  return heading("LEARN AT YOUR PACE", "Money glossary", "Look up words you meet in LifeStax and see how they work in an example.")
    + (glossaryFrom ? '<button type="button" class="text-button glossary-return" data-view="' + glossaryFrom
      + '">Back to ' + labels[glossaryFrom] + '</button>' : '')
    + '<section class="panel detail glossary-filters" aria-label="Find glossary terms"><label for="glossary-query">Search terms</label>'
    + '<div class="glossary-search"><input id="glossary-query" type="search" maxlength="100" placeholder="Try APR, rent, or take-home pay" value="'
    + escapeText(glossaryQuery) + '"><button class="save" type="button" id="clear-glossary"' + (glossaryQuery ? '' : ' hidden') + '>Clear search</button></div>'
    + '<div class="glossary-topics" aria-label="Filter by topic">' + Object.entries({ all: "All topics", ...glossaryModel.topics })
      .map(([id, title]) => '<button type="button" data-glossary-topic="' + id + '" aria-pressed="' + (glossaryTopic === id)
        + '">' + title + '</button>').join("") + '</div></section>'
    + '<p class="glossary-count" id="glossary-count" role="status">' + entries.length + (entries.length === 1 ? ' term' : ' terms') + '</p>'
    + '<div class="glossary-grid" id="glossary-results">' + glossaryResults(entries) + '</div>';
}

function updateGlossary() {
  const entries = glossaryModel.search(glossaryQuery, glossaryTopic);
  document.querySelector("#glossary-count").textContent = entries.length + (entries.length === 1 ? " term" : " terms");
  document.querySelector("#glossary-results").innerHTML = glossaryResults(entries);
  const input = document.querySelector("#glossary-query");
  if (input.value !== glossaryQuery) input.value = glossaryQuery;
  document.querySelector("#clear-glossary").hidden = !glossaryQuery;
  for (const button of view.querySelectorAll("[data-glossary-topic]")) {
    button.setAttribute("aria-pressed", button.dataset.glossaryTopic === glossaryTopic);
  }
}

function timeline(compact) {
  const index = sim.chapter(state.age);
  return '<ol class="chapters ' + (compact ? "compact" : "") + '">' + sim.chapters.map((item, i) => {
    const past = i < index || state.age === 70;
    const current = i === index && !past;
    return '<li class="' + (current ? "current" : past ? "past" : "") + '"' + (current ? ' aria-current="step"' : '') + '>'
      + '<div class="chapter-icon">' + icon(past ? "check" : item.icon) + '</div><div><strong>' + item.name
      + '</strong><small>Ages ' + item.start + '–' + item.end + '</small>'
      + (compact ? "" : '<p>' + item.note + '</p>') + '</div>'
      + (current ? '<span class="current-tag">NOW</span>' : '') + '</li>';
  }).join("") + '</ol>';
}

function goal() {
  const plan = sim.retirement(state);
  const percent = clamp(Math.floor(plan.coverage * 100), 0, 100);
  return '<section class="panel goal"><div class="goal-title"><div class="icon-box mint">' + icon("target")
    + '</div><div><h2>Retirement goal</h2><p>Based on your current budget</p></div></div>'
    + '<div class="goal-figures"><strong>' + money(plan.available) + '</strong><span>of ' + money(plan.target) + '</span></div>'
    + '<progress max="100" value="' + percent + '" aria-label="Retirement goal progress"></progress>'
    + '<div class="goal-foot"><span>' + percent + '% funded</span><button class="text-button" data-view="finances">View finances ' + icon("arrow") + '</button></div></section>';
}

function stats(compact = false) {
  const worth = sim.netWorth(state);
  const change = state.history.length > 1 ? worth - state.history.at(-2).worth : 0;
  const chapterName = sim.chapters[sim.chapter(state.age)].name;
  return '<div class="metrics' + (compact ? ' dashboard-metrics' : '') + '">'
    + stat("calendar", "lilac", "Current age", state.age + '<span class="stat-unit"> years</span>', yearView ? 'Quarter ' + (yearView.count + 1) + ' of 4' : chapterName)
    + stat("wallet", "mint", "Cash on hand", money(yearView?.latest?.cash ?? state.cash), "Available to spend")
    + stat("debt", "peach", "Total debt", money(yearView?.latest?.debt ?? sim.totalDebt(state)), "Loan and card balances")
    + stat("chart", "blue", "Net worth", money(worth), yearView ? "At start of year" : state.age === 10 ? "Assets minus liabilities" : signed(change) + " this year") + '</div>';
}

function lesson(option, prompt) {
  const d = option.detail;
  if (option.id === "lemonade") return "Profit is revenue minus costs. You pay $15 for supplies before you collect $55 from customers, so you need cash before you can earn the $40 profit.";
  if (option.id === "gap") return "Working for a year gives you time to save and compare training options. You’ll still need to plan for your living costs while you work.";
  if (d.study) return "Opportunity cost is what you give up by choosing one path. Compare tuition and earnings during school with the $34,000 first-year salary from entering the workforce.";
  if (d.scholarship) return "This merit scholarship offsets tuition and never has to be repaid. Skills improve your odds. Keep a backup plan until the award is confirmed.";
  if (d.aid) return "A grant reduces your tuition bill and doesn’t need to be repaid. Budget for the full bill until you know the result.";
  if (d.payday) return "Cover the expenses that are due before payday. A cheaper dinner leaves room for an extra bill, and delaying dinner gives you the most flexibility.";
  if (d.apply) return "An offered salary is gross pay. Compare the two outcomes after taxes and essential bills to see what the offer would actually change.";
  if (d.buy || d.sell || prompt.icon === "home") return "Home equity is the home’s value minus the mortgage. A down payment turns spendable cash into equity, which is harder to access when a bill arrives.";
  if (prompt.icon === "car") return "The total cost of owning a car includes insurance, fuel, maintenance, and lost resale value as the car ages. Financing adds interest. A bigger down payment reduces the amount you borrow.";
  if (d.payDebt) return "Principal is what you borrowed. Each dollar of extra principal you pay reduces the balance that can accrue interest in future years.";
  if (d.invest) return "Investing gives money time to compound. The value can also fall, so cash you may need for an upcoming bill belongs in your budget.";
  if (d.retire || prompt.icon === "sun") return "The simulated pension starts at 67. Retiring earlier means planning how to pay bills in the years before that income begins.";
  if (d.skills) return "Skills take time or money to build. In LifeStax, more skills raise your chance of a job offer up to a 90% cap.";
  if (state.age < 18) return "A cash buffer is money you keep available for a surprise expense. Saving some of each allowance helps you build it.";
  return "Cash flow is money coming in and going out. A cash buffer can cover a bill that arrives before your next paycheck.";
}

function choicePreview() {
  const result = sim.preview(state, choiceId);
  if (!result) return "";
  const prompt = sim.decision(state);
  const option = prompt.choices.find(item => item.id === choiceId);
  const { log, graduation, odds, improved } = result;
  const bills = log.quarters.reduce((total, quarter) => total + quarter.bills, 0);
  const nextQuarter = log.quarters[0];
  const figures = [["First-quarter bills", money(nextQuarter.bills)], ["Full-year bills", money(bills)], ["Life balance", log.balance + " / 100"]];
  if (log.cashDraw > 0) figures.push(["Estimated borrowing during year", money(log.cashDraw)]);
  if (log.savingsInterest) figures.push(["Estimated savings interest", precise.format(log.savingsInterest)]);
  if (log.spendingSavings) figures.push(["Saved on routine bills", money(log.spendingSavings)]);
  if (log.automaticSavings) figures.push(["Automatic emergency deposit", precise.format(log.automaticSavings)]);
  if (log.carPayments) figures.push(["Car loan payments this year", money(log.carPayments)]);
  if (log.holiday) figures.push(["Planned holiday spending", money(log.holiday)]);
  if (log.premiums) figures.push(["Annual insurance premiums", money(log.premiums)]);
  if (log.moveInDeposit) figures.push(["Refundable move-in deposit", precise.format(log.moveInDeposit)]);
  if (log.transport) figures.push(["Car running costs this year", money(log.transport)]);
  if (log.planTarget && log.planPaid) figures.push(["Extra paycheck-plan payment", money(log.planPaid)]);
  if (option.detail.payday) {
    const left = sim.paydayCash(option.detail.payday);
    figures.push(["Week’s budget before surprises", left < 0 ? money(-left) + " short" : money(left) + " left"]);
  }
  if (graduation) figures.push(["Estimated debt at graduation, age " + graduation.age, money(graduation.debt)]);
  const uncertain = improved ? '<p><strong>' + Math.round(odds * 100) + '% chance of approval.</strong> If approved, estimated cash changes by '
    + signed(improved.cashChange) + ' and debt changes by ' + signed(improved.debtChange) + '.</p>' : "";
  return '<div class="preview-box quick-estimate"><div class="quick-estimate-summary"><strong>Year-end estimate' + (improved ? ' if declined' : '')
    + '</strong><span>Cash <b>' + signed(log.cashChange) + '</b></span><span>Debt <b>' + signed(log.debtChange) + '</b></span></div>'
    + '<details><summary>See costs and the money lesson</summary><p>Assumes a flat market and no surprise events.</p>' + ledger(figures) + uncertain
    + '<div class="lesson"><strong>Money lesson</strong><p>' + lesson(option, prompt) + '</p></div></details></div>';
}

function yearReport(last) {
  if (!last?.quarters) return "";
  const quarters = last.quarters.map((q, index) => '<section class="quarter"><h4>Quarter ' + (index + 1) + '</h4>'
    + (q.plan ? '<p class="model-note">' + escapeText(q.plan) + '</p>' : '')
    + ledger([
      ["Cash in", money(q.earnings)], ["Living costs", money(q.dayToDay)], ["Housing and mortgage", money(q.housing)],
      ["Car running costs", money(q.transport || 0)], ["Car loan payment", money(q.carPayment || 0)],
      ["Birthday gifts received", money(q.birthday || 0)], ["Holiday spending", money(q.holiday || 0)],
      ["Car registration", money(q.registration || 0)], ["Subscription renewal", money(q.renewal || 0)],
      ["Insurance premiums", money(q.premiums || 0)], ["Paid from a savings bucket", precise.format(q.bucketUsed || 0)],
      ["Workplace retirement withdrawal", precise.format(q.retirementWithdrawal || 0)],
      ["Refundable move-in deposit", precise.format(q.moveInDeposit || 0)], ["Rent deposit returned", precise.format(q.depositRefund || 0)],
      ["Aid applied to tuition", money(q.aid || 0)], ["Side gig costs", money(q.workCosts || 0)],
      ["Paid by credit card", precise.format(q.card?.charges || 0)], ["Credit card payments", precise.format(q.card?.payments || 0)],
      ["Credit card interest", precise.format(q.card?.interest || 0)],
      ["Tuition after grants", money(q.school)], ["One-time costs", money(q.purchase)],
      ["Unexpected expense", money(-Math.min(0, q.event))], ["Paid from emergency fund", precise.format(q.emergency || 0)], ["Tax set aside", money(q.taxes)],
      ["Extra work income", precise.format(q.workEarned || 0)], ["Moved into savings", precise.format(q.saved || 0)], ["Spent on fun", precise.format(q.leisure || 0)],
      ["Investments withdrawn", money(q.withdrawal)], ["New borrowing", money(q.borrowed)],
      ["Interest on new borrowing", money(q.interest)], ["New debt repaid", money(q.repaid)], ["Closing cash", money(q.cash)]
    ].filter(([label, value]) => (value !== "$0" && value !== "$0.00") || label === "Closing cash")) + '</section>').join("");
  const changes = [
    ["Cash", signed(last.cashChange)], ["Investments", signed(last.investmentChange)],
    ["Debt", signed(last.debtChange)], ["Net worth", signed(last.worthChange)],
    ...(last.scholarship ? [["Scholarship earned", money(last.scholarship)]] : []),
    ...(last.matchedContribution ? [["Your retirement contribution and employer match", precise.format(last.matchedContribution) + " each"]] : []),
    ...(last.insurerPaid ? [["Medical bill paid by insurance", money(last.insurerPaid)]] : []),
    ...(last.renewalAvoided ? [["Subscription charge avoided", money(last.renewalAvoided)]] : []),
    ...(last.workRevenue ? [["Extra work income after direct costs, before tax", money(last.workRevenue - last.workCosts)]] : []),
    ...Object.entries(last.extraByDebt || {}).filter(([, amount]) => amount >= .01)
      .map(([id, amount]) => ["Extra payment · " + sim.loanTerms[id]?.name, precise.format(amount)]),
    ...(last.savingsInterest ? [["Savings interest earned", precise.format(last.savingsInterest)]] : []),
    ...(last.spendingSavings ? [["Saved on routine bills", money(last.spendingSavings)]] : []),
    ...(last.automaticSavings ? [["Automatic emergency deposit", precise.format(last.automaticSavings)]] : []),
    ...(last.planTarget && (last.planPaid || last.debtChange) ? [["Extra paycheck-plan payment", money(last.planPaid) + " of " + money(last.planTarget)]] : [])
  ];
  return '<details class="year-report"><summary>Age ' + last.age + ' in review <span>Net worth ' + signed(last.worthChange)
    + '</span></summary><p class="model-note">Recurring bills come due each quarter. Tuition is due in quarters 1 and 3. Automatic savings, investment contributions, and extra debt payments happen at year-end.</p>'
    + ledger(changes) + '<div class="quarters">' + quarters + '</div></details>';
}

function lifeBalance() {
  const latest = state.log.at(-1)?.balance;
  if (latest == null) return "";
  return '<section class="panel goal balance"><div class="goal-title"><div class="icon-box peach">' + icon("sun")
    + '</div><div><h2>Life balance</h2><p>Comfort and free time last year</p></div></div>'
    + '<div class="goal-figures"><strong>' + latest + '</strong><span>out of 100</span></div>'
    + '<progress max="100" value="' + latest + '" aria-label="Life balance"></progress>'
    + '<p class="model-note">Spending can buy comfort. Extra work and training can cost free time.</p></section>';
}

function decisionPanel() {
  const prompt = sim.decision(state);
  if (!prompt.choices.some(option => option.id === choiceId && !option.locked)) choiceId = null;
  const index = sim.chapter(state.age);
  const item = sim.chapters[index];
  const isSchool = prompt.icon === "school";
  const options = prompt.choices.map(option => {
    const checked = option.id === choiceId;
    return '<label class="option' + (option.locked ? " locked" : "") + '"><input type="radio" name="choice" value="' + option.id + '"'
      + (checked ? ' checked' : '') + (option.locked ? ' disabled' : '')
      + '><span class="icon-box option-icon">' + icon(option.icon) + '</span><span class="option-copy"><strong>' + option.title
      + '</strong><small>' + option.description + '</small></span><span class="option-effect">' + (option.locked ? option.lockReason || 'Insufficient cash' : option.effect)
      + '</span><span class="radio-mark"></span></label>';
  }).join("");
  return '<section class="panel decision"><div class="section-head"><div class="section-name"><div class="icon-box lilac">' + icon("spark")
    + '</div><h2>This year’s decision</h2></div><span class="age-tag">AGE ' + state.age + '</span></div>'
    + '<div class="scenario ' + (isSchool ? "school-scene" : "") + '"><div class="scenario-copy"><span class="chapter-badge">'
    + item.name + '</span><h3>' + prompt.title + '</h3><p>' + prompt.description + '</p></div>'
    + (isSchool ? '<div class="scenario-art" aria-hidden="true"></div>' : '<div class="scenario-emblem">' + icon(prompt.icon) + '</div>')
    + '</div>' + (prompt.choices[0].detail.payday ? '<div class="payday-needs">' + paydayNeeds()
      + '<p class="model-note">Groceries and transport are part of your regular bills. Your dinner choice and any surprise cost affect this year’s cash.</p></div>' : '')
    + '<fieldset><legend>What will you do?</legend><div class="options">' + options + '</div></fieldset>'
    + '<div id="choice-preview" aria-live="polite">' + choicePreview() + '</div>'
    + '<div class="decision-footer"><span id="turn-hint">' + (choiceId ? 'Next, choose a plan for quarter one.' : 'Choose an option to continue.')
    + '</span><div class="turn-actions">'
    + '<button class="primary" type="button" id="advance"'
    + (choiceId ? '' : ' disabled') + '>Start this year ' + icon("arrow") + '</button></div></div></section>';
}

function quarterRecap(quarter) {
  const rows = [
    ["Money in", precise.format(quarter.earnings)], ["Bills and spending", precise.format(quarter.bills)],
    ["Taxes set aside", precise.format(quarter.taxes)], ["Cash left", precise.format(quarter.cash)]
  ];
  const details = [
    ["Housing and mortgage", quarter.housing], ["Everyday essentials", quarter.dayToDay], ["Transportation", quarter.transport],
    ["Car payment", quarter.carPayment], ["Tuition after aid", quarter.school], ["Insurance premiums", quarter.premiums],
    ["Move-in deposit", quarter.moveInDeposit], ["Car registration", quarter.registration], ["Holiday spending", quarter.holiday],
    ["Birthday gifts", quarter.birthday], ["One-time purchases", quarter.purchase], ["Side income this quarter", quarter.workEarned],
    ["Optional bills cut", quarter.cut], ["Saved by choice", quarter.saved], ["Added to move-in fund", quarter.moveSaved], ["Spent on fun", quarter.leisure],
    ["Emergency savings used", quarter.emergency], ["New borrowing", quarter.borrowed],
    ["Investments sold to cover cash", quarter.withdrawal], ["Credit card payment", quarter.card?.payments]
  ].filter(([, amount]) => amount > .005);
  if (quarter.event < 0) details.push(["Unexpected bill after coverage", -quarter.event]);
  if (quarter.event > 0) details.push(["Unexpected income", quarter.event]);
  return '<div class="quarter-recap">' + ledger(rows)
    + (quarter.openingNotes?.length ? '<p class="model-note">' + escapeText(quarter.openingNotes.join(" ")) + '</p>' : '')
    + (quarter.eventLabel ? '<p class="model-note">' + escapeText(quarter.eventLabel) + '.</p>' : '')
    + (quarter.leisurePlanned && !quarter.leisure ? '<p class="model-note">You skipped the fun purchase because there wasn’t enough cash after bills.</p>' : '')
    + (details.length ? '<details class="year-report"><summary>See individual bills and transfers</summary>'
      + ledger(details.map(([label, value]) => [label, precise.format(value)])) + '</details>' : '') + '</div>';
}

function playerGoalLine(progress) {
  if (!progress) return "";
  const remaining = progress.left ? precise.format(progress.left) + " to go." : "Goal reached.";
  return progress.label + ": " + precise.format(progress.amount) + " of " + money(progress.target) + ". " + remaining;
}

function playerGoalCard() {
  const progress = sim.playerGoalProgress(state, yearView?.latest);
  const editable = sim.canChangeGoal(state);
  if (!progress && !editable) return "";
  return '<section class="panel detail player-goal-card"><h2>My money goal</h2>'
    + (progress ? '<p>' + playerGoalLine(progress) + '</p><progress max="' + progress.target + '" value="'
      + Math.min(progress.amount, progress.target) + '" aria-label="Money goal progress"></progress>'
      : '<p>Pick what to work toward. Check your progress after each quarter.</p>')
    + '</section>';
}

function goalField(keepAmount = false) {
  const select = playerGoalDialog.querySelector("#player-goal-kind");
  const input = playerGoalDialog.querySelector("#player-goal-amount");
  const id = select.value;
  const baseline = state.playerGoal?.id === "debt" ? state.playerGoal.baseline : sim.totalDebt(state);
  const targets = { emergency: sim.emergencyGoal(state).target, move: sim.bucketTargets(state).move, cash: 300, debt: Math.min(500, Math.floor(baseline)) };
  const explanations = {
    emergency: "Tracks the amount in your emergency fund. Use the quarterly emergency savings option to add to it.",
    move: "Set money aside each quarter. With the Pittsburgh budget enabled, this bucket helps cover your first rent deposit.",
    cash: "Tracks spending cash left after bills and transfers.",
    debt: "Tracks how much your total debt falls from " + precise.format(baseline) + "."
  };
  input.max = id === "debt" ? Math.min(1000000, Math.floor(baseline)) : 1000000;
  if (!keepAmount) input.value = Math.max(1, Math.round(targets[id]));
  playerGoalDialog.querySelector("#player-goal-hint").textContent = explanations[id];
}

function showPlayerGoal() {
  if (!sim.canChangeGoal(state)) return;
  const active = state.playerGoal;
  playerGoalDialog.querySelector("#player-goal-kind").innerHTML = Object.entries(sim.playerGoals)
    .filter(([id]) => id !== "debt" || sim.totalDebt(state) >= 1 || active?.id === "debt")
    .map(([id, label]) => '<option value="' + id + '"' + (active?.id === id ? ' selected' : '') + '>' + escapeText(label) + '</option>').join("");
  goalField();
  if (active) playerGoalDialog.querySelector("#player-goal-amount").value = active.target;
  playerGoalDialog.querySelector("#clear-player-goal").hidden = !active;
  playerGoalDialog.showModal();
}

function quarterMoment(quarter, number, finished = false) {
  if (!quarter) return "";
  const moment = quarter.emergency > .005 ? 'Your emergency savings covered ' + precise.format(quarter.emergency) + ' of a surprise bill.'
    : quarter.bucketUsed > .005 ? 'Money you set aside earlier covered ' + precise.format(quarter.bucketUsed) + ' of a planned bill.'
      : quarter.moveSaved > .005 ? 'You put ' + precise.format(quarter.moveSaved) + ' aside for your move.'
        : quarter.saved > .005 ? 'You added ' + precise.format(quarter.saved) + ' to emergency savings.'
          : quarter.borrowed > .005 ? 'You borrowed ' + precise.format(quarter.borrowed) + ' to cover bills after using available cash.'
            : quarter.cut > .005 ? 'Cutting optional spending freed up ' + precise.format(quarter.cut) + ' this quarter.'
              : quarter.workEarned > .005 ? 'Extra work brought in ' + precise.format(quarter.workEarned) + ' before tax.'
                : 'You finished the quarter with ' + precise.format(quarter.cash) + ' in spending cash.';
  const progress = finished ? null : sim.playerGoalProgress(state, quarter);
  return '<div class="quarter-moment"><strong>Quarter ' + number + ' takeaway</strong><p>' + moment + '</p>'
    + (progress ? '<p>' + playerGoalLine(progress) + '</p>' : '') + '</div>';
}

function quarterComparisonPanel() {
  const options = sim.quarterReplayOptions(state);
  if (!options.length) return "";
  return '<details class="year-report quarter-replay"><summary>Try the same quarter with a different choice</summary>'
    + '<p class="model-note">Compare the same starting balances and events. LifeStax keeps the choice you actually played.</p>'
    + '<label class="lesson-label" for="quarter-replay-choice">Compare with</label>'
    + '<select class="lesson-select" id="quarter-replay-choice"><option value="">Choose a different action</option>'
    + options.map(option => '<option value="' + escapeText(option.id) + '">' + escapeText(option.title) + '</option>').join("") + '</select>'
    + '<div id="quarter-replay-results" aria-live="polite"></div></details>';
}

function quarterComparisonResult(result) {
  if (!result) return "";
  const { actual, alternate, title } = result;
  const metrics = [["Cash left", "cash"], ["Emergency savings", "savings"], ["Total debt", "debt"]];
  if (actual.moveFund || alternate.moveFund) metrics.push(["Move-in bucket", "moveFund"]);
  return '<div class="quarter-compare-grid"><div><h4>What you did</h4>' + ledger(metrics.map(([label, key]) => [label, precise.format(actual[key] || 0)]))
    + '</div><div><h4>' + escapeText(title) + '</h4>' + ledger(metrics.map(([label, key]) => [label, precise.format(alternate[key] || 0)])) + '</div></div>'
    + (result.count === 4 ? '<p class="model-note">Balances are shown before year-end transfers and payments.</p>' : '');
}

function quarterlyPanel() {
  const { title, count, latest, quarters } = yearView;
  const upcoming = ["Jan–Mar", "Apr–Jun", "Jul–Sep", "Oct–Dec"][count];
  const prompts = state.age < 18 ? [
    "Some activities need supplies before they bring in money. Leave room in your budget for those costs.",
    "Check what you have left before making plans for the summer.",
    "Summer earnings and birthday gifts can arrive this quarter.",
    "Make your last choice of the year. Holiday spending comes due here."
  ] : [
    "Start the year by making room for regular bills. Moving costs and the first tuition payment can come due now.",
    "Review how the first quarter went. This is when car registration can come due.",
    "Plan for the middle of the year. You might receive birthday cash, and your second tuition payment can be due.",
    "Make your last choice of the year. Holiday spending comes due here, and your age goes up after this quarter."
  ];
  return '<section class="panel decision"><div class="section-head"><h2 id="quarter-title" tabindex="-1">Quarter ' + (count + 1)
    + ' of 4</h2><span class="age-tag">Age ' + state.age + ' · ' + upcoming + '</span></div>'
    + '<p class="quarter-context">' + escapeText(title) + '</p><p class="model-note">' + prompts[count] + '</p>'
    + quarterMoment(latest, count) + quarterComparisonPanel()
    + '<form id="quarter-turn"><fieldset><legend>What will you do this quarter?</legend><div class="options">'
    + Object.entries(sim.quarterChoices(state)).map(([id, option]) =>
      '<label class="option quarter-option"><input type="radio" name="plan" value="' + id + '"' + (id === "regular" ? " checked" : "")
      + '><span class="option-copy"><strong>' + option.title + '</strong><small>' + option.description + '</small></span><span class="option-effect">'
      + option.effect + '</span><span class="radio-mark"></span></label>').join("")
    + '</div></fieldset><div class="decision-footer"><span>' + (count === 3 ? 'Your age goes up after this quarter.' : 'Three simulated months pass.')
    + '</span><div class="turn-actions"><button class="primary">' + (count === 3 ? 'Finish the year' : 'Play quarter ' + (count + 1))
    + ' ' + icon("arrow") + '</button></div></div></form>'
    + (latest ? '<section class="quarter-last"><h3>Quarter ' + count + ' results</h3><p class="model-note">' + escapeText(latest.plan) + '</p>'
      + quarterRecap(latest) + '</section>' : '')
    + quarters.slice(0, -1).map((quarter, i) => '<details class="year-report"><summary>Review quarter ' + (i + 1) + '</summary>'
      + quarterRecap(quarter) + '</details>').join("") + '</section>';
}

function focusQuarter() {
  const title = view.querySelector("#quarter-title");
  if (matchMedia("(max-width: 825px)").matches) {
    title.scrollIntoView({ block: "start" });
    title.focus({ preventScroll: true });
  } else title.focus();
}

function recentDecision() {
  const last = state.log.at(-1);
  if (!last || state.age >= 70) return "";
  return '<section class="panel detail recent-decision"><h2>Last year</h2><p>' + escapeText(last.decision) + '</p>'
    + (!state.year && state.lastQuarterReplay ? quarterMoment(last.quarters?.[3], 4, true) + quarterComparisonPanel() : '')
    + ledger([["Cash change", signed(last.cashChange)], ["Net worth change", signed(last.worthChange)]])
    + (last.notes.length ? '<div class="lesson"><strong>What happened</strong><p>' + escapeText(last.notes.join(" ")) + '</p></div>' : '')
    + yearReport(last)
    + '<button type="button" class="text-button" data-view="finances" data-section="activity">See finances ' + icon("arrow") + '</button></section>';
}

function summary() {
  const plan = sim.retirement(state);
  const draw = plan.available * .04;
  const annualIncome = plan.benefit + draw - sim.tax(plan.benefit);
  const ending = annualIncome >= plan.spending ? "Your modeled income covers your current retirement budget."
    : "Your modeled income falls short of your current retirement budget by " + money(plan.spending - annualIncome) + " per year.";
  return '<section class="panel summary"><div class="scenario"><div class="scenario-copy"><span class="chapter-badge">AGE 70</span>'
    + '<h3>Retirement summary</h3><p>' + ending + '</p></div><div class="scenario-emblem">' + icon("sun") + '</div></div>'
    + (state.rival ? '<button type="button" class="save rival-summary-link" data-view="rival">See what the computer did ' + icon("arrow") + '</button>' : '')
    + ledger([
      ["Ending net worth", money(sim.netWorth(state))], ["Spendable assets after debt", money(plan.available)],
      ["Annual spending", money(plan.spending)], ["Annual pension after modeled tax", money(plan.benefit - sim.tax(plan.benefit))],
      ["Illustrative 4% annual withdrawal", money(draw)], ["Lifetime gross income", money(state.totals.income)],
      ["Lifetime income tax", money(state.totals.taxes)], ["Scholarships earned", money(state.totals.scholarships || 0)], ["Unexpected events", state.totals.events],
      ["Job rejections", state.totals.rejections],
      ...(state.totals.balanceYears ? [["Average life balance", Math.round(state.totals.balance / state.totals.balanceYears) + " / 100"]] : [])
    ]) + (state.lastQuarterReplay ? quarterMoment(state.log.at(-1)?.quarters?.[3], 4, true) + quarterComparisonPanel() : '')
    + yearReport(state.log.at(-1)) + '<p class="model-note">The withdrawal estimate uses liquid assets after outstanding debt. The model keeps costs in today’s dollars.</p></section>';
}

function dashboard() {
  return heading("LIFE OVERVIEW", "Your financial life", state.age >= 70 ? "Review your results and keep practicing."
    : "Choose a yearly direction, then play through four quarters before you advance to the next age.")
    + '<div class="dashboard-practice"><button type="button" class="text-button" data-view="guide">' + (guide.step === 3 ? 'View practice recap' : guide.step > 0 ? 'Continue 90-day practice' : 'Try the guided 90-day practice')
    + ' ' + icon("arrow") + '</button><button type="button" class="text-button" data-view="apartment">Try the apartment challenge ' + icon("arrow") + '</button>'
    + '<button type="button" class="text-button" data-view="story">' + storyLinkLabel() + ' ' + icon("arrow") + '</button>'
    + (sim.canChangeGoal(state) ? '<button type="button" class="text-button" id="open-player-goal" aria-haspopup="dialog">'
      + (state.playerGoal ? 'Change my money goal' : 'Pick a money goal') + ' ' + icon("arrow") + '</button>' : '')
    + '</div>'
    + '<button type="button" class="life-launch" data-view="myLife">' + icon("school")
    + '<span><strong>Plan My Life</strong><small>Use your age, school costs, and career plans to compare your options.</small></span>'
    + icon("arrow") + '</button>'
    + (rivalModel.canStart(state) || state.rival && state.age < 70
      ? '<button type="button" class="life-launch rival-launch" data-view="rival">' + icon("target")
        + '<span><strong>' + (state.rival ? 'Computer rival' : 'Play against the computer') + '</strong><small>'
        + (state.rival ? 'Compare your score and see the computer’s completed years.' : 'Start from the same finances and compare how your choices play out.')
        + '</small></span>' + icon("arrow") + '</button>' : '')
    + stats(true) + '<div class="dashboard-grid">' + (state.age === 70 ? summary() : yearView ? quarterlyPanel() : decisionPanel())
    + '<div class="secondary">' + playerGoalCard() + recentDecision()
    + '<section class="panel journey"><div class="journey-head"><div><h2>Life journey</h2><p>From childhood to retirement</p></div>'
    + '<span class="journey-symbol">' + icon("timeline") + '</span></div>' + timeline(true)
    + '<button class="text-button journey-link" data-view="timeline">View full timeline ' + icon("arrow") + '</button></section>'
    + goal() + lifeBalance() + '</div></div>';
}

function ledger(rows) {
  return '<dl class="ledger">' + rows.map(([key, value]) => '<div><dt>' + key + '</dt><dd>' + value + '</dd></div>').join("") + '</dl>';
}

function rivalTable(rows) {
  return '<table class="life-table rival-table"><thead><tr><th scope="col">Measure</th><th scope="col">You</th>'
    + '<th scope="col">Computer</th></tr></thead><tbody>'
    + rows.map(([name, player, computer]) => '<tr><th scope="row">' + name + '</th><td>' + player + '</td><td>' + computer + '</td></tr>').join("")
    + '</tbody></table>';
}

function rivalYear(row, highlighted) {
  const notes = row.computer.notes;
  return '<details class="panel rival-year"' + (highlighted ? ' open' : '') + '><summary>'
    + '<strong>Age ' + row.age + '</strong><span>' + escapeText(row.computer.decision) + '</span>'
    + '</summary><div class="rival-year-body">'
    + '<dl class="rival-decisions"><div><dt>Your yearly choice</dt><dd>' + escapeText(row.you.decision)
    + '</dd></div><div><dt>Computer’s yearly choice</dt><dd>' + escapeText(row.computer.decision) + '</dd></div></dl>'
    + '<p class="rival-reason">' + escapeText(row.reason) + '</p>'
    + (row.settings.length ? '<h3>Budget changes</h3><ul class="rival-settings">'
      + row.settings.map(note => '<li>' + escapeText(note) + '</li>').join("") + '</ul>' : '')
    + '<h3>Quarter by quarter</h3><ol class="rival-quarters">' + row.quarters.map((quarter, index) =>
      '<li><strong>Quarter ' + (index + 1) + '</strong><p>You · ' + escapeText(quarter.you)
      + '<br>Computer · ' + escapeText(quarter.computer) + '</p><small>' + escapeText(quarter.reason) + '</small></li>').join("") + '</ol>'
    + rivalTable([
      ["Net worth change this year", signed(row.you.worthChange), signed(row.computer.worthChange)],
      ["Debt change this year", signed(row.you.debtChange), signed(row.computer.debtChange)],
      ["Emergency savings at year-end", money((row.you.quarters[3].savings || 0) + (row.you.automaticSavings || 0)),
        money(row.computer.quarters[3].savings + row.computer.automaticSavings)],
      ["Net contributions to investments", signed(row.you.investedFlow), signed(row.computer.investedFlow)]
    ]) + (notes.length ? '<p class="model-note"><strong>What happened to the computer</strong> ' + escapeText(notes.join(" ")) + '</p>' : '')
    + '</div></details>';
}

function rival() {
  const match = rivalModel.compare(state);
  if (!match) return heading("OPTIONAL MATCH", "Computer rival", "Play the same life simulator against a computer with a save-first strategy.")
    + '<section class="panel detail"><h2>Play from your current age</h2>'
    + '<p>The computer starts with your current balances, job, and education. From then on, it makes its own yearly and quarterly choices. '
    + 'You share market prices and rolls for surprise events. Different choices may create different bills and opportunities.</p>'
    + (rivalModel.canStart(state) ? '<button type="button" class="primary savings-link" id="start-rival">Start match at age ' + state.age + '</button>'
      : '<p class="model-note">' + (state.age >= 70 ? 'Start a new life to play a match.' : 'Finish this year to start a match.') + '</p>')
    + ' <button type="button" class="text-button" data-view="dashboard">Back to dashboard</button></section>';

  const { opponent, rows } = match;
  const finished = state.age === 70;
  const difference = Math.round(sim.netWorth(state)) - Math.round(sim.netWorth(opponent));
  const result = difference === 0 ? "You and the computer are tied on net worth."
    : (difference > 0 ? "You" : "The computer") + (finished ? " finished" : " lead" + (difference < 0 ? "s" : ""))
      + " ahead by " + money(Math.abs(difference)) + " in net worth.";
  const averageBalance = side => rows.length
    ? Math.round(rows.reduce((total, row) => total + (row[side].balance || 0), 0) / rows.length) + " / 100" : "—";
  const highlights = rows.filter(row => row.changed).sort((a, b) => Math.abs(b.swing) - Math.abs(a.swing)).slice(0, 3);
  return heading(finished ? "MATCH COMPLETE" : "MATCH IN PROGRESS", finished ? "Computer rival recap" : "Computer rival",
    "Started at age " + state.rival.startedAge + " · " + (finished ? "Finished at age 70" : "Both paths are at age " + state.age))
    + '<section class="panel detail rival-score"><h2>' + (finished ? 'Final score' : 'Score so far') + '</h2><p>' + result + '</p>'
    + rivalTable([
      ["Net worth", money(sim.netWorth(state)), money(sim.netWorth(opponent))],
      ["Cash", money(state.cash), money(opponent.cash)],
      ["Emergency savings", money(state.savings || 0), money(opponent.savings || 0)],
      ["Total debt", money(sim.totalDebt(state)), money(sim.totalDebt(opponent))],
      ["Average life balance during the match", averageBalance("you"), averageBalance("computer")]
    ]) + '<p class="model-note">Score uses completed years. Life balance tracks time and spending trade-offs the cash totals leave out.</p>'
    + '<button type="button" class="text-button" data-view="dashboard">' + (finished ? 'Back to retirement summary' : 'Continue playing') + ' ' + icon("arrow") + '</button></section>'
    + (rows.length ? '<section class="rival-history"><h2>What the computer did differently</h2>'
      + (highlights.length ? '<div class="panel detail rival-highlights"><h3>Years with the biggest score changes and different choices</h3><ul>'
        + highlights.map(row => '<li><strong>Age ' + row.age + '</strong> · ' + escapeText(row.computer.decision)
          + ' <span>(' + (Math.abs(row.swing) < .5 ? 'score gap held steady' : money(Math.abs(row.swing))
            + ' swing toward ' + (row.swing > 0 ? 'you' : 'the computer')) + ')</span></li>').join("") + '</ul></div>' : '')
      + '<div class="rival-year-list">' + rows.slice().reverse().map((row, i) => rivalYear(row, i === 0)).join("") + '</div></section>'
      : '<p class="model-note">Finish your first year to see the computer’s choices and why it made them.</p>');
}

function myLife() {
  return heading("PERSONAL PLANNER", "Plan My Life", "Compare college routes and test your first year of work using your own numbers.")
    + window.MyLifeView.render();
}

function storyLinkLabel() {
  return story.step === 3 ? "Review The Job Across Town" : story.step > 0 ? "Continue The Job Across Town" : "Play The Job Across Town";
}

function saveStory() {
  try {
    localStorage.setItem(storyKey, JSON.stringify(story));
  } catch {
    announce("This story will be available until you close this tab.");
  }
}

function storyChoices(name, choices, selected, details) {
  return '<div class="story-choices">' + Object.entries(choices).map(([id, option]) =>
    '<label class="story-choice"><input type="radio" name="' + name + '" value="' + id + '"'
    + (id === selected ? ' checked' : '') + '><span><strong>' + option.label + '</strong><small>' + details(option, id)
    + '</small></span></label>').join("") + '</div>';
}

function storyMonth(month) {
  const change = month.difference - month.setup;
  const initial = storyModel.starting;
  const costs = [
    ["Extra take-home pay", precise.format(month.morePay)],
    ["Your usual commute would cost", precise.format(initial.commute)],
    ["Commute and loan payment", precise.format(month.commuteCost + month.payment)]
  ];
  if (month.setup) costs.push(["Upfront cost before the first paycheck", precise.format(month.setup)]);
  if (month.extra) costs.push(["Backup or repair cost", precise.format(month.extra)]);
  if (month.reserveUsed) costs.push(["Emergency savings used this month", precise.format(month.reserveUsed)]);
  return '<div class="story-month">' + ledger(costs)
    + '<div class="lesson"><strong>What the choice cost you</strong><p>'
    + (change < 0 ? "You spent " + precise.format(-change) + " more than the old job this month."
      : "You came out " + precise.format(change) + " ahead of the old job this month.")
    + ' Your commute took ' + month.hours + ' hours. The old commute took ' + initial.hours + ' hours a month.</p></div></div>';
}

function storyView() {
  const model = storyModel;
  const result = model.simulate(story);
  const route = model.routes[story.commute];
  const phase = ["Choose your commute", "Handle a setback", "Decide whether to stay", "Recap"];
  const header = heading("THREE-TURN STORY", "The Job Across Town", "A better-paying job is open across town. Decide what the extra money is worth to you.")
    + '<ol class="guide-steps story-steps" aria-label="Story progress">' + phase.map((label, index) =>
      '<li' + (index === story.step ? ' aria-current="step"' : '') + (index < story.step ? ' class="guide-complete"' : '')
      + '><span>' + (index < story.step ? '✓' : index + 1) + '</span>' + label + '</li>').join("") + '</ol>';
  const goal = model.goals[story.goal];
  if (story.step === 3) {
    return header + '<div class="story-layout"><section class="panel detail story-finish"><h2>Your three-month recap</h2>'
      + '<div class="story-goal"><strong>' + goal.label + '</strong><p>' + (result.goalMet ? "You met your goal." : "You fell short of your goal this time.") + '</p></div>'
      + ledger([
        ["Three-month cash change versus the old job", (result.cashGain > 0 ? "+" : "") + precise.format(result.cashGain)],
        ["Spending cash left", precise.format(result.cash)], ["Emergency fund left", precise.format(result.reserve)],
        ["Emergency fund used", precise.format(result.drawn)],
        ...(result.refilled ? [["Put back into your emergency fund", precise.format(result.refilled)]] : []),
        ["Commute time versus the old job", result.hoursBack > 0 ? result.hoursBack + " hours gained" : result.hoursBack < 0 ? -result.hoursBack + " extra hours" : "Same time"],
        ...(result.loanBalance ? [["Remaining car loan", precise.format(result.loanBalance)]] : [])
      ]) + '<p class="model-note">Your cash change adds spending cash and emergency savings. The car remains yours and any loan balance is still due.</p>'
      + '<button type="button" class="save savings-link" id="restart-job-story">Play a different route</button></section>'
      + '<section class="panel detail"><h2>Review the turns</h2>' + result.months.map(month =>
        '<details class="year-report"><summary>Month ' + month.number + '</summary>' + storyMonth(month) + '</details>').join("") + '</section></div>';
  }

  const previous = result.months.at(-1);
  const start = model.starting;
  let decision;
  if (story.step === 0) {
    decision = '<h2>Casey’s job offer</h2><p>Casey offers you a three-month trial at '
      + money(start.raise) + ' more in take-home pay each month. Your old commute costs ' + money(start.commute) + ' and takes '
      + start.hours + ' hours each month. You can return to your old job before month three.</p>'
      + '<form id="job-turn"><fieldset><legend>What matters most to you?</legend>' + storyChoices("goal", model.goals, story.goal, item => item.description)
      + '</fieldset><fieldset><legend>How will you get there?</legend>' + storyChoices("commute", model.routes, story.commute, (option, id) =>
        (id === "car" ? money(option.upfront) + ' down, ' + precise.format(model.loan.payment) + '/month for the loan plus ' + money(option.cost)
          + ' for running costs. ' + model.loan.term + ' months at ' + Math.round(model.loan.apr * 100) + '% APR. '
          : money(option.cost) + '/month. ') + option.hours + ' hours/month.')
      + '</fieldset><button class="primary">Start the new job</button></form>';
  } else if (story.step === 1) {
    decision = '<h2>Your commute hits a snag</h2><p>' + route.story + '</p><form id="job-turn"><fieldset>'
      + '<legend>What’s your backup plan?</legend>' + storyChoices("backup", route.alternatives, story.backup, item => item.detail)
      + '</fieldset><button class="primary">Finish month two</button></form>';
  } else {
    decision = '<h2>You have one month left</h2><p>The temporary commute problem is over. Choose which job you’ll work for month three.</p>'
      + (story.goal === "protect" ? '<p>After bills, any cash above your starting spending balance can refill your emergency fund.</p>' : '')
      + '<form id="job-turn"><fieldset><legend>Which job do you want?</legend>'
      + storyChoices("decision", model.decisions, story.decision, (item, id) => item.detail
        + (id === "return" && story.commute === "car" ? ' You’ll still owe ' + precise.format(model.loan.payment)
          + ' for the loan and ' + money(model.loan.insurance) + ' for insurance that month.' : ''))
      + '</fieldset><button class="primary">See how it worked out</button></form>';
  }
  return header + '<div class="story-layout"><section class="panel detail story-current">' + decision + '</section>'
    + '<div class="secondary"><section class="panel detail"><h2>Your practice budget</h2>'
    + ledger([["Spending cash", precise.format(result.cash)], ["Emergency fund", precise.format(result.reserve)],
      ...(story.step ? [["Your goal", goal.label], ["Your commute", route.label]] : [])])
    + '<p class="model-note">This story uses simulated pay and expenses. Your main game uses a separate balance.</p></section>'
    + (previous ? '<section class="panel detail"><h2>Month ' + previous.number + ' results</h2>' + storyMonth(previous) + '</section>' : '')
    + '</div></div>';
}

function skillChecklist() {
  return '<section class="panel detail skill-checklist"><h2>Skills practiced</h2><p>Check the numbers correctly to mark a skill. You can retry as often as you like.</p>'
    + '<ul>' + Object.entries(apartmentModel.skills).map(([id, label]) => {
      const done = practicedSkills.has(id);
      return '<li><span class="skill-mark' + (done ? ' skill-done' : '') + '" aria-hidden="true">' + (done ? '✓' : '○')
        + '</span><span>' + label + '</span><small>' + (done ? 'Practiced' : 'Upcoming') + '</small></li>';
    }).join("") + '</ul></section>';
}

function apartmentRecap() {
  if (!apartmentAttempt) return "";
  const { comparison, alternate, alternateName, correct, listing, moveDay } = apartmentAttempt;
  const scenario = apartmentModel.cases[apartmentCase];
  const cash = comparison.beforePayday;
  const monthCost = alternate.monthly - comparison.monthly;
  return '<section class="panel detail apartment-recap"><h2 tabindex="-1">Your move-in recap</h2><p>'
    + (cash < 0 ? 'Your plan is ' + money(-cash) + ' short before payday. Check the move date or talk through the upfront costs before signing.'
      : 'Your plan leaves ' + money(cash) + ' before payday. Check how much room you want for an extra bill.')
    + '</p>' + ledger(Object.entries(apartmentModel.skills).map(([id, label]) => [
      label, (id === "beforePayday" ? money(Math.abs(cash)) + (cash < 0 ? " short" : " left") : money(comparison[id]))
        + (correct.has(id) ? ' <span class="answer-correct">✓ Correct</span>' : ' <span class="answer-recheck">Recheck</span>')
    ]))
    + '<div class="lesson"><strong>Compare the other apartment</strong><p>' + alternateName + ' needs ' + money(alternate.moveIn)
    + ' up front. It costs ' + (monthCost ? money(Math.abs(monthCost)) + (monthCost > 0 ? ' more' : ' less') + ' per month' : 'the same per month')
    + ' for rent, utilities, and transportation. With your current move date, it leaves '
    + (alternate.beforePayday < 0 ? 'a ' + money(-alternate.beforePayday) + ' shortfall' : money(alternate.beforePayday) + ' in cash') + ' before payday.</p></div>'
    + '<details class="year-report"><summary>See how the numbers add up</summary>' + ledger([
      ["Take-home", money(scenario.gross) + " − " + money(scenario.taxes) + " − " + money(scenario.benefits)],
      ["Move-in", money(listing.rent) + " + " + money(listing.deposit) + " + " + money(listing.fee)],
      ["Monthly", money(listing.rent) + " + " + money(listing.utilities) + " + " + money(listing.commute)],
      ["Before payday", money(scenario.cash) + " − " + money(comparison.essentials) + (moveDay < apartmentModel.payday ? " − " + money(comparison.moveIn) : "")]
    ]) + '</details><p class="model-note">After the first paycheck, move-in costs, and the listed bills, your plan has '
    + (comparison.afterMoveAndPay < 0 ? money(-comparison.afterMoveAndPay) + ' still short.' : money(comparison.afterMoveAndPay) + ' left.')
    + ' Utilities are included in the monthly comparison and are due later.</p>'
    + '<button type="button" class="save savings-link" id="new-apartment-case">Try different figures</button></section>';
}

function apartmentView() {
  const scenario = apartmentModel.cases[apartmentCase];
  const listingId = apartmentDraft.listing || "nearby";
  const formatRows = [["First month’s rent", "rent"], ["Refundable deposit", "deposit"], ["One-time fee", "fee"],
    ["Monthly utilities estimate", "utilities"], ["Monthly transportation", "commute"]];
  const address = Object.entries(scenario.listings).map(([id, listing]) =>
    '<div class="apartment-listing"><label class="apartment-listing-title"><input type="radio" name="listing" value="' + id
    + '"' + (listingId === id ? ' checked' : '') + '><strong>' + listing.name + '</strong></label><small>'
    + listing.minutes + ' minutes to work</small>' + ledger(formatRows.map(([label, key]) => [label, money(listing[key])])) + '</div>').join("");
  const number = (id, title) => '<label for="apartment-' + id + '">' + title + '<input id="apartment-' + id
    + '" name="' + id + '" type="number" inputmode="numeric" min="0" step="1" required value="' + escapeText(apartmentDraft[id] || "") + '"></label>';
  return heading("PRACTICE CHALLENGE", "Can I afford this apartment?", "Read a sample pay stub, compare two listings, and check your cash before you sign.")
    + '<div class="apartment-layout"><section class="panel detail"><h2>' + scenario.title + '</h2><p>'
    + 'You have ' + money(scenario.cash) + ' in spending cash. Your first paycheck arrives on day ' + apartmentModel.payday
    + '. Both landlords let you move in on day 1 or wait until day 11. All move-in costs are due on the day you move.</p>'
    + '<h3 class="apartment-subheading">Sample pay stub</h3>' + ledger([["Gross pay", money(scenario.gross)],
      ["Taxes withheld", money(scenario.taxes)], ["Benefit deductions", money(scenario.benefits)]])
    + '<h3 class="apartment-subheading">Bills before payday</h3>' + ledger([["Groceries · day 4", money(scenario.groceries)],
      ["Transportation · day 5", "See listing"], ["Phone · day 6", money(scenario.phone)]])
    + '<p class="model-note">The full monthly transportation amount is due before payday. Your first month’s rent is included in move-in costs.</p></section>'
    + '<section class="panel detail"><form id="apartment-challenge"><fieldset><legend>Choose a listing</legend><div class="apartment-listings">' + address
    + '</div></fieldset><label class="lesson-label" for="apartment-day">Move date</label><select class="lesson-select" id="apartment-day" name="day">'
    + '<option value="1">Day 1 · before payday</option><option value="11"' + (apartmentDraft.day === "11" ? ' selected' : '') + '>Day 11 · after payday</option></select>'
    + '<fieldset class="apartment-answers"><legend>Work out your numbers in dollars</legend><div class="apartment-inputs">'
    + number("takeHome", "Take-home pay") + number("moveIn", "Total move-in cost") + number("monthly", "Monthly rent, utilities, and transportation")
    + '<div class="apartment-cash"><label for="apartment-direction">Right before payday</label><select id="apartment-direction" name="direction" class="lesson-select">'
    + '<option value="left">Cash left</option><option value="short"' + (apartmentDraft.direction === "short" ? ' selected' : '') + '>Short by</option></select>'
    + number("beforePayday", "Amount") + '</div></div></fieldset><button class="primary">Check my numbers</button></form></section>'
    + '<div id="apartment-recap">' + apartmentRecap() + '</div><div id="skill-checklist">' + skillChecklist() + '</div></div>';
}

const guideMonths = [
  { name: "Move in", intro: "You start with $1,300 in spending cash and a $300 emergency fund. Compare your rent, deposit, and commute. Rent is due before your first paycheck." },
  { name: "Handle a setback", intro: "Your hours are cut. The day 36 paycheck drops from $950 to $400, and an essential car repair costs $460 on day 38. Choose how you’ll pay." },
  { name: "Get back on track", intro: "Your regular pay returns. Choose a way to make room for your goal. The practice pays overdue essentials before setting money aside." }
];

function guideSelect(id, title, choices, current) {
  return '<label class="lesson-label" for="guide-' + id + '">' + title + '</label>'
    + '<select class="lesson-select" id="guide-' + id + '" name="' + id + '">' + Object.entries(choices)
      .map(([key, value]) => '<option value="' + key + '"' + (current === key ? ' selected' : '') + '>'
        + escapeText(value.label || value) + '</option>').join("") + '</select>';
}

function guideChoiceNotes(run) {
  if (run.step === 0) {
    const place = guideModel.housing[run.housing];
    return ledger([["Monthly rent", money(place.rent)], ["Refundable deposit", money(place.deposit)],
      ["Monthly transportation", money(place.commute)]]) + '<p class="model-note">' + place.tradeoff
      + ' The approved split puts half the rent on the first day of each month and half on that month’s first payday. This simulated lease charges one $25 fee per month if any rent is late.</p>';
  }
  const item = run.step === 1 ? guideModel.responses[run.response] : guideModel.recoveries[run.recovery];
  return '<p class="model-note">' + item.description + '</p>';
}

function guideCalendar(month) {
  const firstShort = month.rows.find(row => row.short);
  const notice = firstShort
    ? 'Day ' + firstShort.day + ' comes up ' + money(firstShort.short) + ' short. Check the cash available before this bill is due.'
    : 'Cash and your chosen resources cover this calendar’s essentials by their due dates.';
  return '<p class="guide-calendar-note ' + (firstShort ? 'guide-warning' : '') + '">' + notice + '</p>'
    + '<div class="guide-table"><table><thead><tr><th scope="col">Day</th><th scope="col">What happens</th>'
    + '<th scope="col">Amount</th><th scope="col">Cash left</th></tr></thead><tbody>'
    + month.rows.map(row => {
      const extra = [row.short ? money(row.short) + " went overdue" : "", row.used ? money(row.used) + " from emergency savings" : "",
        row.fee ? money(row.fee) + " rent late fee" : "",
        row.repaid ? money(row.repaid) + " paid toward overdue bills" : ""].filter(Boolean).join(" · ");
      return '<tr><th scope="row">' + row.day + '</th><td>' + row.label + (extra ? '<small>' + extra + '</small>' : '')
        + '</td><td class="' + (row.type === "income" ? 'guide-pay' : '') + '">' + signed(row.type === "income" ? row.amount : -row.amount)
        + '</td><td>' + money(row.cash) + '</td></tr>';
    }).join("") + '</tbody></table></div>'
    + ledger([["Spending cash at start", money(month.begin)], ["Spending cash at end", money(month.end)],
      ["Emergency fund at end", money(month.reserve)], ["Still overdue", money(month.arrears)]]);
}

function guideTotals(result, run) {
  return ledger([["Essential bills that went overdue", result.lateBills], ["Essential bills still overdue", money(result.arrears)],
    ["Rent late fees", money(result.lateFees)],
    ["Emergency savings used", money(result.emergencyUsed)], ["Emergency savings left", money(result.reserve)],
    [guideModel.goals[run.goal].label, money(result.goalBalance) + " of " + money(result.goalTarget)],
    ["Spending cash left", money(result.cash)]]);
}

function guideWorksheet() {
  return '<section class="panel detail guide-worksheet"><h2>Make a plan for your next payday</h2>'
    + '<p>Fill in as much as you like or download a blank copy. Draft entries stay in this tab until you refresh or close it.</p>'
    + '<form id="guide-worksheet"><div class="guide-fields">'
    + '<label>Next payday and take-home amount<input name="payday" maxlength="100" placeholder="Date and amount"></label>'
    + '<label>Bills due before payday<textarea name="bills" rows="2" maxlength="400" placeholder="Bill, amount, and due date"></textarea></label>'
    + '<label>Amount to set aside<input name="savings" maxlength="100" placeholder="Savings amount and goal"></label>'
    + '<label>One cost I can change<input name="change" maxlength="150" placeholder="A cost and what I’ll do"></label></div>'
    + '<button class="primary">Download my plan</button></form></section>';
}

function guideView() {
  const result = guideModel.simulate(guide, Math.min(guide.step, 2));
  const trail = '<ol class="guide-steps" aria-label="Practice progress">' + [...guideMonths.map(month => month.name), "Recap"]
    .map((name, i) => '<li' + (i === guide.step ? ' aria-current="step"' : '') + (i < guide.step ? ' class="guide-complete"' : '')
      + '><span>' + (i < guide.step ? '✓' : i + 1) + '</span>' + name + '</li>').join("") + '</ol>';
  const top = heading("GUIDED PRACTICE", "First 90 days on your own", "Work through three simulated months using a separate practice budget.") + trail;
  if (guide.step === 3) {
    const other = guide.housing === "solo" ? "shared" : "solo";
    const comparison = guideReplay ? '<div class="guide-replay"><div><h3>' + guideModel.housing[guide.housing].label + ' · your run</h3>'
      + guideTotals(result, guide) + '</div><div><h3>' + guideModel.housing[other].label + ' · replay</h3>'
      + guideTotals(guideModel.simulate({ ...guide, housing: other }), guide) + '</div></div>'
      + '<p class="model-note">The replay keeps the same paydays, cut in hours, repair bill, rent arrangement, and recovery choice. Housing changes the rent, deposit, and commute.</p>'
      : guideTotals(result, guide) + '<button type="button" class="save" id="guide-replay">Replay with '
        + (other === "shared" ? 'a roommate' : 'your own place') + '</button>';
    return top + '<div class="guide-layout"><section class="panel detail"><h2>Your 90-day recap</h2><p>'
      + (result.lateBills ? 'Some essentials were paid late. The calendars show where a timing change or cash buffer could help.'
        : 'You covered your essentials on time. Check how much of your emergency fund and personal goal you still have.')
      + '</p>' + comparison + '<button type="button" class="text-button guide-restart" id="guide-restart">Start a new practice run</button></section>'
      + guideWorksheet() + result.months.map((month, i) => '<details class="panel detail guide-past"><summary>Month ' + (i + 1) + ' · '
        + guideMonths[i].name + '</summary>' + guideCalendar(month) + '</details>').join("") + '</div>';
  }

  const month = guideMonths[guide.step];
  const controls = guide.step === 0
    ? guideSelect("housing", "Housing", guideModel.housing, guide.housing)
      + guideSelect("rent", "Rent due dates", guideModel.rentPlans, guide.rent)
      + guideSelect("goal", "Your savings goal", guideModel.goals, guide.goal)
    : guide.step === 1 ? guideSelect("response", "How will you pay for the repair?", guideModel.responses, guide.response)
      : guideSelect("recovery", "How will you make room for saving?", guideModel.recoveries, guide.recovery);
  return top + '<div class="guide-layout"><section class="panel detail guide-choice" aria-labelledby="guide-choice-heading">'
    + '<div class="age-tag">Days ' + (guide.step * 30 + 1) + '–' + (guide.step * 30 + 30) + '</div>'
    + '<h2 id="guide-choice-heading">' + month.name + '</h2><p>' + month.intro + '</p>'
    + '<form id="guide-month">' + controls + '<div id="guide-choice-notes">' + guideChoiceNotes(guide) + '</div>'
    + '<button class="primary">' + ["Finish month 1", "Finish month 2", "See my recap"][guide.step] + '</button></form></section>'
    + '<section class="panel detail"><h2>Payday calendar</h2>'
    + '<p>Preview the month before you commit. Pay arrives before bills due on the same day. The next paycheck pays overdue essentials first.</p>'
    + '<div id="guide-calendar">' + guideCalendar(result.months.at(-1)) + '</div></section>'
    + result.months.slice(0, -1).map((past, i) => '<details class="panel detail guide-past"><summary>Month ' + (i + 1) + ' recap</summary>'
      + guideCalendar(past) + '</details>').join("") + '</div>';
}

function saveGuide() {
  try {
    localStorage.setItem(guideKey, JSON.stringify(guide));
  } catch {
    announce("Browser storage is unavailable. You can still finish this practice in this tab.");
  }
}

function settings() {
  const selects = [
    ["budget", "Living budget", sim.budgets],
    ["portfolio", "Investment mix", sim.portfolios],
    ["savingsRate", "Share of surplus invested", Object.fromEntries([0, 10, 20, 35, 50, 75, 100].map(rate => [rate, { label: rate + "%" }]))]
  ];
  return '<section class="panel detail"><h2>Budget and investing</h2><p>Changes apply from your next decision. Cash covers expenses before any automatic investment.</p>'
    + '<div class="settings">' + selects.map(([key, label, options]) => '<label>' + label + '<select data-setting="' + key + '"'
      + (state.age >= 70 ? " disabled" : "") + '>' + Object.entries(options).map(([id, value]) => '<option value="' + id + '"'
        + (String(state[key]) === id ? " selected" : "") + '>' + value.label + '</option>').join("") + '</select></label>').join("")
    + '</div><p class="model-note">Adult living costs include rent or home upkeep. Income tax uses a $15,000 allowance and progressive bands of 10%, 12%, and 22%. Unsecured debt accrues 6.5% annually. Investment returns fluctuate each year.</p></section>';
}

function spendingSummary() {
  const plan = sim.spendingPlan(state);
  return '<div class="spending-savings"><div><span>Monthly living costs</span><strong>'
    + money((plan.housing + plan.everyday) / 12) + '</strong></div><div><span>Saved per month</span><strong>'
    + money(plan.annualSavings / 12) + '</strong></div><div><span>Saved per year</span><strong>'
    + money(plan.annualSavings) + '</strong></div></div>';
}

function spendingWorkshop() {
  const habits = Object.entries(sim.spendingHabits).map(([id, habit]) =>
    '<label class="spending-habit"><input type="checkbox" data-habit="' + id + '"'
    + (state.spendingHabits?.includes(id) ? " checked" : "") + (state.age >= 70 ? " disabled" : "")
    + '><span><strong>' + habit.title + '</strong><small>' + habit.example + ' goes from ' + money(habit.regular)
    + ' to ' + money(habit.cheaper) + ' a month. ' + habit.tradeoff + '</small></span><span class="spending-cut">Save '
    + money(habit.regular - habit.cheaper) + '</span></label>').join("");
  return '<section class="panel detail spending-workshop"><h2>Spend less</h2><p>'
    + (state.age < 18 ? 'Plan ahead for adult bills. Your choices take effect when you start paying living costs at 18.'
      : 'Try a change and see what it frees up. Your choices apply when you advance the year.')
    + '</p><fieldset><legend>Choose the changes you can live with</legend><div class="spending-habits">' + habits + '</div></fieldset>'
    + '<div id="spending-summary" aria-live="polite">' + spendingSummary() + '</div>'
    + '<p class="model-note">Living costs shown here cover housing and day-to-day expenses. Check your decision preview for loan payments, tuition, and other bills.</p>'
    + '<button type="button" class="text-button savings-link" data-view="savings">Set a savings target ' + icon("arrow") + '</button></section>';
}

function shoppingLesson() {
  return '<section class="panel detail shopping-lesson"><h2>Shop by unit price</h2>'
    + '<p>Compare two bags of oats. Which gives you more for each dollar?</p>'
    + ledger([["10-ounce bag", "$3.60"], ["18-ounce bag", "$5.40"]])
    + '<details class="year-report"><summary>Compare the unit prices</summary><div class="lesson"><strong>Use the same unit</strong>'
    + '<p>Divide price by ounces. The small bag costs 36¢ per ounce and the large bag costs 30¢ per ounce. If you’ll use all the oats, the large bag is better value. If cash is tight or you’ll only use 10 ounces, the small bag costs less today.</p></div></details>'
    + '<div class="lesson"><strong>Check the full cost</strong><p>Before choosing a cheaper plan or a sale item, check delivery, fees, and what you’ll actually use. A recurring $25 cut saves $300 over a year.</p></div></section>';
}

function paydayNeeds() {
  const { cash, groceries, transportation } = sim.payday;
  return ledger([
    ["Cash until payday", money(cash)], ["Groceries due", money(groceries)], ["Transportation due", money(transportation)],
    ["Left after known needs", money(cash - groceries - transportation)]
  ]);
}

function paydayPracticeControls() {
  if (paydayAttempt) {
    const { option, surprise } = paydayAttempt;
    const left = sim.paydayCash(option, surprise.cost);
    const outcome = balance => balance < 0 ? money(-balance) + " short" : money(balance) + " left";
    return '<div class="payday-outcome"><h3 tabindex="-1">' + outcome(left) + ' before payday</h3>'
      + '<p>' + surprise.title + (surprise.cost ? ' · ' + money(surprise.cost) + ' due' : '') + '</p></div>'
      + '<h3 class="payday-compare">Compare your choices with the same bill</h3>'
      + ledger(sim.payday.options.map(item => [item.title, outcome(sim.paydayCash(item, surprise.cost))]))
      + '<p class="model-note">' + (left < 0 ? 'An emergency fund could cover the gap if you had enough saved.' : 'Any cash left over can help with the next bill or go toward savings.') + '</p>'
      + '<button type="button" class="text-button savings-link" id="retry-payday">Try another week ' + icon("arrow") + '</button>';
  }
  return '<div class="payday-choices">' + sim.payday.options.map(option =>
    '<button class="save" type="button" data-payday="' + option.id + '"><span>' + option.title + '</span><strong>' + money(option.cost)
    + '</strong></button>').join("") + '</div>';
}

function paydayPractice() {
  return '<section class="panel detail payday-practice"><h2>Make it to payday</h2>'
    + '<p>Groceries and transportation are due before you get paid. Choose what to do about dinner, then find out if another essential bill arrives.</p>'
    + paydayNeeds() + '<div id="payday-practice-controls">' + paydayPracticeControls() + '</div>'
    + '<p class="model-note">Practice balances are separate from your game.</p></section>';
}

function debtPlan() {
  const rate = state.debtRate || 0;
  const strategy = state.debtStrategy || "avalanche";
  const priority = sim.debtPriority(state);
  const payment = state.log.at(-1)?.planPaid || 0;
  const wages = state.salary + (state.study && state.education === "University" ? 11500 : 0);
  const estimate = sim.takeHomePay(wages, wages + (state.age >= 67 ? 18000 : 0)) * rate / 100;
  return '<section class="panel detail"><h2>Debt payoff plan</h2><p>Choose how much of your annual take-home pay goes toward extra debt payments.</p>'
    + '<form id="debt-plan" class="debt-form"><label for="debt-strategy">Payoff order</label><select class="lesson-select" id="debt-strategy" name="strategy"'
    + (state.age >= 70 ? ' disabled' : '') + '>' + Object.entries(sim.debtStrategies).map(([id, label]) =>
      '<option value="' + id + '"' + (strategy === id ? ' selected' : '') + '>' + label + '</option>').join("")
    + '</select><label for="debt-rate">Take-home pay (%)</label><div class="trade-controls">'
    + '<input id="debt-rate" name="rate" type="number" min="0" max="100" step="1" required value="' + rate + '"'
    + (state.age >= 70 ? ' disabled' : '') + '><button class="primary"' + (state.age >= 70 ? ' disabled' : '') + '>Save plan</button></div></form>'
    + ledger([["First in your payoff order", priority?.name || "No eligible debt"], ["Annual target at current pay", money(estimate)], ["Extra paid last year", money(payment)]])
    + '<p class="model-note">Extra payments happen after bills and required payments. The snowball focuses on non-mortgage debt. The plan can pay less than your target if cash or eligible debt runs out.</p></section>';
}

function debtComparison() {
  return '<div class="lesson-pair">' + Object.entries(sim.compareDebtPayoff(comparisonExtra)).map(([id, result]) =>
    '<div><h3>' + sim.debtStrategies[id] + '</h3>' + ledger([
      ["First debt paid off", result.first.name], ["First payoff", result.first.months + " months"],
      ["All debts paid off", result.months + " months"], ["Total interest", precise.format(result.interest)]
    ]) + '</div>').join("") + '</div>';
}

function debtLesson() {
  return '<section class="panel detail"><h2>Which debt would you pay first?</h2>'
    + '<p>Try Ramsey’s snowball and the debt avalanche on the same simulated balances. Both keep the same total monthly payment and roll freed payments into the remaining debt.</p>'
    + ledger(sim.debtExample.map(debt => [debt.name, money(debt.balance) + " · " + (debt.apr * 100).toFixed(1) + "% APR"]))
    + '<label class="lesson-label" for="debt-compare-extra">Monthly payment above the $90 minimums</label><select class="lesson-select" id="debt-compare-extra">'
    + [0, 25, 50, 100, 200, 400].map(amount => '<option value="' + amount + '"' + (amount === comparisonExtra ? ' selected' : '') + '>' + money(amount) + '</option>').join("")
    + '</select><div id="debt-comparison" aria-live="polite">' + debtComparison() + '</div>'
    + '<p class="model-note">The snowball aims for an early win. The avalanche targets the highest interest rate to reduce borrowing costs.</p>'
    + '<details class="year-report"><summary>Where this fits in Ramsey’s Baby Steps</summary><ol class="lesson-steps">'
    + ['Save a $1,000 starter emergency fund.', 'Pay off non-mortgage debt using the snowball.', 'Save three to six months of expenses.',
      'Invest 15% of household income for retirement.', 'Save for children’s college.', 'Pay off your home early.', 'Build wealth and give.']
      .map(step => '<li>' + step + '</li>').join("")
    + '</ol><a class="text-button" href="https://www.ramseysolutions.com/dave-ramsey-7-baby-steps" target="_blank" rel="noopener">Ramsey’s 7 Baby Steps</a></details></section>';
}

function paycheckExample() {
  const plan = sim.spendingPlan({ ...state, localBudget: true, home: 0, study: 0, budget: "lean",
    spendingHabits: roommatesInExample ? ["roommate"] : [] });
  const salary = state.salary || 34000;
  const monthly = sim.takeHomePay(salary) / 12;
  const rent = plan.housing / 12;
  const regular = rent + plan.everyday / 12 + 100;
  return ledger([
    ["Monthly gross pay", precise.format(salary / 12)], ["Simulated income tax set aside", precise.format(sim.tax(salary) / 12)],
    ["Monthly take-home pay", precise.format(monthly)], ["Monthly rent", precise.format(rent)],
    ["Monthly essentials including rent", precise.format(regular)], ["Move-in deposit", precise.format(rent)],
    ["Deposit and first month’s rent", precise.format(rent * 2)], ["Left from one paycheck month after essentials and deposit", precise.format(monthly - regular - rent)]
  ]);
}

function firstPaycheck() {
  const profile = sim.localCosts;
  return '<section class="panel detail"><h2>First paycheck and move-in budget</h2><p>Start with one month of take-home pay. Try sharing rent and see how the upfront deposit changes the first month.</p>'
    + '<label class="emergency-toggle"><input id="example-roommate" type="checkbox"' + (roommatesInExample ? ' checked' : '')
    + '><span><strong>Share rent with a roommate</strong><small>The example reduces your share by $350 a month.</small></span></label>'
    + '<div id="paycheck-example" aria-live="polite">' + paycheckExample() + '</div>'
    + '<p class="model-note">The Pittsburgh plan charges a refundable deposit of one month’s rent when you first rent on this plan and budgets $100 a month for transit without a car. Pittsburgh’s published single adult estimates are '
    + money(profile.housing / 12) + ' a month for housing, ' + money(profile.food / 12) + ' for food, and ' + money(profile.transport / 12) + ' for transportation. The game uses the transportation estimate if you own a car in this profile.</p>'
    + '<p class="model-note">Estimates dated ' + profile.date + '. <a href="https://livingwage.mit.edu/metros/38300" target="_blank" rel="noopener">MIT Living Wage Calculator · Pittsburgh metro</a></p>'
    + '<div class="trade-controls savings-link"><button type="button" class="primary" id="apply-local-budget"' + (state.age >= 70 ? ' disabled' : '')
    + '>Apply Pittsburgh costs' + '</button>'
    + (state.localBudget && state.age < 70 ? '<button type="button" class="save" id="remove-local-budget">Use standard costs</button>' : '') + '</div></section>';
}

function workEstimate(id) {
  const plan = sim.workPlans[id];
  if (id === "raise") {
    const gross = Math.round((state.salary || 34000) * .04);
    return '<p class="model-note">55% simulated approval chance. A successful request adds about ' + money(gross)
      + ' a year at this salary. Requests need an employer and are spaced three years apart.</p>';
  }
  const pay = state.salary || 34000;
  const profit = plan.revenue - plan.costs;
  return ledger([["Extra gross earnings", money(plan.revenue)], ["Direct costs", money(plan.costs)],
    ["Estimated extra take-home", money(profit - (sim.tax(pay + profit) - sim.tax(pay)))]]);
}

function earningPlan() {
  const selected = state.workPlan || "regular";
  return '<section class="panel detail"><h2>Earn more</h2><p>Compare extra income after expenses and simulated income tax. Extra work also takes time away from the rest of your life.</p>'
    + '<form id="work-plan" class="debt-form"><label for="work-choice">Work plan</label><select id="work-choice" name="plan" class="lesson-select"'
    + (state.age >= 70 ? ' disabled' : '') + '>' + Object.entries(sim.workPlans).map(([id, item]) =>
      '<option value="' + id + '"' + (id === selected ? ' selected' : '') + '>' + item.title + '</option>').join("")
    + '</select><div id="work-estimate" aria-live="polite">' + workEstimate(selected) + '</div>'
    + '<button class="primary savings-link"' + (state.age >= 70 ? ' disabled' : '') + '>Save work plan</button></form>'
    + '<p class="model-note">Work plans apply in adulthood before retirement. Extra shifts require a job. Compare courses in career decisions by weighing the fee against the roles and pay they can unlock.</p></section>';
}

function vehicle() {
  if (!state.car) return "";
  return '<section class="panel detail"><h2>Your car</h2>' + ledger([
    ["Estimated resale value", money(state.car.value)], ["Car loan balance", money(state.carLoan || 0)],
    ["Annual running costs", money(sim.transportCost(state))], ["Years since purchase", state.car.years]
  ]) + '<p class="model-note">Running costs include insurance, fuel, and maintenance. Older cars cost more to maintain in the simulation.</p></section>';
}

function benefitsLesson() {
  const salary = state.salary || 34000;
  const disabled = state.age >= 70 ? " disabled" : "";
  return '<section class="panel detail"><h2>Compare job benefits</h2><p>Use the same starting salary to see what changes in your spending money and retirement savings.</p>'
    + '<div class="lesson-pair">' + Object.entries(sim.jobPackages).map(([key, item]) => {
      const quote = sim.packageQuote(salary, key);
      return '<div><h3>' + item.name + '</h3>' + ledger([["Annual salary", money(quote.pay)],
        ["Take-home after your contribution", money(quote.spendable)], ["Your retirement contribution", money(quote.contribution)],
        ["Employer match", money(quote.contribution)]]) + '</div>';
    }).join("") + '</div><label class="lesson-label" for="job-package">Benefits for your game job</label>'
    + '<select class="lesson-select" id="job-package" data-setting="jobPackage"' + disabled + '>'
    + Object.entries(sim.jobPackages).map(([key, item]) => '<option value="' + key + '"'
      + (key === (state.jobPackage || "cash") ? " selected" : "") + '>' + item.name + '</option>').join("")
    + '</select><p class="model-note">The match option trades 2% of base salary for a dollar-for-dollar match up to 4% of pay. The game contributes what you can afford at year-end and makes this account available at age 60.</p></section>';
}

function insuranceLesson() {
  return '<section class="panel detail"><h2>Choose insurance you can afford to use</h2>'
    + '<p>Compare a year with no claim and a year with a $1,450 covered medical bill. The deductible is the amount you pay before the plan starts covering this bill.</p>'
    + '<div class="insurance-quotes">' + Object.entries(sim.insurancePlans).map(([key, plan]) => {
      const quote = sim.insuranceQuote(key);
      return '<div><strong>' + plan.name + '</strong><span>' + money(quote.premium) + ' without a claim</span><span>'
        + money(quote.premium + quote.outOfPocket) + ' with the bill</span></div>';
    }).join("") + '</div><label class="lesson-label" for="insurance-plan">Medical plan for your game</label>'
    + '<select class="lesson-select" id="insurance-plan" data-setting="insurance"' + (state.age >= 70 ? ' disabled' : '') + '>'
    + Object.entries(sim.insurancePlans).map(([key, plan]) => '<option value="' + key + '"'
      + (key === (state.insurance || "self") ? " selected" : "") + '>' + plan.name
      + (plan.deductible === null ? '' : ' · ' + money(plan.deductible) + ' deductible') + '</option>').join("")
    + '</select><p class="model-note">Premiums begin in adulthood and apply each quarter. The game covers amounts above the deductible for this modeled medical event.</p></section>';
}

function contractLesson() {
  const { apr, payment } = sim.carOffer(state);
  const total = 2000 + payment * 16;
  return '<section class="panel detail"><h2>Read the full price before signing</h2><p>Compare the $10,000 cash price with the current simulated car-loan offer.</p>'
    + ledger([["Down payment", "$2,000"], ["Quarterly payment for four years", precise.format(payment)],
      ["APR", percentChange(apr).replace("+", "")], ["Total paid on the loan, including down payment", precise.format(total)],
      ["Interest paid", precise.format(total - 10000)]])
    + '<div class="lesson"><strong>Also check the terms</strong><p>Ask about fees, what it costs to leave early, and what you’ll spend to insure and run the car. For rent, check how much is due up front and when the deposit comes back.</p></div></section>';
}

function billsReview() {
  const due = sim.renewalCost(state);
  const canceled = state.cancelRenewalAge === state.age;
  const active = state.age >= 18 && state.age < 70 && due > 0 && !canceled;
  return '<section class="panel detail"><h2>Review your bills</h2><p>Find optional charges before they hit your spending cash.</p>'
    + ledger([["Quarter 3 subscription renewal", canceled ? "Canceled this year" : due ? money(due) + " scheduled" : "None scheduled"]])
    + '<button type="button" class="save savings-link" id="cancel-renewal"' + (active ? '' : ' disabled') + '>Cancel this year’s renewal</button>'
    + '<p class="model-note">' + (state.age < 18 ? 'The renewal example starts in adulthood.'
      : 'Review next year too. The fewer-subscriptions habit removes this renewal from future years.') + '</p></section>';
}

function bucketPanel() {
  const targets = sim.bucketTargets(state);
  const disabled = state.age >= 70 ? " disabled" : "";
  return '<section class="panel detail bucket-panel"><h2>Planned savings buckets</h2>'
    + '<p>Set aside cash for a bill you expect. Each bucket pays its own bill when it comes due, and you can move the money back to spending cash anytime during play.</p>'
    + '<div class="bucket-list">' + Object.entries(sim.bucketNames).map(([id, name]) => {
      const balance = state.buckets?.[id] || 0;
      const when = { car: "Quarter 2 · when you own a car", holiday: "Quarter 4 · based on your budget", move: "When you first rent on the Pittsburgh plan" }[id];
      return '<div><div class="bucket-head"><strong>' + name + '</strong><span>' + precise.format(balance) + ' of ' + money(targets[id]) + '</span></div>'
        + '<progress max="' + (targets[id] || 1) + '" value="' + Math.min(balance, targets[id]) + '" aria-label="' + name + ' savings progress"></progress>'
        + '<small>' + when + '</small></div>';
    }).join("") + '</div><form id="bucket-transfer" class="debt-form"><label for="bucket-id">Bucket</label>'
    + '<select class="lesson-select" id="bucket-id" name="bucket"' + disabled + '>' + Object.entries(sim.bucketNames).map(([id, name]) =>
      '<option value="' + id + '">' + name + '</option>').join("") + '</select><label for="bucket-amount">Amount ($)</label>'
    + '<div class="trade-controls"><input type="number" min="0.01" step="0.01" required id="bucket-amount" name="amount"' + disabled
    + '><button class="primary" value="deposit"' + disabled + '>Set aside</button><button class="save" value="withdraw"' + disabled + '>Move back</button></div></form>'
    + '<p class="model-note">A $240 annual bill takes $20 each month to prepare for. Keep a separate emergency fund for unplanned expenses.</p></section>';
}

function financesActivity() {
  const last = state.log.at(-1);
  return '<div class="detail-grid">'
    + '<section class="panel detail"><h2>Net worth over time</h2><p>Assets minus liabilities at the start of each age.</p>'
    + '<canvas id="worth-chart" role="img" aria-label="Net worth history from age 10 to age ' + state.age + ', ending at ' + money(sim.netWorth(state)) + '"></canvas></section>'
    + '<section class="panel detail"><h2>Balance sheet</h2>' + ledger([
      ["Cash", money(state.cash)], ["Savings account", precise.format(state.savings || 0)],
      ["Planned savings buckets", precise.format(sim.bucketsTotal(state))], ["Workplace retirement savings", precise.format(state.retirementFund || 0)],
      ["Automatic investments", money(state.invested)], ["Shares", money(sim.shareValue(state))],
      ["Home value", money(state.home)], ["Car value", money(state.car?.value || 0)], ["Refundable rent deposit", precise.format(state.rentDeposit || 0)],
      ["Unsecured debt", money(state.debt)], ["Mortgage balance", money(state.mortgage)], ["Car loan", money(state.carLoan || 0)],
      ["Credit card balance", precise.format(state.card?.balance || 0)], ["Secured card deposit", money(state.card?.active ? sim.creditTerms.deposit : 0)],
      ["Career", escapeText(state.retired ? "Retired" : state.job || "No job")], ["Annual base salary", money(state.salary)],
      ["Education", escapeText(state.education || "In school")], ["Career skills", state.skills]
    ]) + '</section>' + vehicle()
    + '<section class="panel detail"><h2>Most recent year</h2>' + (last ? ledger([
      ["Age", last.age], ["Total cash income", money(last.income)], ["Income tax", money(last.taxes)],
      ["Birthday gifts", money(last.birthday || 0)], ["Holiday spending", money(last.holiday || 0)],
      ["Living and other expenses", money(last.expenses)], ["Mortgage payment", money(last.mortgage)],
      ["Car loan payments", money(last.carPayments || 0)], ["Car loan interest", money(last.carInterest || 0)],
      ["Other debt payments and extra principal", money(last.debtPayment)], ["Unsecured debt interest", money(last.debtInterest)],
      ["Investment deposits / withdrawals", signed(last.investedFlow)], ["Market return", last.age < 18 ? "—" : (last.market * 100).toFixed(1) + "%"]
    ]) + yearReport(last) : '<p>Make your first decision to see an annual breakdown.</p>') + '</section></div>';
}

function finances() {
  const pages = {
    budget: () => '<div class="detail-grid">' + spendingWorkshop() + settings() + billsReview() + '</div>',
    income: () => '<div class="detail-grid">' + firstPaycheck() + earningPlan() + benefitsLesson() + '</div>',
    debt: () => '<div class="detail-grid">' + debtPlan() + insuranceLesson() + contractLesson() + debtLesson() + '</div>',
    activity: () => stats() + financesActivity(),
    practice: () => '<div class="detail-grid"><section class="panel detail"><h2>Can I afford this apartment?</h2>'
      + '<p>Use a sample pay stub and two listings to practice before you sign.</p>'
      + '<button type="button" class="primary savings-link" data-view="apartment">Open the challenge</button></section>'
      + '<section class="panel detail"><h2>The Job Across Town</h2><p>Try a new job, plan your commute, and see what happens when your ride falls through.</p>'
      + '<button type="button" class="primary savings-link" data-view="story">' + storyLinkLabel() + '</button></section>' + paydayPractice() + shoppingLesson() + '</div>'
  };
  return heading("MONEY", "Your finances", "Pick a task to manage your money or practice a skill.")
    + sectionPicker("finances") + pages[openSections.finances]();
}

function priceReturn(end, start) {
  return percentChange(end / start - 1);
}

function percentChange(fraction) {
  const change = fraction * 100;
  return (change > 0 ? "+" : "") + change.toFixed(1) + "%";
}

function marketOverview() {
  const market = sim.marketSnapshot(state);
  if (!market) {
    return '<section class="panel detail market-overview"><h2>Market overview</h2>'
      + '<p>Advance a year to see how the market moved. The broad-market fund is your benchmark, a way to compare an individual stock with a wider basket of companies.</p></section>';
  }
  const context = {
    "Steady expansion": "Even in a strong market, companies can move in different directions. Check the number of rising stocks before assuming a headline applies to every holding.",
    "Technology slump": "A setback in one sector can hit a concentrated portfolio harder. Compare Nova Circuit with the broad-market fund to see how their returns differed.",
    "Recovery": "A rebound is measured from the lower price. After a 20% loss, a 25% gain is needed to get back to the starting price.",
    "Broad downturn": "When several sectors fall together, a broad fund can lose value too. Cash set aside for emergencies can help you avoid selling shares during the drop.",
    "Fast rebound": "Selling after a fall can lock in a loss. Getting back in also requires a decision about when to buy, which makes timing a recovery difficult.",
    "Inflation and rate shock": "Inflation reduces what your cash can buy. Rising interest rates can also pressure stock prices as borrowing becomes more expensive."
  }[market.news] || "Compare the broad-market move with individual stocks to see how differently they can behave.";
  const direction = market.index > 0 ? "up" : market.index < 0 ? "down" : "flat";
  return '<section class="panel detail market-overview"><div class="market-heading"><div><h2>Market overview</h2>'
    + '<p class="model-note">Age ' + market.age + ' · ' + escapeText(market.news) + '</p></div><span class="market-signal ' + direction + '">'
    + (direction === "flat" ? "Market flat" : direction === "up" ? "Market up" : "Market down")
    + '</span></div><div class="market-readings"><div><span>Broad-market return</span><strong>'
    + percentChange(market.index) + '</strong></div><div><span>Among the four listed companies</span><strong>'
    + market.rising + ' up · ' + market.falling + ' down' + (market.unchanged ? ' · ' + market.unchanged + ' flat' : '')
    + '</strong></div><div><span>Biggest move</span><strong>' + (market.mover.change
      ? market.mover.id + ' ' + percentChange(market.mover.change) : "All prices held steady")
    + '</strong></div></div><div class="lesson"><strong>What you can learn</strong><p>' + context + '</p></div></section>';
}

function billPractice() {
  const gap = Math.max(0, sampleBill - state.cash);
  const available = Math.min(gap, state.savings || 0);
  return ledger([
    ["Cash shortfall before savings", precise.format(gap)], ["Savings could cover", precise.format(available)],
    ["Remaining gap", precise.format(gap - available)]
  ]);
}

function savingsEmergency() {
  const balance = state.savings || 0;
  const goal = sim.emergencyGoal(state);
  const last = state.log.at(-1);
  const progress = clamp(balance / goal.target * 100, 0, 100);
  const disabled = state.age >= 70 ? " disabled" : "";
  return '<div class="investing-grid">'
    + '<section class="panel detail savings-goal"><div class="goal-title"><div class="icon-box mint">' + icon("target")
    + '</div><div><h2>Emergency fund</h2><p>' + (goal.monthly ? 'Goal based on three months of essential bills' : 'Your starter goal')
    + '</p></div></div><div class="goal-figures"><strong>' + precise.format(balance) + '</strong><span>of ' + money(goal.target)
    + '</span></div><progress max="100" value="' + progress + '" aria-label="Emergency fund goal progress"></progress>'
    + '<p class="model-note">' + (goal.monthly ? 'Estimated essentials are ' + money(goal.monthly) + ' a month, including lean living costs, housing, and required home or car payments.'
      : 'Start with $100 for small surprises. As an adult, your goal will reflect your living costs.') + '</p>'
    + '<label class="emergency-toggle"><input type="checkbox" id="auto-emergency"' + (state.autoEmergency !== false ? " checked" : "") + disabled
    + '><span><strong>Cover surprise bills automatically</strong><small>If spending cash is short, the fund covers up to the surprise bill before automatic investments are sold or you borrow.</small></span></label></section>'
    + '<section class="panel detail"><h2>Move money</h2><p>Deposit from spending cash, or withdraw savings back to cash.</p>'
    + '<form id="savings-transfer" class="debt-form"><label for="savings-amount">Amount in dollars</label><div class="trade-controls">'
    + '<input type="number" id="savings-amount" name="amount" inputmode="decimal" step="0.01" min="0.01" required' + disabled
    + '><button class="primary" value="deposit"' + disabled + '>Deposit</button><button class="save" value="withdraw"' + disabled + '>Withdraw</button></div></form>'
    + ledger([["Spending cash", precise.format(state.cash)], ["Available in savings", precise.format(balance)]])
    + '<p class="model-note">' + (sim.savingsAPY * 100).toFixed(0) + '% simulated annual yield. Interest last year ' + precise.format(last?.savingsInterest || 0) + '.</p>'
    + (last?.emergencyUsed ? '<p class="model-note">Your fund covered ' + precise.format(last.emergencyUsed) + ' in surprise bills last year.</p>' : '')
    + '</section>'
    + '<section class="panel detail"><h2>Save automatically</h2><p>Pick a monthly amount you can afford. Start with part of what you save on groceries, rent, or subscriptions.</p>'
    + '<form id="savings-plan" class="debt-form"><label for="monthly-savings">Monthly savings target ($)</label><div class="trade-controls">'
    + '<input type="number" id="monthly-savings" name="monthly" min="0" step="1" required value="' + (state.monthlySavings || 0) + '"' + disabled
    + '><button class="primary"' + disabled + '>Save target</button></div></form>'
    + ledger([["Annual target", money((state.monthlySavings || 0) * 12)], ["Automatically saved last year", precise.format(last?.automaticSavings || 0)]])
    + '<p class="model-note">LifeStax makes one transfer at year-end from money left after bills and debt payments. Transfers pause at your emergency fund goal and can resume after you use it. Set the target to $0 to turn them off.</p>'
    + '<button type="button" class="text-button savings-link" data-view="finances" data-section="budget">Find ways to cut bills ' + icon("arrow") + '</button></section>'
    + '</div>';
}

function savingsBills() {
  const last = state.log.at(-1);
  const disabled = state.age >= 70 ? " disabled" : "";
  return '<div class="investing-grid">' + bucketPanel()
    + '<section class="panel detail"><h2>Plan for holidays</h2><p>Choose what to spend on gifts, meals, and celebrations before the bill arrives in quarter four.</p>'
    + '<form id="holiday-plan" class="debt-form"><label for="holiday-budget">Annual holiday budget ($)</label><div class="trade-controls">'
    + '<input id="holiday-budget" name="budget" type="number" min="0" max="10000" step="1" required value="' + sim.holidayTarget(state) + '"' + disabled
    + '><button class="primary"' + disabled + '>Save holiday budget</button></div></form>'
    + ledger([["Monthly amount to set aside", precise.format(sim.holidayTarget(state) / 12)], ["Holiday spending last year", money(last?.holiday || 0)],
      ["Birthday gifts last year", money(last?.birthday || 0)]])
    + '<p class="model-note">Birthday gifts sometimes arrive in quarter three. Build your holiday plan around money you can count on.</p></section>'
    + '</div>';
}

function savingsPractice() {
  return '<div class="investing-grid">'
    + '<section class="panel detail emergency-practice"><h2>Try a surprise bill</h2><p>Use your current balances to practice. This example leaves your balances as they are.</p>'
    + '<label for="sample-bill">Example expense</label><select id="sample-bill">'
    + [[50, "Bike repair"], [500, "Home repair"], [1450, "Medical bill"], [2100, "Car repair"]].map(([amount, text]) =>
      '<option value="' + amount + '"' + (amount === sampleBill ? ' selected' : '') + '>' + text + ' · ' + money(amount) + '</option>').join("")
    + '</select><div id="practice-result" aria-live="polite">' + billPractice() + '</div></section>'
    + '<section class="panel detail"><h2>Why keep an emergency fund?</h2><div class="lesson"><strong>Give yourself time</strong>'
    + '<p>A repair bill is due as soon as it arrives, even if your investments are down. Savings can help you pay while keeping your shares invested and avoiding new interest charges.</p></div>'
    + '<div class="lesson"><strong>How APY works</strong><p>Annual percentage yield includes compounding. With no transfers, $100 at 3% APY becomes $103 after one year.</p></div>'
    + '<button type="button" class="text-button savings-link" data-view="investing">Compare with the stock market ' + icon("arrow") + '</button></section></div>';
}

function savings() {
  const pages = { emergency: savingsEmergency, bills: savingsBills, practice: savingsPractice };
  return heading("CASH RESERVE", "Savings", "Build a buffer for surprises and set money aside for bills you can plan for.")
    + sectionPicker("savings")
    + pages[openSections.savings]();
}

function credit() {
  const card = state.card;
  const score = sim.creditScore(state);
  const terms = sim.creditTerms;
  const disabled = state.age < 18 || state.age >= 70 ? " disabled" : "";
  const last = state.log.at(-1);
  return heading("BORROWING", "Credit", "See how paying on time, using your limit, and carrying a balance affect your simulated credit.")
    + '<div class="metrics">'
    + stat("debt", "lilac", "Simulated score", score ?? "—", score == null ? "Needs six months of card history" : "Educational score from 300 to 850")
    + stat("wallet", "mint", "Card balance", precise.format(card?.balance || 0), "Balance after payments and interest")
    + stat("chart", "blue", "Reported limit used", Math.round((card?.utilization || 0) * 100) + "%", "From the last statement")
    + stat("car", "peach", "New car-loan APR", Math.round(sim.carOffer(state).apr * 100) + "%", "Simulated quote") + '</div>'
    + '<div class="investing-grid"><section class="panel detail"><h2>Secured starter card</h2>'
    + '<p>A refundable ' + money(terms.deposit) + ' cash deposit backs a ' + money(terms.limit) + ' limit. The card shifts up to ' + money(terms.charge)
    + ' of your existing everyday expenses onto its statement each month.</p>'
    + (card?.active ? '<label class="lesson-label" for="credit-mode">Monthly payment choice</label><select class="lesson-select" id="credit-mode"' + disabled
      + '>' + Object.entries(sim.creditModes).map(([id, label]) => '<option value="' + id + '"' + (card.mode === id ? ' selected' : '')
        + '>' + label + '</option>').join("") + '</select><button class="save" type="button" id="close-credit"'
      + (card.balance ? ' disabled' : disabled) + '>Close card and recover deposit</button>'
      + (card.balance ? '<p class="model-note">Pay the balance before closing.</p>' : '')
      : '<button class="primary savings-link" type="button" id="open-credit"' + disabled + '>Open secured card</button>'
      + (state.age < 18 ? '<p class="model-note">Available at age 18.</p>' : ''))
    + ledger([["Card APR", Math.round(terms.apr * 100) + "%"], ["Interest last year", precise.format(last?.cardInterest || 0)],
      ["Missed payments last year", last?.latePayments || 0]])
    + '</section><section class="panel detail"><h2>How to build credit</h2><div class="lesson"><strong>Pay on time</strong>'
    + '<p>A minimum payment keeps a bill current if it arrives on time. Paying the full statement balance every month avoids purchase interest in this simulation when you have the cash.</p></div>'
    + '<div class="lesson"><strong>Keep the balance manageable</strong><p>A $20 statement on a $200 limit uses 10% of your limit. A rising balance can hurt your simulated score. Use credit for purchases already in your budget.</p></div>'
    + '<p class="model-note">This is a teaching model, using recent payment history and the share of your credit limit reported on your statement. Lenders use different scoring models and also look at affordability. '
    + '<a href="https://www.consumerfinance.gov/consumer-tools/credit-reports-and-scores/" target="_blank" rel="noopener">CFPB credit guide</a></p></section></div>';
}

function investing() {
  const section = openSections.investing;
  const header = heading("SIMULATED MARKET", "Investing", "Explore prices or practice buying and selling with your game cash.")
    + sectionPicker("investing");
  if (section === "learn") return header + window.InvestingView.learn();
  if (section === "retirement") return header + window.InvestingView.retirement()
    + '<section class="panel detail retirement-game"><h2>Workplace savings in your game</h2><p>Your simulated workplace balance is '
    + precise.format(state.retirementFund || 0) + '. The account comparison is separate practice.</p>'
    + '<button type="button" class="text-button" data-view="finances" data-section="income">See pay and benefits ' + icon("arrow") + '</button></section>';
  if (section !== "trade") return header + marketChartPanel() + marketOverview()
    + '<button type="button" class="save" data-view="investing" data-section="learn">Try a market forecast</button>';

  const book = sim.exchange(state);
  const id = selectedSecurity;
  const security = sim.securities[id];
  const sharePrice = book.prices[id];
  const position = book.holdings[id] || { shares: 0, basis: 0 };
  const previous = book.history.at(-2);
  const shareTotal = sim.shareValue(state);
  const basis = Object.values(book.holdings).reduce((total, holding) => total + holding.basis, 0);
  const listing = Object.entries(sim.securities).map(([ticker, item]) =>
    '<button type="button" class="security" data-security="' + ticker + '" aria-pressed="' + (id === ticker) + '">'
    + '<span class="security-ticker">' + ticker + '</span><span class="security-name"><strong>' + item.name
    + '</strong><small>' + item.sector + '</small></span><span class="security-price"><strong>'
    + money(book.prices[ticker]) + '</strong><small>' + (previous ? priceReturn(book.prices[ticker], previous.prices[ticker]) : 'Opening price')
    + '</small></span></button>').join("");
  return header
    + '<div class="metrics">'
    + stat("wallet", "mint", "Cash available", money(state.cash), "Available for trades and bills")
    + stat("chart", "lilac", "Shares value", money(shareTotal), "At current market prices")
    + stat("timeline", "blue", "Open gain or loss", signed(shareTotal - basis), "On shares you still hold")
    + stat("check", "peach", "Realized gain or loss", signed(book.realized), "On shares you sold") + '</div>'
    + '<div class="investing-grid">'
    + '<section class="panel detail trade-panel"><div class="section-head"><div><h2>' + security.name + '</h2><p class="model-note">'
    + id + ' · ' + security.sector + '</p></div><strong class="share-quote">' + money(sharePrice) + '</strong></div>'
    + '<label class="lesson-label" for="chart-security">Company or fund</label>' + securityPicker()
    + '<form id="share-order"><label for="share-quantity">Number of shares</label>'
    + '<div class="trade-controls"><input id="share-quantity" name="quantity" type="number" min="1" step="1" required value="1"'
    + (state.age >= 70 ? ' disabled' : '') + '><button class="primary" value="buy"' + (state.age >= 70 ? ' disabled' : '') + '>Buy shares</button>'
    + '<button class="save" value="sell"' + (state.age >= 70 || !position.shares ? ' disabled' : '') + '>Sell shares</button></div>'
    + '<div class="trade-preview" id="trade-total" aria-live="polite">' + shareOrderPreview(1) + '</div></form>'
    + ledger([
      ["Shares owned", position.shares], ["Average price paid", position.shares ? money(position.basis / position.shares) : "—"],
      ["Value of your shares", money(sharePrice * position.shares)],
      ["Open gain or loss", signed(sharePrice * position.shares - position.basis)]
    ]) + '</section><section class="panel detail market-list"><h2>Market watch</h2><p>Prices update when you advance a year.</p><div class="securities">' + listing + '</div></section>'
    + '<section class="panel detail"><h2>Before you buy ' + id + '</h2><div class="lesson"><strong>What you’re buying</strong><p>'
    + window.InvestingLab.research[id][0] + '</p></div><div class="lesson"><strong>What to watch</strong><p>'
    + window.InvestingLab.research[id][1] + '</p></div><div class="lesson"><strong>'
    + (id === "MKT" ? "Diversification" : "Owning shares")
    + '</strong><p>' + (id === "MKT" ? "A broad fund holds many companies. It can still fall when the whole market declines, but a setback at one company has less impact."
      : "One share gives you a small ownership stake. Compare its current price with what you paid and the broad market’s return to see what you gained or lost.")
    + '</p></div><details class="year-report"><summary>How orders and returns work</summary>'
    + '<p class="model-note">A market order seeks the best available price and can fill at a different price than the quote. A limit order sets the maximum you’ll pay or the minimum you’ll accept, and it may never fill. LifeStax fills at the displayed price and tracks price changes and average cost, without modeling dividends, trading fees, or capital gains taxes.</p>'
    + '<p class="model-note">Total return can include price changes and dividends. A dividend is a payment a company chooses to make to shareholders. Sell shares in LifeStax to turn them into cash for bills.</p></details>'
    + '<button type="button" class="text-button" data-view="investing" data-section="learn">Practice reading market clues ' + icon("arrow") + '</button>'
    + '</section></div>';
}

function shareOrderPreview(shares) {
  const id = selectedSecurity;
  const book = sim.exchange(state);
  const position = book.holdings[id] || { shares: 0, basis: 0 };
  const quote = window.InvestingLab.tradePreview(state.cash, sim.shareValue(state), book.prices[id], position, shares);
  if (!quote) return '<p class="model-note">Enter a valid whole number of shares.</p>';
  const rows = [
    ["Order value", precise.format(quote.amount)],
    ["If you buy", quote.available ? precise.format(quote.cashAfter) + " cash left" : "Short " + precise.format(-quote.cashAfter)]
  ];
  if (quote.sellable) rows.push(["If you sell", signed(quote.saleGain) + " realized gain or loss"]);
  if (quote.available) rows.push([id + " share of your trading holdings after buying", Math.round(quote.concentration * 100) + "%"]);
  return ledger(rows) + '<p class="model-note">At −20% / +20% these shares would be worth ' + money(quote.lower) + ' / '
    + money(quote.higher) + '. These are examples.</p>';
}

function securityPicker() {
  return '<select id="chart-security" class="lesson-select">' + Object.entries(sim.securities).map(([id, security]) =>
    '<option value="' + id + '"' + (id === selectedSecurity ? ' selected' : '') + '>' + id + ' · ' + security.name + '</option>').join("")
    + '</select>';
}

function chartData() {
  const book = sim.exchange(state);
  const practice = book.history.length < 2;
  const sample = [[1, 1], [1.08, 1.20], [1.12, 1.32], [.86, .67], [.98, .90], [1.15, 1.09]];
  const history = practice ? sample.map(([index, stock], i) => ({
    label: "Year " + (i + 1),
    prices: Object.fromEntries(Object.entries(sim.securities).map(([ticker, security]) => [
      ticker, Math.round(security.initial * (ticker === "MKT" ? index : stock))
    ]))
  })) : book.history.map(point => ({ label: "Age " + point.age, prices: point.prices }));
  const points = chartRange === "all" ? history : history.slice(-Number(chartRange) - 1);
  const tickers = selectedSecurity === "MKT" ? ["MKT"] : [selectedSecurity, "MKT"];
  const series = tickers.map(id => points.map(point => (point.prices[id] / points[0].prices[id] - 1) * 100));
  return { points, series, tickers, practice };
}

function marketReadout(data, position) {
  const { points, tickers, series } = data;
  const point = points[position];
  const change = series[0][position] / 100;
  const comparison = tickers.length > 1 ? ' The market index moved ' + percentChange(series[1][position] / 100) + ' over the same period.' : '';
  const lesson = position === 0 ? 'The first point is the baseline. Every percentage on this chart is measured from this price.'
    : change < 0 ? 'A loss needs a larger percentage gain to recover. From this price it would take a '
      + ((1 / (1 + change) - 1) * 100).toFixed(1) + '% rise to return to ' + money(points[0].prices[tickers[0]]) + '.' + comparison
      : 'Over this range, ' + tickers[0] + ' moved ' + percentChange(change) + '.' + comparison
        + ' Try a different starting point to see how the time period affects the return you read.';
  return '<div class="chart-reading"><strong>' + point.label + '</strong>' + tickers.map((id, i) =>
    '<span>' + id + ' <b>' + money(point.prices[id]) + '</b> <small>' + percentChange(series[i][position] / 100) + '</small></span>').join("")
    + '</div><div class="lesson chart-lesson"><strong>Read this move</strong><p>' + lesson + '</p></div>';
}

function marketChartPanel() {
  const data = chartData();
  const position = Math.min(chartPosition ?? data.points.length - 1, data.points.length - 1);
  return '<section class="panel detail market-history"><div class="market-heading"><div><h2>Stock market chart</h2><p class="model-note">'
    + (data.practice ? 'Simulated practice history · your prices appear after one year' : 'Your simulated price history')
    + '</p></div><div class="chart-range" aria-label="Chart range">' + [["1", "1Y"], ["5", "5Y"], ["10", "10Y"], ["all", "All"]].map(([range, name]) =>
      '<button type="button" data-chart-range="' + range + '" aria-pressed="' + (chartRange === range) + '">' + name + '</button>').join("")
    + '</div></div><div class="chart-symbol"><label for="chart-security">Chart symbol</label>' + securityPicker()
    + '<button class="text-button" type="button" data-view="investing" data-section="trade">Buy or sell ' + selectedSecurity + ' ' + icon("arrow") + '</button>'
    + '</div><div class="market-legend">' + data.tickers.map(id => '<span>' + id + (id === "MKT" ? ' · broad-market fund' : '') + '</span>').join("")
    + '</div><canvas id="market-chart" aria-hidden="true"></canvas><div class="chart-scrub"><label for="chart-point">Explore a year</label>'
    + '<input id="chart-point" type="range" min="0" max="' + (data.points.length - 1) + '" value="' + position + '" aria-valuetext="'
    + data.points[position].label + '"></div><div id="market-readout" aria-live="polite">' + marketReadout(data, position) + '</div>'
    + '<details class="year-report"><summary>Read the chart data</summary><div class="chart-table"><table><thead><tr><th scope="col">Year</th>'
    + data.tickers.map(id => '<th scope="col">' + id + ' price</th><th scope="col">' + id + ' return</th>').join("")
    + '</tr></thead><tbody>' + data.points.map((point, i) => '<tr><th scope="row">' + point.label + '</th>'
      + data.tickers.map((id, j) => '<td>' + money(point.prices[id]) + '</td><td>' + percentChange(data.series[j][i] / 100) + '</td>').join("")
      + '</tr>').join("") + '</tbody></table></div></details></section>';
}

function selectChartPoint(position) {
  const data = chartData();
  chartPosition = clamp(position, 0, data.points.length - 1);
  const slider = document.querySelector("#chart-point");
  slider.value = chartPosition;
  slider.setAttribute("aria-valuetext", data.points[chartPosition].label);
  document.querySelector("#market-readout").innerHTML = marketReadout(data, chartPosition);
  drawMarketChart();
}

function drawMarketChart() {
  const canvas = document.querySelector("#market-chart");
  if (!canvas) return;
  const { series, points } = chartData();
  const last = points.length - 1;
  const position = Math.min(chartPosition ?? last, last);
  const rawStep = (Math.max(5, ...series.flat()) - Math.min(-5, ...series.flat())) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 2.5, 5, 10].find(value => value * magnitude >= rawStep) * magnitude;
  const low = Math.floor(Math.min(-5, ...series.flat()) / step) * step;
  const high = Math.ceil(Math.max(5, ...series.flat()) / step) * step;
  const width = canvas.clientWidth, height = canvas.clientHeight, ratio = devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const c = canvas.getContext("2d");
  c.scale(ratio, ratio);
  const x = i => 48 + i * (width - 65) / last;
  const y = value => 12 + (height - 40) * (high - value) / (high - low);
  c.font = "11px system-ui";
  c.fillStyle = "#566077";
  c.textBaseline = "middle";
  c.textAlign = "right";
  for (let value = low; value <= high + step / 10; value += step) {
    c.strokeStyle = Math.abs(value) < .001 ? "#b9c5dd" : "#e5eaf4";
    c.beginPath();
    c.moveTo(x(0), y(value));
    c.lineTo(x(last), y(value));
    c.stroke();
    c.fillText(Number(value.toFixed(1)) + "%", x(0) - 7, y(value));
  }
  c.textAlign = "center";
  for (const i of new Set([0, Math.round(last / 3), Math.round(last * 2 / 3), last])) {
    c.fillText(points[i].label, x(i), height - 12);
  }
  c.strokeStyle = "#acb8ce";
  c.setLineDash([3, 4]);
  c.beginPath();
  c.moveTo(x(position), y(high));
  c.lineTo(x(position), y(low));
  c.stroke();
  const colors = ["#5148dc", "#168178"];
  series.forEach((line, index) => {
    c.strokeStyle = colors[index];
    c.setLineDash(index ? [6, 4] : []);
    c.lineWidth = index ? 2 : 2.75;
    c.beginPath();
    line.forEach((point, i) => i ? c.lineTo(x(i), y(point)) : c.moveTo(x(i), y(point)));
    c.stroke();
    c.setLineDash([]);
    c.beginPath();
    c.arc(x(position), y(line[position]), 4.5, 0, Math.PI * 2);
    c.fillStyle = colors[index];
    c.fill();
  });
}

function timelineView() {
  const entries = [...state.log].reverse();
  return heading("YOUR STORY", "Life timeline", "Follow your life stages and revisit the decisions you made along the way.")
    + '<div class="dashboard-grid"><section class="panel detail"><h2>Decision history</h2>'
    + (entries.length ? '<ol class="history">' + entries.map(entry => '<li><span class="age-tag">AGE ' + entry.age
      + '</span><div><strong>' + escapeText(entry.decision) + '</strong>' + (entry.notes.length ? '<p>' + escapeText(entry.notes.join(" ")) + '</p>' : '')
    + '</div><span>' + money(entry.worth) + '</span>' + yearReport(entry) + '</li>').join("") + '</ol>' : '<div class="empty">' + icon("timeline")
      + '<p>Your decisions will appear here as you play.</p><button class="text-button" data-view="dashboard">Back to dashboard ' + icon("arrow") + '</button></div>')
    + '</section><section class="panel detail stages"><h2>Life stages</h2>' + timeline(false) + '</section></div>';
}

function drawChart() {
  const canvas = document.querySelector("#worth-chart");
  if (!canvas) return;
  const ratio = devicePixelRatio || 1;
  const w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  const c = canvas.getContext("2d");
  c.scale(ratio, ratio);
  const values = state.history.map(point => point.worth);
  const low = Math.min(0, ...values);
  const high = Math.max(500, ...values);
  const left = 62, right = w - 14, top = 21, bottom = h - 32;
  const x = age => left + (right - left) * (age - 10) / 60;
  const y = value => bottom - (value - low) / (high - low) * (bottom - top);
  c.font = "11px system-ui";
  c.fillStyle = "#6e748b";
  c.textAlign = "right";
  for (let i = 0; i <= 4; i++) {
    const value = low + i * (high - low) / 4;
    c.strokeStyle = "#e9e7f0";
    c.beginPath();
    c.moveTo(left, y(value));
    c.lineTo(right, y(value));
    c.stroke();
    const label = Math.abs(value) >= 1000 ? (value / 1000).toFixed(0) + "k" : Math.round(value);
    c.fillText("$" + label, left - 8, y(value) + 4);
  }
  c.textAlign = "center";
  for (const age of [10, 20, 30, 40, 50, 60, 70]) c.fillText(age, x(age), bottom + 20);
  c.beginPath();
  state.history.forEach((point, index) => {
    if (index === 0) c.moveTo(x(point.age), y(point.worth));
    else c.lineTo(x(point.age), y(point.worth));
  });
  c.strokeStyle = "#714fe8";
  c.lineWidth = 2.5;
  c.stroke();
  c.beginPath();
  c.arc(x(state.age), y(values.at(-1)), 4, 0, Math.PI * 2);
  c.fillStyle = "#714fe8";
  c.fill();
}

function readLocation() {
  const [anchor, section] = location.hash.split("/");
  const page = Object.keys(anchors).find(key => anchors[key] === anchor) || "dashboard";
  if (sections[page] && Object.hasOwn(sections[page], section)) openSections[page] = section;
  return page;
}

function render(focus = false, navigation = false) {
  yearView = sim.yearProgress(state);
  const section = openSections[route];
  const anchor = anchors[route] ? anchors[route] + (section ? "/" + section : "") : "";
  if (anchor !== location.hash) {
    const url = anchor || location.pathname + location.search;
    if (navigation) history.pushState(null, "", url);
    else history.replaceState(null, "", url);
  }
  document.querySelector("#crumb").textContent = labels[route];
  for (const button of document.querySelectorAll(".nav button, #open-glossary")) {
    if (button.dataset.view === route) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  view.innerHTML = ({ dashboard, finances, savings, investing, credit, timeline: timelineView, guide: guideView, glossary: glossaryView, apartment: apartmentView, story: storyView, myLife, rival })[route]();
  if (yearView && ["finances", "savings", "investing", "credit"].includes(route)) {
    for (const id of yearForms) {
      for (const field of view.querySelectorAll('#' + id + ' input, #' + id + ' select, #' + id + ' button')) field.disabled = true;
    }
    for (const id of yearButtons) {
      const button = view.querySelector("#" + id);
      if (button) button.disabled = true;
    }
    for (const field of view.querySelectorAll(locksDuringYear)) field.disabled = true;
    view.querySelector(".heading").insertAdjacentHTML("afterend", '<div class="year-locked panel"><p>Your annual plan is set for now. '
      + 'This page shows your opening balances and settings. Make cash choices on the Dashboard this quarter.</p>'
      + '<button type="button" class="text-button" data-view="dashboard">Go to quarter ' + (yearView.count + 1) + ' ' + icon("arrow") + '</button></div>');
  }
  const worksheet = view.querySelector("#guide-worksheet");
  if (worksheet) {
    for (const [name, value] of Object.entries(guideDraft)) worksheet.elements[name].value = value;
  }
  paintIcons();
  drawChart();
  drawMarketChart();
  if (focus) view.querySelector("h1").focus();
}

let pendingAction;
function confirmAction(title, description, label, action) {
  confirmBox.querySelector("#confirm-title").textContent = title;
  confirmBox.querySelector("#confirm-text").textContent = description;
  confirmBox.querySelector("#confirm-action").textContent = label;
  confirmBox.returnValue = "";
  pendingAction = action;
  confirmBox.showModal();
}

confirmBox.addEventListener("close", () => {
  if (confirmBox.returnValue === "proceed") pendingAction();
  pendingAction = null;
});

document.addEventListener("click", event => {
  const menu = document.querySelector("#game-menu");
  if (!menu.contains(event.target)) menu.open = false;
  const button = event.target.closest("button");
  if (!button) return;
  if (button.id === "open-player-goal") {
    showPlayerGoal();
    return;
  }
  if (button.id === "close-player-goal") {
    playerGoalDialog.close();
    return;
  }
  if (button.id === "clear-player-goal" && sim.canChangeGoal(state)) {
    const { playerGoal, ...next } = state;
    state = next;
    playerGoalDialog.close();
    if (write(storage.current)) announce("Goal removed.");
    render();
    view.querySelector("#open-player-goal").focus();
    return;
  }
  if (button.hasAttribute("data-tutorial-open")) {
    tutorial.querySelector("#tutorial-search").value = "";
    showTutorialTopics();
    tutorial.showModal();
    tutorial.querySelector("h2").focus();
    return;
  }
  if (button.id === "close-tutorial") {
    tutorial.close();
    return;
  }
  if (button.id === "tutorial-glossary") {
    glossaryFrom = route === "glossary" ? glossaryFrom : route;
    glossaryTopic = "all";
    glossaryQuery = tutorial.querySelector("#tutorial-search").value.trim();
    tutorial.close();
    route = "glossary";
    render(true, true);
    return;
  }
  if (state.year && yearButtons.has(button.id)) return;
  if (button.id === "restart-job-story") {
    confirmAction("Start a different route?", "This resets your three-turn story so you can try another goal or commute.", "Restart story", () => {
      story = storyModel.fresh();
      saveStory();
      render(true);
    });
  }
  if (button.dataset.view) {
    if (button.dataset.view === "glossary" && route !== "glossary") glossaryFrom = route;
    if (Object.hasOwn(glossaryModel.topics, button.dataset.glossaryOpen)) {
      glossaryTopic = button.dataset.glossaryOpen;
      glossaryQuery = "";
    }
    const target = button.dataset.view;
    const section = button.dataset.section;
    const sectionButton = button.closest(".section-picker");
    if (section && sections[target] && Object.hasOwn(sections[target], section)) openSections[target] = section;
    route = target;
    render(!sectionButton, true);
    if (sectionButton) view.querySelector('.section-picker [data-section="' + section + '"]').focus({ preventScroll: true });
  }
  if (button.dataset.glossaryTopic) {
    glossaryTopic = button.dataset.glossaryTopic;
    updateGlossary();
  }
  if (button.id === "new-apartment-case") {
    apartmentCase = (apartmentCase + 1) % apartmentModel.cases.length;
    apartmentDraft = {};
    apartmentAttempt = null;
    render(true);
  }
  if (button.id === "clear-glossary" || button.id === "reset-glossary") {
    glossaryQuery = "";
    if (button.id === "reset-glossary") glossaryTopic = "all";
    updateGlossary();
    view.querySelector("#glossary-query").focus();
  }
  if (button.id === "guide-replay") {
    guideReplay = true;
    render();
    view.querySelector(".guide-replay").setAttribute("tabindex", "-1");
    view.querySelector(".guide-replay").focus();
  }
  if (button.id === "guide-restart") {
    confirmAction("Start the practice over?", "This clears the 90-day practice progress.", "Restart practice", () => {
      guide = guideModel.newRun();
      guideReplay = false;
      saveGuide();
      render(true);
    });
  }
  if (button.dataset.security) {
    selectedSecurity = button.dataset.security;
    chartPosition = null;
    render();
    view.querySelector('[data-security="' + selectedSecurity + '"]').focus();
  }
  if (button.dataset.chartRange) {
    chartRange = button.dataset.chartRange;
    chartPosition = null;
    render();
    view.querySelector('[data-chart-range="' + chartRange + '"]').focus();
  }
  if (button.id === "cancel-renewal" && state.age < 70 && sim.renewalCost(state)) {
    state.cancelRenewalAge = state.age;
    if (write(storage.current)) announce("This year’s subscription renewal was canceled.");
    render();
  }
  if (button.id === "open-credit" || button.id === "close-credit") {
    const opening = button.id === "open-credit";
    const next = sim.changeCard(state, opening ? "open" : "close");
    if (next === state) {
      announce(opening ? "Keep $200 in spending cash for the deposit." : "Pay the card balance before closing.");
      return;
    }
    state = next;
    choiceId = null;
    if (write(storage.current)) announce(opening ? "Secured card opened." : "Card closed and the deposit returned.");
    render(true);
  }
  if (button.id === "apply-local-budget" || button.id === "remove-local-budget") {
    if (state.age >= 70) return;
    state.localBudget = button.id === "apply-local-budget";
    if (state.localBudget) {
      const habits = new Set(state.spendingHabits || []);
      if (roommatesInExample) habits.add("roommate");
      else habits.delete("roommate");
      state.spendingHabits = [...habits];
    }
    if (write(storage.current)) announce(state.localBudget ? "Pittsburgh costs will apply to your next year." : "Standard costs will apply to your next year.");
    render();
    view.querySelector("#apply-local-budget").focus();
  }
  if (button.dataset.payday || button.id === "retry-payday") {
    const option = sim.payday.options.find(item => item.id === button.dataset.payday);
    paydayAttempt = option ? { option, surprise: sim.paydaySurprise() } : null;
    const controls = view.querySelector("#payday-practice-controls");
    controls.innerHTML = paydayPracticeControls();
    paintIcons();
    controls.querySelector(paydayAttempt ? "h3" : "button").focus();
  }
  if (button.id === "advance") {
    const next = sim.beginYear(state, choiceId);
    if (next === state) return;
    state = next;
    choiceId = null;
    write(storage.current);
    render();
    focusQuarter();
  }
  if (button.id === "start-rival" && rivalModel.canStart(state)) {
    state = rivalModel.start(state);
    if (write(storage.current)) announce("Computer match started at age " + state.age + ".");
    render(true);
  }
  if (["save", "load", "new"].includes(button.id)) {
    menu.open = false;
    menu.querySelector("summary").focus();
  }
  if (button.id === "save" && write(storage.checkpoint)) announce("Checkpoint saved at age " + state.age
    + (state.year ? ", quarter " + (state.year.plans.length + 1) : "") + ".");
  if (button.id === "load") {
    const saved = read(storage.checkpoint);
    if (!saved) return announce("Use Save checkpoint in the game menu to create a checkpoint.");
    confirmAction("Load your checkpoint?", "Return to age " + saved.age + (saved.year ? ", quarter " + (saved.year.plans.length + 1) : "")
      + ", and replace your current progress.", "Load checkpoint", () => {
      state = saved;
      choiceId = null;
      route = "dashboard";
      if (write(storage.current)) announce("Checkpoint loaded.");
      render(true);
    });
  }
  if (button.id === "new") {
    confirmAction("Start a new life?", "Start over at age 10. Your saved checkpoint remains available.", "Start new game", () => {
      state = sim.newGame();
      choiceId = null;
      route = "dashboard";
      if (write(storage.current)) announce("New game started.");
      render(true);
    });
  }
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && tutorial.open) {
    event.preventDefault();
    tutorial.close();
    return;
  }
  const menu = document.querySelector("#game-menu");
  if (event.key === "Escape" && menu.open) {
    menu.open = false;
    menu.querySelector("summary").focus();
  }
});

document.addEventListener("submit", event => {
  const form = event.target;
  if (form.id === "personal-goal") {
    event.preventDefault();
    const next = sim.setPlayerGoal(state, form.elements.kind.value, form.elements.amount.valueAsNumber);
    if (next === state) return;
    state = next;
    playerGoalDialog.close();
    if (write(storage.current)) announce("Money goal saved.");
    render();
    view.querySelector("#open-player-goal").focus();
    return;
  }
  if (state.year && yearForms.has(form.id)) {
    event.preventDefault();
    return;
  }
  if (form.id === "quarter-turn") {
    event.preventDefault();
    const previous = state;
    const next = rivalModel.advanceQuarter(state, form.elements.plan.value);
    if (next === state) return;
    state = next;
    if (write(storage.current)) {
      if (next.year) announce("Quarter " + next.year.plans.length + " complete. Progress saved.");
      else announce("You reached age " + next.age + ". Net worth changed by " + signed(sim.netWorth(next) - sim.netWorth(previous)) + ".");
    }
    render(!next.year);
    if (next.year) focusQuarter();
    return;
  }
  if (form.id === "job-turn") {
    event.preventDefault();
    let next;
    if (story.step === 0) {
      const commute = form.elements.commute.value;
      if (!Object.hasOwn(storyModel.routes, commute)) return;
      next = { ...story, step: 1, goal: form.elements.goal.value, commute,
        backup: Object.keys(storyModel.routes[commute].alternatives)[0] };
    } else if (story.step === 1) {
      next = { ...story, step: 2, backup: form.elements.backup.value };
    } else if (story.step === 2) {
      next = { ...story, step: 3, decision: form.elements.decision.value };
    }
    if (!storyModel.valid(next)) return;
    story = next;
    saveStory();
    render(true);
    return;
  }
  if (form.id === "apartment-challenge") {
    event.preventDefault();
    const listingId = form.elements.listing.value;
    const moveDay = Number(form.elements.day.value);
    const comparison = apartmentModel.result(apartmentCase, listingId, moveDay);
    if (!comparison) return;
    const answers = Object.fromEntries(Object.keys(apartmentModel.skills).map(id => [id, form.elements[id].valueAsNumber]));
    if (form.elements.direction.value === "short") answers.beforePayday *= -1;
    const correct = new Set(Object.keys(answers).filter(id => answers[id] === comparison[id]));
    for (const skill of correct) practicedSkills.add(skill);
    try {
      localStorage.setItem(skillKey, JSON.stringify([...practicedSkills]));
    } catch {
      announce("Your checklist will be available until you close this tab.");
    }
    const other = listingId === "nearby" ? "farther" : "nearby";
    const scenario = apartmentModel.cases[apartmentCase];
    apartmentAttempt = { comparison, correct, moveDay, listing: scenario.listings[listingId],
      alternate: apartmentModel.result(apartmentCase, other, moveDay), alternateName: scenario.listings[other].name };
    view.querySelector("#apartment-recap").innerHTML = apartmentRecap();
    view.querySelector("#skill-checklist").innerHTML = skillChecklist();
    view.querySelector("#apartment-recap h2").focus();
    return;
  }
  if (form.id === "guide-month") {
    event.preventDefault();
    if (guide.step >= 3) return;
    guide = { ...guide, step: guide.step + 1 };
    saveGuide();
    render(true);
    return;
  }
  if (form.id === "guide-worksheet") {
    event.preventDefault();
    const fields = [
      ["Next payday and take-home amount", "payday"], ["Bills due before payday", "bills"],
      ["Amount to set aside and savings goal", "savings"], ["One cost I can change", "change"]
    ];
    const content = "My next-paycheck plan\n\n" + fields.map(([label, field]) =>
      label + "\n" + (form.elements[field].value.trim() || "________________________________") + "\n").join("\n");
    const link = document.createElement("a");
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    link.href = url;
    link.download = "my-next-paycheck-plan.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  if (form.id === "bucket-transfer") {
    event.preventDefault();
    const id = form.elements.bucket.value;
    const amount = form.elements.amount.valueAsNumber;
    const direction = event.submitter?.value || "deposit";
    const next = sim.bucketTransfer(state, id, direction, amount);
    if (next === state) {
      announce(direction === "deposit" ? "There’s too little spending cash for this transfer." : "There’s too little money in this bucket.");
      return;
    }
    state = next;
    choiceId = null;
    if (write(storage.current)) announce((direction === "deposit" ? "Set aside " : "Moved back ") + precise.format(amount) + ".");
    render();
    view.querySelector("#bucket-id").value = id;
    view.querySelector("#bucket-amount").focus();
  }
  if (form.id === "share-order") {
    event.preventDefault();
    const shares = form.elements.quantity.valueAsNumber;
    const direction = event.submitter?.value || "buy";
    const next = sim.trade(state, selectedSecurity, direction, shares);
    if (next === state) {
      announce(direction === "sell" ? "You don’t own that many shares." : "There’s too little cash for that order.");
      return;
    }
    state = next;
    choiceId = null;
    if (write(storage.current)) {
      announce((direction === "buy" ? "Bought " : "Sold ") + shares + " " + selectedSecurity + (shares === 1 ? " share." : " shares."));
    }
    render();
    view.querySelector("#share-quantity").focus();
  }
  if (form.id === "debt-plan") {
    event.preventDefault();
    const rate = form.elements.rate.valueAsNumber;
    const strategy = form.elements.strategy.value;
    if (state.age >= 70 || !Number.isInteger(rate) || rate < 0 || rate > 100 || !Object.hasOwn(sim.debtStrategies, strategy)) return;
    state.debtRate = rate;
    state.debtStrategy = strategy;
    if (write(storage.current)) announce("Debt plan saved at " + rate + "% of take-home pay.");
    render();
    view.querySelector("#debt-rate").focus();
  }
  if (form.id === "savings-transfer") {
    event.preventDefault();
    const amount = form.elements.amount.valueAsNumber;
    const direction = event.submitter?.value || "deposit";
    const next = sim.transferSavings(state, direction, amount);
    if (next === state) {
      announce(direction === "deposit" ? "There’s too little spending cash for that deposit." : "There’s too little savings for that withdrawal.");
      return;
    }
    state = next;
    choiceId = null;
    if (write(storage.current)) {
      announce((direction === "deposit" ? "Deposited " : "Withdrew ") + precise.format(amount) + ".");
    }
    render();
    view.querySelector("#savings-amount").focus();
  }
  if (form.id === "savings-plan") {
    event.preventDefault();
    const amount = form.elements.monthly.valueAsNumber;
    if (state.age >= 70 || !Number.isSafeInteger(amount) || amount < 0) return;
    state.monthlySavings = amount;
    if (write(storage.current)) announce(amount ? "Savings target set to " + money(amount) + " a month." : "Automatic savings are off.");
    render();
    view.querySelector("#monthly-savings").focus();
  }
  if (form.id === "work-plan") {
    event.preventDefault();
    const plan = form.elements.plan.value;
    if (state.age >= 70 || !Object.hasOwn(sim.workPlans, plan)) return;
    state.workPlan = plan;
    if (write(storage.current)) announce("Work plan saved.");
    render();
    view.querySelector("#work-choice").focus();
  }
  if (form.id === "holiday-plan") {
    event.preventDefault();
    const amount = form.elements.budget.valueAsNumber;
    if (state.age >= 70 || !Number.isInteger(amount) || amount < 0 || amount > 10000) return;
    state.holidayBudget = amount;
    if (write(storage.current)) announce("Holiday budget saved at " + money(amount) + " a year.");
    render();
    view.querySelector("#holiday-budget").focus();
  }
});

document.addEventListener("input", event => {
  if (event.target.id === "tutorial-search") {
    showTutorialTopics();
    return;
  }
  if (event.target.form?.id === "apartment-challenge") {
    apartmentDraft[event.target.name] = event.target.value;
    if (apartmentAttempt) {
      apartmentAttempt = null;
      view.querySelector("#apartment-recap").innerHTML = "";
    }
    return;
  }
  if (event.target.id === "glossary-query") {
    glossaryQuery = event.target.value;
    updateGlossary();
    return;
  }
  if (event.target.form?.id === "guide-worksheet") {
    guideDraft[event.target.name] = event.target.value;
    return;
  }
  if (event.target.id === "chart-point") {
    selectChartPoint(event.target.valueAsNumber);
    return;
  }
  if (event.target.id !== "share-quantity") return;
  document.querySelector("#trade-total").innerHTML = shareOrderPreview(event.target.valueAsNumber);
});

document.addEventListener("pointerup", event => {
  if (event.target.id !== "market-chart") return;
  const { left, width } = event.target.getBoundingClientRect();
  selectChartPoint(Math.round((event.clientX - left - 48) / (width - 65) * (chartData().points.length - 1)));
});

document.addEventListener("change", event => {
  const field = event.target;
  if (field.id === "player-goal-kind") {
    goalField();
    return;
  }
  if (field.id === "quarter-replay-choice") {
    view.querySelector("#quarter-replay-results").innerHTML = quarterComparisonResult(sim.compareQuarter(state, field.value));
    return;
  }
  if (state.year && field.matches(locksDuringYear)) return;
  if (field.form?.id === "guide-month") {
    const candidate = { ...guide, [field.name]: field.value };
    if (!guideModel.isRun(candidate)) return;
    guide = candidate;
    saveGuide();
    document.querySelector("#guide-choice-notes").innerHTML = guideChoiceNotes(guide);
    document.querySelector("#guide-calendar").innerHTML = guideCalendar(guideModel.simulate(guide, guide.step).months.at(-1));
    return;
  }
  if (field.id === "chart-security" && Object.hasOwn(sim.securities, field.value)) {
    selectedSecurity = field.value;
    chartPosition = null;
    render();
    view.querySelector("#chart-security").focus();
    return;
  }
  if (field.id === "example-roommate") {
    roommatesInExample = field.checked;
    document.querySelector("#paycheck-example").innerHTML = paycheckExample();
  }
  if (field.id === "work-choice") document.querySelector("#work-estimate").innerHTML = workEstimate(field.value);
  if (field.id === "debt-compare-extra") {
    comparisonExtra = Number(field.value);
    document.querySelector("#debt-comparison").innerHTML = debtComparison();
  }
  if (field.id === "credit-mode" && state.card?.active && state.age < 70 && Object.hasOwn(sim.creditModes, field.value)) {
    state.card.mode = field.value;
    if (write(storage.current)) announce("Card payment choice saved.");
  }
  if (field.id === "sample-bill") {
    sampleBill = Number(field.value);
    document.querySelector("#practice-result").innerHTML = billPractice();
  }
  if (field.id === "auto-emergency") {
    state.autoEmergency = field.checked;
    if (write(storage.current)) announce(field.checked ? "Automatic emergency coverage is on." : "Automatic emergency coverage is off.");
  }
  if (field.dataset.habit && state.age < 70 && Object.hasOwn(sim.spendingHabits, field.dataset.habit)) {
    const active = new Set(state.spendingHabits || []);
    if (field.checked) active.add(field.dataset.habit);
    else active.delete(field.dataset.habit);
    state.spendingHabits = [...active];
    write(storage.current);
    document.querySelector("#spending-summary").innerHTML = spendingSummary();
  }
  if (field.name === "choice") {
    choiceId = field.value;
    document.querySelector("#advance").disabled = false;
    document.querySelector("#turn-hint").textContent = "Next, choose a plan for quarter one.";
    document.querySelector("#choice-preview").innerHTML = choicePreview();
  }
  if (field.dataset.setting) {
    const key = field.dataset.setting;
    state[key] = key === "savingsRate" ? Number(field.value) : field.value;
    if (write(storage.current)) announce("Financial settings saved.");
    const activeKey = field.dataset.setting;
    render();
    view.querySelector('[data-setting="' + activeKey + '"]').focus();
  }
});
window.addEventListener("hashchange", () => {
  const previousSection = openSections[route];
  const next = readLocation();
  if (next === route && openSections[next] === previousSection) return;
  if (next === "glossary") glossaryFrom = route;
  route = next;
  render(true);
});

window.addEventListener("resize", () => {
  drawChart();
  drawMarketChart();
});
render();
