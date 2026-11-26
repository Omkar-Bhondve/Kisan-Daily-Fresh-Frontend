import {
  calculateEstimatedPlanTotal,
  formatMeasure,
  getSubscriptionDailyQuantity,
  normalizeQuantityLimits,
} from "./subscriptionUtils";

test("formatMeasure shows only the quantity without a unit suffix", () => {
  expect(formatMeasure("2", "litre")).toBe("2");
  expect(formatMeasure("3", "L")).toBe("3");
  expect(formatMeasure("4", "unit")).toBe("4");
});

test("twice-daily plan total uses daily cost once per plan day", () => {
  expect(
    calculateEstimatedPlanTotal({
      cycleCost: 45,
      frequency: "twice_a_day",
      durationDays: 30,
      estimatedDeliveryCount: 60,
    }),
  ).toBe(1350);
});

test("other plan totals continue to use their scheduled delivery count", () => {
  expect(
    calculateEstimatedPlanTotal({
      cycleCost: 45,
      frequency: "alternate_day",
      durationDays: 30,
      estimatedDeliveryCount: 15,
    }),
  ).toBe(675);
});

test("twice-daily display quantity sums morning and evening quantities", () => {
  expect(
    getSubscriptionDailyQuantity({
      frequency: "twice_a_day",
      quantity: 1,
      morning_quantity: 2,
      evening_quantity: 3,
    }),
  ).toBe(5);
});

test("normalizeQuantityLimits reads the API maximums and ignores minimum and step", () => {
  expect(
    normalizeQuantityLimits({
      min_quantity: 0.5,
      max_quantity: 10,
      max_daily_quantity: 20,
      step: 0.5,
      unit: "package",
    }),
  ).toEqual({
    max_quantity: 10,
    max_daily_quantity: 20,
    unit: "package",
  });
});

test("normalizeQuantityLimits ignores invalid optional constraints", () => {
  expect(
    normalizeQuantityLimits({
      min_quantity: "invalid",
      max_quantity: 0,
      max_daily_quantity: null,
      step: -1,
      unit: " PACKAGE ",
    }),
  ).toEqual({
    max_quantity: null,
    max_daily_quantity: null,
    unit: "package",
  });
});
