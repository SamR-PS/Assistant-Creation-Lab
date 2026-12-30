(function (root) {
  "use strict";

  const sim = typeof module === "object" && module.exports ? require("./simulation") : root.LifeStax;
  const careers = {
    tech: { name: "Technology", roles: [["IT support specialist", 43000, 59000], ["Junior software developer", 57000, 79000]] },
    business: { name: "Business", roles: [["Staff accountant", 48000, 63000], ["Marketing coordinator", 42000, 56000]] },
    health: { name: "Health", roles: [["Health program assistant", 40000, 54000], ["Registered nurse (requires licensure)", 60000, 79000]] },
    education: { name: "Education & public service", roles: [["Teacher (may require licensure)", 42000, 58000], ["Program coordinator", 41000, 55000]] },
    trades: { name: "Trades & technical services", roles: [["Electrical apprentice", 36000, 50000], ["Engineering technician", 46000, 62000]] },
    arts: { name: "Arts & communications", roles: [["Junior graphic designer", 39000, 54000], ["Communications assistant", 40000, 55000]] }
  };

  const schoolFields = [
    ["tuition", "Tuition & required fees", 12500, 4600],
    ["books", "Books & supplies", 1000, 850],
    ["housing", "Housing & food", 11500, 7200],
    ["transport", "Transportation", 900, 1500],
    ["other", "Other expenses", 1400, 1400],
    ["grant", "Grants after applying for aid", 3000, 2200],
    ["scholarship", "Scholarships", 2000, 500]
  ];
  const fields = {
    age: [18, 13, 90], years: [4, 1, 6], transfer: [2, 0, 5], savings: [2500, 0, 1000000],
    hours: [12, 0, 40], weeks: [36, 0, 52], wage: [15, 0, 1000],
    internship: [0, 0, 100000], loan: [10000, 0, 100000], apr: [6, 0, 25],
    term: [10, 1, 30], rent: [1100, 0, 20000], bills: [1050, 0, 20000],
    salary: [0, 0, 1000000]
  };
  const moneyKeys = ["tuition", "books", "housing", "transport", "other"];
  const offers = { typical: "Start with a midrange offer", delayed: "Three months of rejections, then a lower offer", declined: "No offer in the first year" };
  const semesterSurprise = 250;
  const semesterChoices = {
    keep: { name: "Keep my current budget", description: "Pay bills on their regular dates and use the savings you started with." },
    installments: { name: "Use a tuition payment plan", description: "Split tuition into three payments. Books and living costs are still due, and the plan costs $35." },
    shifts: { name: "Pick up extra shifts", description: "Work up to four extra hours a week for six weeks. The pay comes later, and you have less time to study." },
    trim: { name: "Cut optional spending", description: "Reduce your other expenses by up to $50 per month for this semester." }
  };
  const cents = amount => Math.round(amount * 100) / 100;
  const bounded = (value, fallback, min, max) => {
    const number = value === "" || value == null ? NaN : Number(value);
    return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
  };
  const label = (value, fallback = "") => typeof value === "string" ? value.trim().slice(0, 90) || fallback : fallback;

  function normalize(raw = {}) {
    if (!raw || typeof raw !== "object") raw = {};
    const settings = Object.fromEntries(Object.entries(fields).map(([key, limits]) => [key, bounded(raw[key], ...limits)]));
    for (const key of ["age", "years", "transfer", "hours", "weeks", "term"]) settings[key] = Math.round(settings[key]);
    settings.transfer = Math.min(settings.transfer, settings.years - 1);
    settings.major = label(raw.major, "Exploring my options");
    settings.academicYear = label(raw.academicYear);
    settings.track = Object.hasOwn(careers, raw.track) ? raw.track : "tech";
    settings.role = raw.role === "1" || raw.role === 1 ? 1 : 0;
    settings.offer = Object.hasOwn(offers, raw.offer) ? raw.offer : "typical";
    for (const [prefix, fallback, exampleIndex] of [["u", "Example university", 2], ["c", "Example community college", 3]]) {
      settings[prefix + "Name"] = label(raw[prefix + "Name"], fallback);
      settings[prefix + "Source"] = ["estimate", "offer"].includes(raw[prefix + "Source"]) ? raw[prefix + "Source"] : "example";
      settings[prefix + "Renew"] = raw[prefix + "Renew"] !== false;
      settings[prefix + "Late"] = raw[prefix + "Late"] === true;
      for (const entry of schoolFields) {
        const key = prefix + entry[0];
        settings[key] = bounded(raw[key], entry[exampleIndex], 0, 250000);
      }
    }
    return settings;
  }

  function afterTax(wages) {
    return cents(Math.max(0, sim.takeHomePay(wages) - wages * .0765));
  }

  function monthlyPayment(balance, apr, years) {
    if (!balance) return 0;
    const months = years * 12;
    const rate = apr / 1200;
    return cents(rate ? balance * rate / -Math.expm1(-months * Math.log1p(rate)) : balance / months);
  }

  function schoolYear(p, prefix, yearAtSchool, index, cash, balance, adjustment) {
    const aidCosts = cents(moneyKeys.reduce((sum, key) => sum + p[prefix + key], 0) - (adjustment?.cut || 0));
    const cost = cents(aidCosts + (adjustment ? semesterSurprise + adjustment.fee : 0));
    const grant = Math.min(aidCosts, p[prefix + "grant"]);
    const scholarship = yearAtSchool === 0 || p[prefix + "Renew"]
      ? Math.min(aidCosts - grant, p[prefix + "scholarship"]) : 0;
    const aid = cents(grant + scholarship);
    const internship = index === p.years - 1 && p.internship > 0;
    const wages = internship ? p.internship : p.hours * p.weeks * p.wage;
    const earnings = afterTax(wages + (adjustment?.wages || 0));
    const need = cents(Math.max(0, cost - aid - cash - earnings));
    const draw = cents(Math.min(p.loan, need));
    const gap = cents(need - draw);
    // One semester of tuition and books plus one month's living costs, before wages arrive.
    const firstBill = (p[prefix + "tuition"] + p[prefix + "books"]) / 2
      + (p[prefix + "housing"] + p[prefix + "transport"] + p[prefix + "other"]) / 12;
    const upfront = cents(Math.max(0, firstBill - cash - draw / 2 - (p[prefix + "Late"] ? 0 : aid / 2)));
    const endCash = cents(Math.max(0, cash + earnings + aid + draw - cost));
    const accrued = cents((balance + draw / 2) * p.apr / 100);
    return {
      name: p[prefix + "Name"], source: p[prefix + "Source"], age: p.age + index, cost, grant, scholarship, aid,
      netCost: cents(cost - aid), earnings, draw, gap, upfront, endCash, accrued,
      internship, debt: cents(balance + draw), late: p[prefix + "Late"]
    };
  }

  function careerYear(p, debt, cash) {
    const [title, low, high] = careers[p.track].roles[p.role];
    const wait = { typical: 0, delayed: 3, declined: 12 }[p.offer];
    const annualSalary = p.salary || (p.offer === "delayed" ? low : (low + high) / 2);
    const gross = cents(annualSalary * (12 - wait) / 12);
    const net = afterTax(gross);
    const loanPayment = monthlyPayment(debt, p.apr, p.term);
    const living = p.rent + p.bills;
    const expenses = cents(living * 12 + loanPayment * 6);
    const average = cents((net - expenses) / 12);
    let available = cash;
    let bridge = 0;
    for (let month = 0; month < 12; month++) {
      available = cents(available + (month >= wait ? net / (12 - wait) : 0) - living
        - (month >= 6 ? loanPayment : 0));
      bridge = Math.max(bridge, -available);
    }
    return { title, wait, gross, net, loanPayment, living, expenses, average, bridge };
  }

  function path(p, transferYears, firstSemester) {
    const rows = [];
    let cash = p.savings;
    let principal = 0;
    let interest = 0;
    for (let i = 0; i < p.years; i++) {
      const community = i < transferYears;
      const row = schoolYear(p, community ? "c" : "u", community ? i : i - transferYears, i, cash, principal,
        i === 0 ? firstSemester : undefined);
      cash = row.endCash;
      interest = cents(interest + row.accrued);
      principal = row.debt;
      rows.push(row);
    }
    const debt = cents(principal + interest);
    const sum = key => cents(rows.reduce((total, row) => total + row[key], 0));
    return {
      rows, transferYears, cost: sum("cost"), aid: sum("aid"), netCost: sum("netCost"),
      earnings: sum("earnings"), gap: sum("gap"), upfront: Math.max(...rows.map(row => row.upfront)),
      cash, principal, interest, debt, graduationAge: p.age + p.years,
      career: careerYear(p, debt, cash)
    };
  }

  function compare(raw) {
    const settings = normalize(raw);
    return {
      settings, direct: path(settings, 0),
      transfer: settings.transfer ? path(settings, settings.transfer) : null
    };
  }

  function semesterChallenge(plan, route, choice) {
    const baseline = route === "transfer" ? plan.transfer : plan.direct;
    if (!baseline || !Object.hasOwn(semesterChoices, choice)) return null;
    const p = plan.settings;
    const school = baseline.transferYears ? "c" : "u";
    const tuition = cents(p[school + "tuition"] / 2);
    const books = cents(p[school + "books"] / 2);
    const installments = choice === "installments" && tuition > 0;
    const fee = installments ? 35 : 0;
    const weeklyHours = choice === "shifts" ? Math.min(4, 40 - p.hours) : 0;
    const wages = cents(weeklyHours * 6 * p.wage);
    const cut = choice === "trim" ? cents(Math.min(50, p[school + "other"] / 48) * 6) : 0;
    const projection = path(p, baseline.transferYears, { fee, wages, cut });
    const firstYear = projection.rows[0];
    const originalWages = firstYear.internship ? p.internship : p.hours * p.weeks * p.wage;
    const baselineNet = afterTax(originalWages);
    const extraNet = cents(firstYear.earnings - baselineNet);
    const plannedWork = firstYear.internship ? 0 : cents(baselineNet / 2);
    const living = cents((p[school + "housing"] + p[school + "transport"] + p[school + "other"]) / 2 - cut);
    const tuitionThird = cents(tuition / 3);
    const aid = cents(firstYear.aid / 2);
    const loan = cents(firstYear.draw / 2);
    const portion = (total, index, count) => cents(cents((index + 1) * total / count) - cents(index * total / count));
    const calendar = [];
    let balance = p.savings;
    let peakGap = 0;
    function post(date, items) {
      const entries = items.filter(([, amount]) => amount);
      balance = cents(balance + entries.reduce((sum, [, amount]) => sum + amount, 0));
      peakGap = Math.max(peakGap, -balance);
      calendar.push({ date, entries, balance });
    }
    for (let month = 0; month < 6; month++) {
      const tuitionDue = installments
        ? ({ 0: tuitionThird, 2: tuitionThird, 4: cents(tuition - 2 * tuitionThird) })[month] || 0
        : month === 0 ? tuition : 0;
      post(month === 0 ? "Move-in · bills due" : "Month " + (month + 1) + " · bills due", [
        ["Planned student loan", month === 0 ? loan : 0], ["Tuition", -tuitionDue],
        ["Books", month === 0 ? -books : 0], ["Living costs", -portion(living, month, 6)],
        ["Payment plan fee", month === 0 ? -fee : 0]
      ]);
      if (month === 0) post("Week 2 · surprise bill", [["Phone repair", -semesterSurprise]]);
      post("Month " + (month + 1) + " · money arrives", [
        ["Grants and scholarships", month === 1 ? aid : 0],
        ["Regular take-home pay", portion(plannedWork, month, 6)],
        ["Extra shift pay after taxes", month === 1 || month === 2 ? portion(extraNet, month - 1, 2) : 0]
      ]);
    }
    return {
      calendar, opening: p.savings, balance, peakGap, firstBill: calendar[0].balance, fee,
      extraNet, cut, debt: projection.debt, projectionGap: projection.gap
    };
  }

  const api = { careers, schoolFields, fields, offers, normalize, compare, monthlyPayment, semesterSurprise, semesterChoices, semesterChallenge };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.MyLifeModel = api;
})(globalThis);
