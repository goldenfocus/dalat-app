import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, expect, it } from "vitest";
import messages from "../../messages/en.json";
import { RentalOfferEditor } from "./offer-editor";

afterEach(cleanup);

it("starts with monthly rent and lets a host add or remove distinct custom lease terms", () => {
  render(<NextIntlClientProvider locale="en" timeZone="Asia/Ho_Chi_Minh" messages={messages}>
    <form>
      <RentalOfferEditor initial={null} />
    </form>
  </NextIntlClientProvider>);

  const monthly = screen.getByRole("textbox", { name: "Month to month" });
  const minimum = screen.getByRole("combobox", { name: "Minimum stay" });
  const packages = within(screen.getByRole("group", { name: "Optional lease packages" }));
  const addPackage = packages.getByRole("button", { name: "Add lease package" });
  expect(monthly).toBeRequired();
  expect(packages.queryByRole("textbox", { name: "Lease duration (months)" })).toBeNull();

  fireEvent.change(minimum, { target: { value: "3" } });
  fireEvent.click(addPackage);
  fireEvent.click(addPackage);

  const [first, second] = packages.getAllByRole<HTMLInputElement>("textbox", { name: "Lease duration (months)" });
  expect(first.value).toBe("3");
  expect(second.value).toBe("6");
  expect(first).toHaveAttribute("inputmode", "numeric");
  expect(monthly).not.toBeRequired();
  expect(monthly).toHaveAccessibleName("Monthly rate");

  fireEvent.change(second, { target: { value: "3" } });
  expect(second.validationMessage).toBe("Choose a different duration.");
  for (const duration of ["2", "61", "3.5"]) {
    fireEvent.change(second, { target: { value: duration } });
    expect(second.validity.patternMismatch).toBe(true);
  }
  fireEvent.change(second, { target: { value: "18" } });
  expect(second.validity.valid).toBe(true);
  expect(first.validity.valid).toBe(true);

  fireEvent.click(packages.getAllByRole("button", { name: "Remove" })[0]);
  expect(packages.getByRole<HTMLInputElement>("textbox", { name: "Lease duration (months)" })).toHaveValue("18");
  fireEvent.click(packages.getByRole("button", { name: "Remove" }));
  expect(monthly).toBeRequired();
});
