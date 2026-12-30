(function (root) {
  "use strict";

  const skills = {
    takeHome: "Read a pay stub",
    moveIn: "Add up move-in costs",
    monthly: "Compare monthly costs",
    beforePayday: "Spot a shortfall before payday"
  };

  const cases = [
    {
      title: "Your first lease",
      cash: 1950, gross: 1550, taxes: 210, benefits: 75, groceries: 90, phone: 55,
      listings: {
        nearby: { name: "Maple Court", rent: 930, deposit: 600, fee: 40, utilities: 115, commute: 75, minutes: 15 },
        farther: { name: "Cedar Flats", rent: 770, deposit: 1000, fee: 80, utilities: 145, commute: 220, minutes: 45 }
      }
    },
    {
      title: "A different paycheck and two new listings",
      cash: 2050, gross: 1650, taxes: 215, benefits: 75, groceries: 115, phone: 55,
      listings: {
        nearby: { name: "Parkline Apartments", rent: 1080, deposit: 500, fee: 45, utilities: 102, commute: 65, minutes: 12 },
        farther: { name: "Harbor View", rent: 825, deposit: 1125, fee: 55, utilities: 112, commute: 185, minutes: 50 }
      }
    }
  ];

  const payday = 10;
  const moveDates = [1, 11];

  function result(caseIndex, listingId, moveDay) {
    const scenario = cases[caseIndex];
    if (!scenario || !Object.hasOwn(scenario.listings, listingId) || !moveDates.includes(moveDay)) return null;
    const listing = scenario.listings[listingId];
    const takeHome = scenario.gross - scenario.taxes - scenario.benefits;
    const moveIn = listing.rent + listing.deposit + listing.fee;
    const monthly = listing.rent + listing.utilities + listing.commute;
    const essentials = scenario.groceries + scenario.phone + listing.commute;
    const beforePayday = scenario.cash - essentials - (moveDay < payday ? moveIn : 0);
    const afterMoveAndPay = scenario.cash + takeHome - essentials - moveIn;
    return { takeHome, moveIn, monthly, essentials, beforePayday, afterMoveAndPay };
  }

  const api = { cases, skills, payday, moveDates, result };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ApartmentPractice = api;
})(globalThis);
