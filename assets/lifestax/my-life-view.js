(function (root) {
  "use strict";

  const model = root.MyLifeModel;
  const key = "lifestax.my-life.v1";
  const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const price = value => usd.format(Math.round(value) || 0);
  const esc = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  const sources = { example: "Simulated example", estimate: "Your estimates", offer: "Your school’s figures" };
  let plan;
  let semester = null;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && typeof saved === "object" && !Array.isArray(saved)) plan = model.compare(saved);
  } catch {
    // The planner also works without browser storage.
  }

  function options(entries, current) {
    return entries.map(([value, text]) => '<option value="' + esc(value) + '"'
      + (String(value) === String(current) ? ' selected' : '') + '>' + esc(text) + '</option>').join("");
  }

  function control(p, name, caption, kind = "number") {
    const input = kind === "text" ? 'type="text" maxlength="90"'
      : 'type="number" inputmode="decimal" step="' + (["age", "years", "transfer", "hours", "weeks", "term"].includes(name) ? 1 : .01)
        + '" min="' + (model.fields[name]?.[1] ?? 0) + '" max="' + (model.fields[name]?.[2] ?? 250000) + '" required';
    return '<label>' + caption + '<input name="' + name + '" ' + input + ' value="' + esc(p[name]) + '"></label>';
  }

  function select(p, name, caption, entries) {
    return '<label>' + caption + '<select name="' + name + '">' + options(entries, p[name]) + '</select></label>';
  }

  function toggle(p, name, caption) {
    return '<label class="life-toggle"><input type="checkbox" name="' + name + '"' + (p[name] ? ' checked' : '') + '>' + caption + '</label>';
  }

  function fields(content) {
    return '<div class="life-fields">' + content + '</div>';
  }

  function school(p, prefix, title) {
    return '<fieldset class="life-school"><legend>' + title + '</legend>'
      + fields(control(p, prefix + "Name", "School name", "text")
        + select(p, prefix + "Source", "Where your figures came from", Object.entries(sources))
        + model.schoolFields.map(([key, caption]) => control(p, prefix + key, caption + " ($/year)")).join(""))
      + toggle(p, prefix + "Renew", "Scholarship repeats each year at this school")
      + toggle(p, prefix + "Late", "Gift aid arrives after the first bills")
      + '</fieldset>';
  }

  function step(title, detail, content, open = false) {
    return '<details class="panel life-step"' + (open ? ' open' : '') + '><summary><strong>' + title + '</strong><span>' + detail
      + '</span></summary><div class="life-step-content">' + content + '</div></details>';
  }

  function roleOptions(track) {
    return model.careers[track].roles.map(([title, low, high], index) => [index, title + " · " + price(low) + "–" + price(high)]);
  }

  function editor(p) {
    return '<form id="my-life-form" class="life-editor">'
      + step("1. Your starting point", "Age, major, and how long you’ll study", fields(
        control(p, "age", "Current age") + control(p, "major", "Planned major or program", "text")
        + control(p, "years", "Years of school left") + control(p, "transfer", "Years at community college (0 to skip)")
        + control(p, "savings", "Savings available for this plan ($)") + control(p, "academicYear", "Academic year of your prices", "text"))
        + '<p class="model-note">The transfer path uses the same total time. Check which credits transfer before relying on this timeline.</p>', true)
      + step("2. Schools and aid", "Tuition, books, living costs, grants, and scholarships",
        '<p class="model-note">The starting figures are simulated. To use a real school, enter its name and annual figures from its cost of attendance, net price calculator, or aid offer. Use your own living costs if they differ.</p>'
        + '<div class="life-schools">' + school(p, "u", "University") + school(p, "c", "Community college") + '</div>'
        + '<p class="model-note">FAFSA is the U.S. federal student aid application. Use an estimated grant or your actual offer. Enter annual gift aid here and loans under Work and borrowing. Loans have to be repaid.</p>'
        + '<div class="life-resource-links"><a href="https://nces.ed.gov/collegenavigator/" target="_blank" rel="noopener noreferrer">Find a school’s published costs</a>'
        + '<a href="https://studentaid.gov/aid-estimator/" target="_blank" rel="noopener noreferrer">Estimate federal student aid</a>'
        + '<a href="https://studentaid.gov/h/apply-for-aid/fafsa" target="_blank" rel="noopener noreferrer">Learn about the FAFSA</a></div>')
      + step("3. Work and borrowing", "Part-time pay, internships, and your loan limit", fields(
        control(p, "hours", "Student job hours/week") + control(p, "weeks", "Working weeks/year")
        + control(p, "wage", "Hourly pay before tax ($)") + control(p, "internship", "Final-year internship pay ($, optional)")
        + control(p, "loan", "Max new loans per year ($)") + control(p, "apr", "Loan APR (%)") + control(p, "term", "Loan repayment years"))
        + '<p class="model-note">Internship pay replaces regular work income in the final school year. Use a loan limit you can actually access. The planner shows any remaining gap.</p>')
      + step("4. After graduation", "Explore roles, job search setbacks, and monthly bills", fields(
        select(p, "track", "Career field", Object.entries(model.careers).map(([id, track]) => [id, track.name]))
        + select(p, "role", "Role and simulated gross pay range", roleOptions(p.track))
        + select(p, "offer", "Job search outcome", Object.entries(model.offers))
        + control(p, "salary", "Custom gross salary ($/year, 0 for model)")
        + control(p, "rent", "Monthly housing after school ($)") + control(p, "bills", "Other monthly bills after school ($)"))
        + '<p class="model-note">Choose a role to test alongside your major. Some roles require specific credentials. Salary ranges and job search outcomes are simulated.</p>')
      + '<div class="life-submit"><button type="submit" class="primary">Compare my paths</button><span class="model-note" id="my-life-save" role="status">'
      + (plan ? 'Last comparison is shown below.' : 'Your plan saves in this browser when you compare.') + '</span></div></form>';
  }

  function comparisonGrid(rows, compare) {
    return '<table class="life-table"><thead><tr><th scope="col">What changes</th><th scope="col">University</th>'
      + (compare ? '<th scope="col">Transfer path</th>' : '') + '</tr></thead><tbody>'
      + rows.map(([caption, direct, transfer]) => '<tr><th scope="row">' + caption + '</th><td>' + direct + '</td>'
        + (compare ? '<td>' + transfer + '</td>' : '') + '</tr>').join("") + '</tbody></table>';
  }

  function numbers(rows) {
    return '<dl class="ledger">' + rows.map(([caption, value]) => '<div><dt>' + caption + '</dt><dd>' + price(value) + '</dd></div>').join("") + '</dl>';
  }

  function pathYears(path, title) {
    return '<section class="panel life-years"><h3>' + title + '</h3>'
      + path.rows.map((row, i) => '<details><summary><span>Year ' + (i + 1) + ' · age ' + row.age + '</span><strong>'
        + esc(row.name) + '</strong></summary><p class="model-note">' + sources[row.source]
        + (row.internship ? ' · Paid internship instead of regular work' : '') + '</p>'
        + numbers([["Total school and living cost", row.cost], ["Grants", row.grant], ["Scholarships", row.scholarship],
          ["Work after tax", row.earnings], ["New loans", row.draw], ["Interest added to estimate", row.accrued],
          ["Annual funding gap", row.gap], ["Cash needed up front", row.upfront], ["Savings at year end", row.endCash]])
        + (row.late && row.aid ? '<p class="model-note">Aid still helps with the annual bill. It arrives after the first payment in this scenario.</p>' : '')
        + '</details>').join("") + '</section>';
  }

  function results(result) {
    const { settings: p, direct, transfer } = result;
    const both = Boolean(transfer);
    const row = (caption, read) => [caption, price(read(direct)), both ? price(read(transfer)) : ""];
    const diff = both ? Math.round(direct.netCost - transfer.netCost) : 0;
    const takeaway = both ? diff
      ? 'The ' + (diff > 0 ? 'transfer' : 'university') + ' path costs ' + price(Math.abs(diff)) + ' less after gift aid.'
      : 'Both paths have the same modeled cost after gift aid.' : 'You’re viewing the university path. Set community college years above to compare a transfer.';
    const timing = [direct, transfer].some(path => path?.upfront > 0)
      ? 'Check cash needed up front even if your annual costs are covered. Your first bills can arrive before pay or aid.' : '';
    const gap = [direct, transfer].some(path => path?.gap > 0)
      ? 'An annual funding gap is money your plan didn’t cover. Check that gap before relying on the graduation or job estimates.' : '';
    const career = direct.career;
    return '<section class="panel life-results"><h2 id="my-life-results-title" tabindex="-1">Your path comparison</h2>'
      + '<p class="life-result-context">' + esc(p.major) + ' · Projected graduation at age ' + direct.graduationAge
      + (p.academicYear ? ' · ' + esc(p.academicYear) + ' school prices' : '') + '</p>'
      + '<p class="life-insight"><strong>' + takeaway + '</strong></p>'
      + comparisonGrid([
        row("Full cost before aid", path => path.cost), row("Grants and scholarships", path => path.aid),
        row("Cost after gift aid", path => path.netCost), row("Work after taxes", path => path.earnings),
        row("Graduation debt (with interest)", path => path.debt), row("Annual gaps combined", path => path.gap),
        row("Largest up-front cash need", path => path.upfront)
      ], both) + (gap || timing ? '<div class="life-insight"><p>' + [gap, timing].filter(Boolean).join(" ") + '</p></div>' : '')
      + '<h3>First year after school</h3><p class="life-result-context">' + esc(career.title) + ' · '
      + esc(model.offers[p.offer]) + '</p>'
      + comparisonGrid([
        row("First-year gross pay", path => path.career.gross), row("First-year take-home pay", path => path.career.net),
        row("Monthly housing and other bills", path => path.career.living), row("Monthly loan payment once due", path => path.career.loanPayment),
        row("Average monthly money left", path => path.career.average), row("Extra cash needed to get through the year", path => path.career.bridge)
      ], both)
      + '<div class="life-scenarios" role="group" aria-label="Try a different job search">'
      + Object.entries(model.offers).map(([id, text]) => '<button type="button" class="save" data-life-offer="' + id
        + '" aria-pressed="' + (p.offer === id) + '">' + text + '</button>').join("") + '</div>'
      + '<details class="life-method"><summary>How these estimates work</summary><p>School prices stay flat in today’s dollars. The first bill estimate includes half of tuition and books, one month of living costs, half of any available gift aid and planned loans, and your opening savings. It assumes wages arrive later. Aid and loan amounts are your inputs.</p>'
      + '<p>Loans use one rate, accrue simple interest while in school, and use fixed monthly payments starting in month seven after graduation. Taxes use the game’s simplified federal income tax plus 7.65% for payroll tax. State and local tax, credits, employer deductions, and loan fees are outside the model.</p></details></section>'
      + '<div class="life-year-grid">' + pathYears(direct, "University year by year")
      + (both ? pathYears(transfer, "Transfer path year by year") : '') + '</div>';
  }

  function semesterScore(first, retry = null) {
    const values = (label, key) => [label, price(first[key]), retry ? price(retry[key]) : ""];
    return '<table class="life-table"><thead><tr><th scope="col">What changes</th><th scope="col">First choice</th>'
      + (retry ? '<th scope="col">Replay</th>' : '') + '</tr></thead><tbody>'
      + [values("Cash after move-in bills", "firstBill"), values("Most cash needed to cover bills on time", "peakGap"),
        values("Cash at semester end", "balance"), values("Projected debt at graduation", "debt"),
        values("Unfunded costs through graduation", "projectionGap")]
        .map(([label, actual, alternative]) => '<tr><th scope="row">' + label + '</th><td>' + actual + '</td>'
          + (retry ? '<td>' + alternative + '</td>' : '') + '</tr>').join("")
      + '</tbody></table>';
  }

  function semesterCalendar(result, title) {
    return '<details class="life-method semester-calendar"><summary>' + title + '</summary>'
      + '<p class="model-note">Starting savings ' + price(result.opening)
      + '. Negative cash shows bills you still need to cover. The simulation carries those unpaid amounts forward.</p><ol>'
      + result.calendar.filter(row => row.entries.length).map(row => '<li><div><strong>' + row.date + '</strong><span'
        + (row.balance < 0 ? ' class="semester-short"' : '') + '>' + price(row.balance) + ' left</span></div><ul>'
        + row.entries.map(([caption, amount]) => '<li>' + caption + ' <span>' + (amount > 0 ? '+' : '−')
          + price(Math.abs(amount)) + '</span></li>').join("")
        + '</ul></li>').join("") + '</ol></details>';
  }

  function semesterActions(result, route) {
    const p = plan.settings;
    const school = route === "transfer" ? "c" : "u";
    const actions = [];
    if (result.peakGap) actions.push("Find " + price(result.peakGap)
      + " to cover the tightest point in this timeline. Ask the school what is due before aid is released and whether it offers installments.");
    else actions.push("Check actual bill, paycheck, and aid dates with your school before relying on this schedule.");
    if (result.projectionGap) actions.push("Close the projected " + price(result.projectionGap)
      + " funding gap. Try more gift aid, a lower-cost route, or lower living costs in your plan.");
    if (p[school + "scholarship"] && p[school + "Renew"]) actions.push("Check what your scholarship requires to renew, such as a minimum GPA or course load.");
    if (route === "transfer") actions.push("Ask the university which credits count toward your major and what aid is available to transfer students.");
    return '<div class="life-insight"><strong>What to check in real life</strong><ul>'
      + actions.map(action => '<li>' + action + '</li>').join("") + '</ul></div>';
  }

  function semesterOutcome(first, choice) {
    if (choice === "shifts") return first.extraNet
      ? "Extra shifts added " + price(first.extraNet) + " after taxes. That pay arrived after the move-in bills."
      : "This work schedule brought in no extra shift pay. Check your hourly wage and hours.";
    if (choice === "installments") return first.fee
      ? "The tuition plan spread the same tuition over three bills and added a " + price(first.fee) + " fee."
      : "There was no tuition balance to split.";
    if (choice === "trim") return first.cut ? "Cutting optional spending saved " + price(first.cut) + " across six months."
      : "There was no other spending in your plan to trim.";
    return "You kept your regular spending and payment schedule. Later deposits could cover bills that came due earlier.";
  }

  function semesterView() {
    const challenge = '<h2 id="semester-title" tabindex="-1">First-semester challenge</h2>';
    if (!semester) return challenge + '<p>Use your school costs and solve a cash crunch before aid arrives.</p>'
      + '<form id="semester-start">' + (plan.transfer ? select({ route: "direct" }, "route", "Which path will you play?",
        [["direct", "University"], ["transfer", "Transfer path · community college first"]]) : '')
      + '<button class="primary" type="submit">Start the semester</button></form>';
    const { route, choice, replay } = semester;
    const row = (route === "transfer" ? plan.transfer : plan.direct).rows[0];
    const choices = Object.entries(model.semesterChoices);
    const setup = '<p class="life-result-context">' + esc(row.name) + ' · Age ' + row.age + ' · Simulated semester</p>'
      + '<p>Your first school bills come due at move-in. In week two your phone breaks, costing '
      + price(model.semesterSurprise) + ' to repair. Any grants and scholarships come in month two.</p>';
    if (!choice) {
      const regular = model.semesterChallenge(plan, route, "keep");
      const moveInBills = regular.calendar[0].entries.reduce((total, [, amount]) => total + Math.max(0, -amount), 0);
      return challenge + setup + numbers([["Starting savings", regular.opening],
        ["Move-in bills on the regular schedule", moveInBills], ["Expected gift aid in month two", row.aid / 2]])
      + '<form id="semester-play"><fieldset><legend>How will you handle it?</legend><div class="options">'
      + choices.map(([id, option]) => '<label class="option"><input type="radio" name="action" value="' + id
        + '" required><span class="option-copy"><strong>' + option.name + '</strong><small>' + option.description
        + '</small></span><span class="radio-mark"></span></label>').join("")
      + '</div></fieldset><button class="primary" type="submit">Play the semester</button>'
      + ' <button type="button" class="text-button" id="semester-reset">Start over</button></form>';
    }
    const first = model.semesterChallenge(plan, route, choice);
    const retry = replay ? model.semesterChallenge(plan, route, replay) : null;
    return challenge + setup
      + '<p><strong>First choice · ' + model.semesterChoices[choice].name + '</strong></p><p>' + semesterOutcome(first, choice) + '</p>'
      + (retry ? '<p><strong>Replay · ' + model.semesterChoices[replay].name + '</strong></p><p>' + semesterOutcome(retry, replay) + '</p>' : '')
      + semesterScore(first, retry)
      + '<form id="semester-replay">' + select({ action: replay || "" }, "action", "Try the same semester with another choice",
        [["", "Choose a different action"], ...choices.filter(([id]) => id !== choice).map(([id, option]) => [id, option.name])])
      + '<button class="save" type="submit">Compare replay</button></form>'
      + semesterCalendar(first, "See the first choice’s bill and pay calendar")
      + (retry ? semesterCalendar(retry, "See the replay’s bill and pay calendar") : '')
      + semesterActions(retry || first, route)
      + '<p class="model-note">The same repair and aid dates apply in both plays. Graduation debt includes the existing plan’s loan cap and interest. Any unfunded costs still need a source.</p>'
      + '<button type="button" class="text-button" id="semester-reset">Start over</button>';
  }

  function planResults() {
    return '<section class="panel life-results semester-panel" id="semester-panel">' + semesterView() + '</section>' + results(plan);
  }

  function render() {
    return '<div class="life-planner">' + editor(plan?.settings || model.normalize())
      + '<div id="my-life-results">' + (plan ? planResults() : '') + '</div></div>';
  }

  function refreshSemester() {
    document.querySelector("#semester-panel").innerHTML = semesterView();
    document.querySelector("#semester-title").focus();
  }

  document.addEventListener("change", event => {
    const field = event.target;
    if (field.form?.id === "my-life-form" && field.name === "track") {
      field.form.elements.role.innerHTML = options(roleOptions(field.value), 0);
    }
  });

  document.addEventListener("input", event => {
    if (plan && event.target.form?.id === "my-life-form") {
      document.querySelector("#my-life-save").textContent = "Compare again to apply your edits.";
    }
  });

  document.addEventListener("click", event => {
    if (event.target.closest("#semester-reset")) {
      semester = null;
      refreshSemester();
      return;
    }
    const button = event.target.closest("[data-life-offer]");
    if (!button) return;
    const form = document.querySelector("#my-life-form");
    form.elements.offer.value = button.dataset.lifeOffer;
    form.requestSubmit();
  });

  document.addEventListener("submit", event => {
    const form = event.target;
    if (form.id === "semester-start") {
      event.preventDefault();
      semester = { route: form.elements.route?.value || "direct" };
      refreshSemester();
      return;
    }
    if (form.id === "semester-play" || form.id === "semester-replay") {
      event.preventDefault();
      const choice = form.elements.action.value;
      if (!Object.hasOwn(model.semesterChoices, choice)) return;
      if (form.id === "semester-play") semester.choice = choice;
      else semester.replay = choice;
      refreshSemester();
      return;
    }
    if (form.id !== "my-life-form") return;
    event.preventDefault();
    const raw = Object.fromEntries(new FormData(form));
    for (const name of ["uRenew", "cRenew", "uLate", "cLate"]) raw[name] = form.elements[name].checked;
    if (Number(raw.transfer) >= Number(raw.years)) {
      raw.transfer = Number(raw.years) - 1;
      form.elements.transfer.value = raw.transfer;
    }
    const next = model.compare(raw);
    const jobReplay = document.activeElement?.matches("[data-life-offer]");
    if (JSON.stringify({ ...plan?.settings, offer: next.settings.offer }) !== JSON.stringify(next.settings)) semester = null;
    plan = next;
    const message = document.querySelector("#my-life-save");
    try {
      localStorage.setItem(key, JSON.stringify(plan.settings));
      message.textContent = "Comparison saved in this browser.";
    } catch {
      message.textContent = "Comparison is available in this tab.";
    }
    document.querySelector("#my-life-results").innerHTML = planResults();
    document.querySelector(jobReplay ? "#my-life-results-title" : "#semester-title").focus();
  });

  // Open the relevant section so native form validation can focus a collapsed field.
  document.addEventListener("invalid", event => {
    if (event.target.form?.id !== "my-life-form") return;
    const section = event.target.closest("details");
    if (section) section.open = true;
  }, true);

  root.MyLifeView = { render };
})(globalThis);
