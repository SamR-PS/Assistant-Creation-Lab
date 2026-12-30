(function (root) {
  "use strict";

  const sim = typeof module === "object" && module.exports ? require("./simulation") : root.LifeStax;

  function canStart(player) {
    return !player.rival && !player.year && player.age < 70;
  }

  function start(player) {
    if (!canStart(player)) return player;
    // Simulation steps copy their own state. No need to duplicate years before this match.
    return { ...player, rival: { startedAge: player.age, state: player, steps: [] } };
  }

  function validMatch(player) {
    if (player.rival === undefined) return !player.year?.shared;
    const match = player.rival;
    if (!match || !match.state || match.state.rival || match.state.year
      || match.state.age !== player.age || (player.year && !player.year.shared) || !sim.isSave(match.state)
      || !Number.isInteger(match.startedAge) || match.startedAge < 10 || match.startedAge > player.age
      || !Array.isArray(match.steps) || match.steps.length !== player.age - match.startedAge) return false;
    return match.steps.every((step, index) => step && step.age === match.startedAge + index
      && typeof step.reason === "string" && Array.isArray(step.settings) && step.settings.length <= 3
      && step.settings.every(note => typeof note === "string")
      && Array.isArray(step.quarters) && step.quarters.length === 4
      && step.quarters.every(note => typeof note === "string")
      && match.state.log[step.age - 10]?.quarters?.every(quarter => typeof quarter.plan === "string"));
  }

  function budgetPlan(state) {
    if (state.age < 18) return { state, notes: [] };
    const higherRateDebt = sim.debtPriority(state)?.apr >= .06;
    const notes = [];
    const debtRate = higherRateDebt && state.salary > 0 ? 15 : 0;
    const couldInvest = !higherRateDebt && state.savings >= sim.emergencyGoal(state).target;
    const savingsRate = couldInvest ? 35 : 0;
    if ((state.debtRate || 0) !== debtRate) notes.push(debtRate
      ? "Set a debt payment target of 15% of take-home pay, capped by available surplus."
      : "Turned off extra scheduled debt payments when the income or higher-rate debt no longer supported the plan.");
    if (state.savingsRate !== savingsRate) notes.push(savingsRate
      ? "Set automatic investing to 35% of available surplus after building an emergency fund."
      : "Paused automatic investing so more money could go to the cash buffer or debt.");
    const monthlySavings = state.savings < sim.emergencyGoal(state).target ? 100 : 0;
    if ((state.monthlySavings || 0) !== monthlySavings) notes.push(monthlySavings
      ? "Set a $100 monthly savings target, funded from available surplus at year-end."
      : "Paused the scheduled savings transfer after reaching the emergency fund target.");
    return { state: { ...state, debtRate, savingsRate, monthlySavings }, notes };
  }

  function yearlyChoice(state) {
    const available = sim.decision(state).choices.filter(option => !option.locked);
    const choices = Object.fromEntries(available.map(option => [option.id, option]));
    const target = sim.emergencyGoal(state).target;
    const ready = state.savings >= target;
    const retirement = sim.retirement(state);
    const options = [
      [state.age === 10, "lemonade", "Spend a little on supplies to earn a profit and gain a skill."],
      [state.age < 15 && state.age % 2 === 0, "learn", "Build skills early while school-age expenses are low."],
      [state.age < 18, "work", "Grow cash and gain work experience before adult bills begin."],
      [state.cash >= 25000, "degree", "Use the cash cushion to manage tuition while qualifying for degree-based jobs."],
      [true, "trade", "Earn apprentice wages while studying and limit the years of tuition."],
      [true, "scholarship", "Try for tuition aid while keeping some time for skills. The award is uncertain."],
      [state.age >= 69 || (state.age >= 66 && retirement.coverage >= 1.25), "retire", "Use the savings and pension outlook to decide when to stop earning wages."],
      [retirement.coverage < 1, "prepare", "Cut living costs while keeping a paycheck and building retirement savings."],
      [true, "continue", "Keep earning and give savings more time to grow."],
      [retirement.coverage < 1.2, "quiet", "Choose lower ongoing costs to stretch retirement assets."],
      [true, "steady", "Leave some room for everyday comforts in retirement."],
      [true, "no-car", "Delay the purchase to avoid a car payment and running costs."],
      [true, "sell-car", "Reduce transport costs and recover any equity in the car."],
      [!ready || sim.debtPriority(state)?.apr >= .08, "lean", "Lower day-to-day spending while building reserves or managing expensive debt."],
      [true, "stay", "Keep current housing and preserve flexibility."],
      [true, "apply", "Try for higher pay while holding on to any current job. The offer is uncertain."],
      [sim.debtPriority(state)?.apr >= .06 && state.cash >= target, "debt", "Use available cash to reduce interest-bearing debt faster."],
      [ready && !sim.debtPriority(state), "invest", "Invest more long-term surplus once emergency savings are in place."],
      [true, "buffer", "Keep money accessible for bills while reserves or debt need attention."]
    ];
    const pick = options.find(([condition, id]) => condition && choices[id]);
    if (pick) return { id: pick[1], reason: pick[2] };

    // Payday offers are expenses in the model. Choose the least expensive affordable one.
    if (available[0].detail.payday) {
      const cheapest = available.reduce((a, b) => a.detail.cost <= b.detail.cost ? a : b);
      return { id: cheapest.id, reason: "Keep optional spending low because an essential bill could arrive before payday." };
    }
    return { id: available[0].id, reason: "Take an available path and reassess after the next quarter posts." };
  }

  function quarterlyChoice(opening, latest, count) {
    const adult = opening.age >= 18;
    const cash = latest?.cash ?? opening.cash;
    const savings = latest?.savings ?? opening.savings ?? 0;
    const target = sim.emergencyGoal(opening).target;
    const cushion = adult ? sim.emergencyGoal(opening).monthly : 35;
    if (adult && cash < cushion && count % 2 === 1) return ["cut", "Trim optional bills after seeing a tight cash quarter."];
    if (cash < cushion && !opening.retired) return ["earn", "Earn extra income to build some breathing room for bills."];
    if (savings < target && cash >= cushion) return ["reserve", "Move some available cash into emergency savings after bills."];
    if (cash >= cushion * 2 && count === 3) return ["enjoy", "Leave room for a small purchase once cash and reserves look comfortable."];
    return ["regular", "Let the existing income and bills post and keep the cash available."];
  }

  function playRivalYear(match, seed) {
    const setup = budgetPlan(match.state);
    const selected = yearlyChoice(setup.state);
    let opponent = sim.beginYear(setup.state, selected.id, seed, true);
    const quarters = [];
    for (let count = 0; count < 4; count++) {
      const [id, reason] = quarterlyChoice(setup.state, sim.yearProgress(opponent).latest, count);
      quarters.push(reason);
      opponent = sim.advanceQuarter(opponent, id);
    }
    return {
      ...match, state: opponent,
      steps: [...match.steps, { age: setup.state.age, reason: selected.reason, settings: setup.notes, quarters }]
    };
  }

  function advanceQuarter(player, action) {
    const next = sim.advanceQuarter(player, action);
    if (!player.rival || next.age === player.age) return next;
    return { ...next, rival: playRivalYear(player.rival, player.year.seed) };
  }

  function compare(player) {
    if (!player.rival) return null;
    const opponent = player.rival.state;
    const rows = player.rival.steps.map(step => {
      const you = player.log[step.age - 10];
      const computer = opponent.log[step.age - 10];
      const quarters = step.quarters.map((reason, index) => ({
        you: you.quarters[index].plan, computer: computer.quarters[index].plan, reason
      }));
      const changed = you.decision !== computer.decision || step.settings.length > 0
        || quarters.some(quarter => quarter.you !== quarter.computer);
      return { ...step, you, computer, quarters, changed, swing: you.worthChange - computer.worthChange };
    });
    return { opponent, rows };
  }

  const api = { canStart, start, validMatch, advanceQuarter, compare };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ComputerRival = api;
})(globalThis);
