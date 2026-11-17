import { normalizeReturnStatus, matchReturnStatus } from "./returnsSlice";

describe("normalizeReturnStatus", () => {
  it("normalizes review states to UNDER_REVIEW", () => {
    expect(normalizeReturnStatus("UNDER_REVIEW")).toBe("UNDER_REVIEW");
    expect(normalizeReturnStatus("under_review")).toBe("UNDER_REVIEW");
    expect(normalizeReturnStatus("Under Review")).toBe("UNDER_REVIEW");
    expect(normalizeReturnStatus("PENDING")).toBe("UNDER_REVIEW");
    expect(normalizeReturnStatus("NEW")).toBe("UNDER_REVIEW");
    expect(normalizeReturnStatus("IN_REVIEW")).toBe("UNDER_REVIEW");
  });

  it("normalizes pickup states to PICKUP_ASSIGNED", () => {
    expect(normalizeReturnStatus("PICKUP_ASSIGNED")).toBe("PICKUP_ASSIGNED");
    expect(normalizeReturnStatus("pickup_assigned")).toBe("PICKUP_ASSIGNED");
    expect(normalizeReturnStatus("Pickup Assigned")).toBe("PICKUP_ASSIGNED");
    expect(normalizeReturnStatus("PICKUP_SCHEDULED")).toBe("PICKUP_ASSIGNED");
    expect(normalizeReturnStatus("pickup_scheduled")).toBe("PICKUP_ASSIGNED");
    expect(normalizeReturnStatus("ASSIGNED")).toBe("PICKUP_ASSIGNED");
    expect(normalizeReturnStatus("PICKED_UP")).toBe("PICKUP_ASSIGNED");
  });

  it("normalizes refund states to REFUND_COMPLETED", () => {
    expect(normalizeReturnStatus("REFUND_COMPLETED")).toBe("REFUND_COMPLETED");
    expect(normalizeReturnStatus("Refund Completed")).toBe("REFUND_COMPLETED");
    expect(normalizeReturnStatus("refund_completed")).toBe("REFUND_COMPLETED");
    expect(normalizeReturnStatus("REFUNDED")).toBe("REFUND_COMPLETED");
    expect(normalizeReturnStatus("Refunded")).toBe("REFUND_COMPLETED");
    expect(normalizeReturnStatus("REFUND_PROCESSED")).toBe("REFUND_COMPLETED");
    expect(normalizeReturnStatus("COMPLETED")).toBe("REFUND_COMPLETED");
  });

  it("normalizes rejection states to REJECTED", () => {
    expect(normalizeReturnStatus("REJECTED")).toBe("REJECTED");
    expect(normalizeReturnStatus("DECLINED")).toBe("REJECTED");
    expect(normalizeReturnStatus("CANCELLED")).toBe("REJECTED");
  });
});

describe("matchReturnStatus", () => {
  it("matches all returns when filter is ALL or empty", () => {
    expect(matchReturnStatus("UNDER_REVIEW", "ALL")).toBe(true);
    expect(matchReturnStatus("REFUND_COMPLETED", "ALL")).toBe(true);
    expect(matchReturnStatus("REJECTED", "")).toBe(true);
    expect(matchReturnStatus("PICKUP_ASSIGNED", null)).toBe(true);
  });

  it("matches returns corresponding to their active tab filter", () => {
    // Under Review
    expect(matchReturnStatus("UNDER_REVIEW", "UNDER_REVIEW")).toBe(true);
    expect(matchReturnStatus("Under Review", "UNDER_REVIEW")).toBe(true);
    expect(matchReturnStatus("PENDING", "UNDER_REVIEW")).toBe(true);
    expect(matchReturnStatus("REFUND_COMPLETED", "UNDER_REVIEW")).toBe(false);

    // Pickup Assigned / Scheduled aliases
    expect(matchReturnStatus("PICKUP_ASSIGNED", "PICKUP_ASSIGNED")).toBe(true);
    expect(matchReturnStatus("PICKUP_ASSIGNED", "PICKUP_SCHEDULED")).toBe(true);
    expect(matchReturnStatus("Pickup Assigned", "PICKUP_SCHEDULED")).toBe(true);
    expect(matchReturnStatus("ASSIGNED", "PICKUP_ASSIGNED")).toBe(true);
    expect(matchReturnStatus("UNDER_REVIEW", "PICKUP_ASSIGNED")).toBe(false);

    // Refund Completed / Refunded aliases
    expect(matchReturnStatus("REFUND_COMPLETED", "REFUND_COMPLETED")).toBe(true);
    expect(matchReturnStatus("Refund Completed", "REFUND_COMPLETED")).toBe(true);
    expect(matchReturnStatus("REFUND_COMPLETED", "REFUNDED")).toBe(true);
    expect(matchReturnStatus("REFUNDED", "REFUND_COMPLETED")).toBe(true);
    expect(matchReturnStatus("COMPLETED", "REFUND_COMPLETED")).toBe(true);
    expect(matchReturnStatus("UNDER_REVIEW", "REFUND_COMPLETED")).toBe(false);
  });
});
