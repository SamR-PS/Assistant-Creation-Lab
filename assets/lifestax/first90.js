(function (root) {
  "use strict";

  const housing = {
    solo: { label: "Rent alone", rent: 900, deposit: 650, commute: 65, tradeoff: "More privacy and a shorter commute." },
    shared: { label: "Share an apartment", rent: 560, deposit: 360, commute: 155, tradeoff: "Lower rent and a longer commute." }
  };
  const rentPlans = {
    first: "Pay all rent on the first day",
    split: "Use the landlord’s approved split"
  };
  const goals = {
    reserve: { label: "Build my emergency fund", target: 500 },
    training: { label: "Save for a course", target: 250 }
  };
  const responses = {
    emergency: { label: "Use my emergency fund if cash falls short", description: "Pay the whole repair bill on day 38. Savings cover only any gap on that bill." },
    split: { label: "Take the shop’s no-fee payment plan", description: "Pay $230 on day 38 and $230 on day 50. Keep room for the second payment." },
    cash: { label: "Keep my savings and pay from cash", description: "The full $460 is due on day 38. Any unpaid amount carries forward and gets paid from the next paycheck." }
  };
  const recoveries = {
    steady: { label: "Keep my routine", description: "Set aside up to $100 after the month’s essentials.", amount: 100 },
    cut: { label: "Trim household costs", description: "Free up $80 by using supplies you already have. Set aside up to $180.", amount: 180 },
    shift: { label: "Pick up an extra shift", description: "Give up a free afternoon and earn $135 after travel. Set aside up to $250.", amount: 250 }
  };
  const starting = { cash: 1300, reserve: 300 };
  const paydays = [[8, 22], [36, 50], [64, 78]];

  function newRun() {
    return { step: 0, housing: "solo", rent: "first", goal: "reserve", response: "emergency", recovery: "steady" };
  }

  function isRun(run) {
    return !!run && Number.isInteger(run.step) && run.step >= 0 && run.step <= 3
      && Object.hasOwn(housing, run.housing) && Object.hasOwn(rentPlans, run.rent)
      && Object.hasOwn(goals, run.goal) && Object.hasOwn(responses, run.response)
      && Object.hasOwn(recoveries, run.recovery);
  }

  function calendar(run, month) {
    const place = housing[run.housing];
    const start = month * 30 + 1;
    const [firstPay, secondPay] = paydays[month];
    const events = [];
    const bill = (day, label, amount, options = {}) => events.push({ day, label, amount, type: "bill", ...options });
    const income = (day, label, amount) => events.push({ day, label, amount, type: "income" });

    income(firstPay, month === 1 ? "Paycheck after hours were cut" : "Take-home paycheck", month === 1 ? 400 : 950);
    income(secondPay, "Take-home paycheck", 950);
    if (month === 0) bill(1, "Refundable rental deposit", place.deposit);
    if (run.rent === "split") {
      bill(start, "First half of rent", place.rent / 2, { rent: true });
      bill(firstPay, "Second half of rent", place.rent / 2, { rent: true });
    } else bill(start, "Rent", place.rent, { rent: true });

    bill(start + 2, "Transportation to work", place.commute);
    for (const offset of [3, 15, 23]) bill(start + offset, "Groceries", 120);
    bill(start + 11, "Utilities and internet", 170);
    bill(start + 17, "Phone and household basics", month === 2 && run.recovery === "cut" ? 30 : 110);

    if (month === 1) {
      if (run.response === "split") {
        bill(38, "Essential car repair, first payment", 230, { repair: true });
        bill(50, "Essential car repair, second payment", 230, { repair: true });
      } else bill(38, "Essential car repair", 460, { repair: true });
    }
    if (month === 2 && run.recovery === "shift") income(77, "Extra shift after travel costs", 135);
    return events.sort((a, b) => a.day - b.day);
  }

  function simulate(run, throughMonth = 2) {
    let { cash, reserve } = starting;
    let courseSavings = 0;
    let arrears = 0;
    let lateBills = 0;
    let emergencyUsed = 0;
    let lateFees = 0;
    const months = [];
    const goal = goals[run.goal];
    const goalBalance = () => run.goal === "reserve" ? reserve : courseSavings;

    for (let month = 0; month <= throughMonth; month++) {
      const begin = cash;
      let rentFee = 0;
      const rows = calendar(run, month).map(event => {
        let short = 0;
        let used = 0;
        let repaid = 0;
        let fee = 0;
        if (event.type === "income") {
          cash += event.amount;
          repaid = Math.min(cash, arrears);
          arrears -= repaid;
          cash -= repaid;
        } else {
          if (event.repair && run.response === "emergency") {
            used = Math.min(reserve, Math.max(0, event.amount - cash));
            reserve -= used;
            cash += used;
            emergencyUsed += used;
          }
          const paid = Math.min(cash, event.amount);
          cash -= paid;
          short = event.amount - paid;
          if (short) {
            lateBills++;
            arrears += short;
            if (event.rent && !rentFee) {
              fee = 25;
              rentFee = fee;
              arrears += fee;
              lateFees += fee;
            }
          }
        }
        return { ...event, short, used, repaid, fee, cash };
      });

      if (month === 2) {
        const contribution = Math.min(cash, recoveries[run.recovery].amount, Math.max(0, goal.target - goalBalance()));
        if (contribution) {
          cash -= contribution;
          if (run.goal === "reserve") reserve += contribution;
          else courseSavings += contribution;
          rows.push({ day: 90, label: goal.label, amount: contribution, type: "transfer", short: 0, used: 0, repaid: 0, cash });
        }
      }

      months.push({ begin, end: cash, reserve, arrears, rows });
    }
    return { months, cash, reserve, courseSavings, arrears, lateBills, lateFees, emergencyUsed, goalBalance: goalBalance(), goalTarget: goal.target };
  }

  const api = { starting, housing, rentPlans, goals, responses, recoveries, newRun, isRun, simulate };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.First90 = api;
})(globalThis);
