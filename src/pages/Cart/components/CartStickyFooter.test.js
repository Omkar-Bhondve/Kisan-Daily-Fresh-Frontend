import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import CartStickyFooter from "./CartStickyFooter";

describe("CartStickyFooter checkout action", () => {
  it("keeps checkout clickable when address validation is handled by the page", () => {
    render(
      <CartStickyFooter
        cartCount={1}
      />
    );

    expect(screen.getByRole("button", { name: /proceed to checkout/i })).toBeEnabled();
  });

  it("keeps checkout disabled when stock is blocked", () => {
    render(<CartStickyFooter cartCount={1} checkoutBlocked />);

    expect(screen.getByRole("button", { name: /remove unavailable items/i })).toBeDisabled();
  });
});
