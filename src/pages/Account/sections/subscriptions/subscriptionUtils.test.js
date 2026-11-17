import { normalizeQuantityLimits } from "./subscriptionUtils";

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
