(function (root) {
  "use strict";

  const goals = {
    earn: { label: "Earn more", description: "End with more spendable money than you would by staying at the old job." },
    protect: { label: "Protect my savings", description: "Keep your starting emergency fund intact or refill it by the end." },
    time: { label: "Get more free time", description: "Spend fewer hours commuting over three months." }
  };
  const starting = { cash: 260, reserve: 500, raise: 320, commute: 60, hours: 14 };
  const loan = { price: 3600, down: 360, apr: .09, term: 36, insurance: 80 };
  const cents = value => Math.round(value * 100) / 100;
  const rate = loan.apr / 12;
  loan.payment = cents((loan.price - loan.down) * rate / (1 - (1 + rate) ** -loan.term));

  const routes = {
    bus: {
      label: "Take the bus", cost: 115, hours: 30, upfront: 0,
      story: "Casey moves your shift earlier for month two. The first bus arrives after you’re due at work.",
      alternatives: {
        swap: { label: "Trade for a later shift", detail: "Give up $80 in shift pay. You can still take the bus.", cost: 0, hours: 0, payLost: 80 },
        rides: { label: "Book early rides", detail: "Spend $110 on rides for the early starts and keep your full pay.", cost: 110, hours: -5, payLost: 0 }
      }
    },
    pool: {
      label: "Carpool with Jess", cost: 150, hours: 20, upfront: 0,
      story: "Jess is away for part of month two. You’ve already paid this month’s carpool contribution.",
      alternatives: {
        transit: { label: "Use transit on those days", detail: "Spend $45 on fares. The longer trips add 8 hours this month.", cost: 45, hours: 8, payLost: 0 },
        rides: { label: "Arrange backup rides", detail: "Spend $95 on backup rides. Waiting for pickup adds 2 hours.", cost: 95, hours: 2, payLost: 0 }
      }
    },
    car: {
      label: "Finance a used car", cost: 135, hours: 11, upfront: loan.down,
      story: "The mechanic finds a worn tire in month two. Both replacement options make the car safe to drive.",
      alternatives: {
        used: { label: "Fit an inspected used tire", detail: "Pay $145 and spend 2 extra hours waiting for the shop to get it.", cost: 145, hours: 2, payLost: 0 },
        new: { label: "Fit a new tire today", detail: "Pay $220 and keep your afternoon free.", cost: 220, hours: 0, payLost: 0 }
      }
    }
  };

  const decisions = {
    stay: { label: "Keep the new job", detail: "Keep the higher paycheck and use your usual commute again in month three." },
    return: { label: "Return to your old job", detail: "Give up the extra pay and return to your old commute." }
  };

  function fresh() {
    return { step: 0, goal: "earn", commute: "bus", backup: "swap", decision: "stay" };
  }

  function valid(run) {
    return !!run && Number.isInteger(run.step) && run.step >= 0 && run.step <= 3
      && Object.hasOwn(goals, run.goal) && Object.hasOwn(routes, run.commute)
      && Object.hasOwn(routes[run.commute].alternatives, run.backup) && Object.hasOwn(decisions, run.decision);
  }

  function simulate(run) {
    const route = routes[run.commute];
    const backup = route.alternatives[run.backup];
    const car = run.commute === "car";
    let loanBalance = car ? loan.price - loan.down : 0;
    let cash = starting.cash;
    let reserve = starting.reserve;
    let drawn = 0;
    let refilled = 0;
    const priority = run.goal;
    const months = [];

    function drawIfNeeded() {
      const amount = cents(Math.min(reserve, Math.max(0, -cash)));
      reserve = cents(reserve - amount);
      cash = cents(cash + amount);
      drawn = cents(drawn + amount);
      return amount;
    }

    for (let i = 0; i < run.step; i++) {
      const returned = i === 2 && run.decision === "return";
      const setup = i === 0 ? route.upfront : 0;
      cash = cents(cash - setup);
      let reserveUsed = drawIfNeeded();
      const interest = cents(loanBalance * rate);
      const payment = Math.min(loan.payment, loanBalance + interest);
      loanBalance = cents(loanBalance + interest - payment);
      const extra = i === 1 ? backup.cost : 0;
      const morePay = returned ? 0 : starting.raise - (i === 1 ? backup.payLost : 0);
      const commuteCost = returned ? starting.commute + (car ? loan.insurance : 0) : route.cost;
      const difference = cents(morePay - commuteCost - payment - extra + starting.commute);
      const hours = (returned ? starting.hours : route.hours) + (i === 1 ? backup.hours : 0);
      cash = cents(cash + difference);
      reserveUsed = cents(reserveUsed + drawIfNeeded());
      if (i === 2 && priority === "protect") {
        refilled = cents(Math.min(starting.reserve - reserve, Math.max(0, cash - starting.cash)));
        cash = cents(cash - refilled);
        reserve = cents(reserve + refilled);
      }
      months.push({ number: i + 1, setup, morePay, commuteCost, payment, extra, difference, hours,
        reserveUsed, cash, reserve, loanBalance });
    }

    const cashGain = cents(cash + reserve - starting.cash - starting.reserve);
    const hoursBack = run.step * starting.hours - months.reduce((total, month) => total + month.hours, 0);
    return { months, cash, reserve, drawn, refilled, loanBalance, cashGain, hoursBack,
      goalMet: priority === "earn" ? cashGain > 0 : priority === "protect" ? reserve >= starting.reserve : hoursBack > 0 };
  }

  const api = { goals, starting, loan, routes, decisions, fresh, valid, simulate };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.JobAcrossTown = api;
})(globalThis);
