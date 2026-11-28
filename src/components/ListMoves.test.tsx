/** Tests for a list's own moves beside its name. */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { ListMoves, type MovedRow } from "./ListMoves";

function moved(today: string | null, month: string | null, year: string | null): MovedRow {
  return { change_percent: today, one_month: month, one_year: year };
}

describe("ListMoves", () => {
  it("says the median of the companies' moves for each span, under the columns' names", () => {
    render(
      <ListMoves
        rows={[moved("1", "10", "-30"), moved("3", null, "50"), moved("-2", "4", "20")]}
      />,
    );

    const figures = within(screen.getByLabelText("How the list moved"));
    expect(figures.getByText("Today").nextElementSibling).toHaveTextContent("+1.00%");
    // The company with no month is left out: the middle of 10 and 4.
    expect(figures.getByText("1M").nextElementSibling).toHaveTextContent("+7.00%");
    expect(figures.getByText("1Y").nextElementSibling).toHaveTextContent("+20.00%");
  });

  it("explains the figure behind a mark", async () => {
    render(<ListMoves rows={[moved("1", "2", "3")]} />);

    await userEvent.hover(screen.getByRole("button", { name: "What how the list moved means" }));

    expect(screen.getByText(/The middle company's move/)).toBeInTheDocument();
  });

  it("draws nothing for a list with no companies", () => {
    const { container } = render(<ListMoves rows={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
