/** Tests for a watchlist's table of companies. */

import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { renderPage, watchedInstrument } from "@/test/support";

import { WatchlistTable, nearLevel } from "./WatchlistTable";

/** A target only, a stop only, and neither. */
const ITEMS = [
  watchedInstrument({
    item_id: 1,
    symbol: "TARGETED",
    instrument_key: "NSE_EQ|A",
    stop_loss: null,
    to_stop_percent: null,
    target_price: "1500.00",
    to_target_percent: "8.00",
  }),
  watchedInstrument({
    item_id: 2,
    symbol: "STOPPED",
    instrument_key: "NSE_EQ|B",
    target_price: null,
    to_target_percent: null,
    stop_loss: "1200.00",
    to_stop_percent: "-2.00",
  }),
  watchedInstrument({
    item_id: 3,
    symbol: "BARE",
    instrument_key: "NSE_EQ|C",
    target_price: null,
    to_target_percent: null,
    stop_loss: null,
    to_stop_percent: null,
  }),
];

function draw(): HTMLElement {
  renderPage(
    <WatchlistTable
      items={ITEMS}
      loading={false}
      onEdit={vi.fn()}
      onRemove={vi.fn()}
      onStar={vi.fn()}
    />,
  );
  return screen.getByRole("table", { name: "Watched companies" });
}

describe("WatchlistTable", () => {
  it("shows the one level set, with how far the price is from it", () => {
    const table = draw();

    const targeted = within(table)
      .getByRole("link", { name: /TARGETED/ })
      .closest("tr") as HTMLElement;
    expect(targeted).toHaveTextContent("Target ₹1,500.00");
    expect(targeted).toHaveTextContent("+8.00%");
    const stopped = within(table)
      .getByRole("link", { name: /STOPPED/ })
      .closest("tr") as HTMLElement;
    expect(stopped).toHaveTextContent("Stop ₹1,200.00");
    expect(within(stopped).getByText("Near stop")).toBeInTheDocument();
  });

  it("sorts the nearest level first, and a company with none last", async () => {
    const table = draw();

    await userEvent.click(within(table).getByRole("button", { name: /^Stop to target/ }));

    const symbols = within(table)
      .getAllByRole("row")
      .slice(1)
      .map((row) => within(row).getAllByRole("link")[0]?.textContent);
    expect(symbols[0]).toContain("STOPPED");
    expect(symbols.at(-1)).toContain("BARE");
  });
});

describe("WatchlistTable, sections", () => {
  const BANKS = { section_id: 5, name: "Banks", position: 0 };
  const EMPTY = { section_id: 6, name: "Pharma", position: 1 };

  function drawSections(): {
    onRename: ReturnType<typeof vi.fn>;
    onDelete: ReturnType<typeof vi.fn>;
    table: HTMLElement;
  } {
    const onRename = vi.fn();
    const onDelete = vi.fn();
    renderPage(
      <WatchlistTable
        items={[
          ITEMS[0] as (typeof ITEMS)[number],
          { ...(ITEMS[1] as (typeof ITEMS)[number]), section_id: 5 },
        ]}
        loading={false}
        onEdit={vi.fn()}
        onRemove={vi.fn()}
        onStar={vi.fn()}
        sections={{ list: [BANKS, EMPTY], onRename, onDelete }}
      />,
    );
    return { onRename, onDelete, table: screen.getByRole("table", { name: "Watched companies" }) };
  }

  it("puts each company under its heading, and says when a heading has none", () => {
    const { table } = drawSections();

    const order = within(table)
      .getAllByRole("row")
      .slice(1)
      .map(
        (row) =>
          row.querySelector("th")?.textContent ??
          within(row).queryAllByRole("link")[0]?.textContent ??
          row.textContent,
      );
    expect(order[0]).toContain("TARGETED");
    expect(order[1]).toContain("Banks");
    expect(order[2]).toContain("STOPPED");
    expect(order[3]).toContain("Pharma");
    expect(order[4]).toContain("No companies in this section yet.");
  });

  it("says a section's own move under each column of moves, and none for a section with nobody", () => {
    const banked = (itemId: number, today: string, month: string | null) =>
      watchedInstrument({
        item_id: itemId,
        symbol: `BANK${String(itemId)}`,
        instrument_key: `NSE_EQ|BANK${String(itemId)}`,
        section_id: 5,
        change_percent: today,
        since_added_percent: "10.00",
        one_month: month,
        one_year: "-4.00",
      });
    renderPage(
      <WatchlistTable
        items={[banked(1, "1.00", "8.00"), banked(2, "3.00", null), banked(3, "-2.00", "2.00")]}
        loading={false}
        onEdit={vi.fn()}
        onRemove={vi.fn()}
        onStar={vi.fn()}
        sections={{ list: [BANKS, EMPTY], onRename: vi.fn(), onDelete: vi.fn() }}
      />,
    );

    // The label spans symbol, name and price; the figures start under Today.
    const heading = screen.getByRole("rowheader", { name: /Banks/ });
    expect(heading).toHaveAttribute("colspan", "3");
    const figures = within(heading.closest("tr") as HTMLElement)
      .getAllByRole("cell")
      .map((cell) => cell.textContent);
    // Today, Added, stop to target, volume, 1M (the company with none left out), 1Y, actions.
    expect(figures).toEqual(["+1.00%", "+10.00%", "", "", "+5.00%", "-4.00%", ""]);
    expect(screen.getByRole("rowheader", { name: /Pharma/ })).toHaveAttribute("colspan", "10");
  });

  it("renames and deletes a heading from buttons named for it", async () => {
    const { onRename, onDelete } = drawSections();

    await userEvent.click(screen.getByRole("button", { name: "Rename section Banks" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete section Pharma" }));

    expect(onRename).toHaveBeenCalledWith(BANKS);
    expect(onDelete).toHaveBeenCalledWith(EMPTY);
  });

  it("draws no headings for a list that has none", () => {
    const table = draw();

    expect(within(table).queryByRole("rowheader")).not.toBeInTheDocument();
  });
});

describe("nearLevel", () => {
  it("names the target before the stop when the price is near both", () => {
    expect(
      nearLevel(watchedInstrument({ to_target_percent: "1.00", to_stop_percent: "-1.00" })),
    ).toBe("target");
    expect(nearLevel(watchedInstrument())).toBeNull();
  });
});
