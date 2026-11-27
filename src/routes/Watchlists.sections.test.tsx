/** Tests for the headings inside one watchlist: making, renaming, deleting and filling them. */

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Watchlists } from "./Watchlists";
import {
  renderPage,
  stubPlatform,
  watchedInstrument,
  watchlistPage,
  watchlistSummary,
} from "@/test/support";

afterEach(() => {
  vi.unstubAllGlobals();
});

const BANKS = { section_id: 5, name: "Banks", position: 0 };
const PHARMA = { section_id: 6, name: "Pharma", position: 1 };

/** RELIANCE under Banks (tagged oil), TCS under no heading (tagged it), Pharma empty. */
function sectioned(): ReturnType<typeof watchlistPage> {
  return watchlistPage({
    sections: [BANKS, PHARMA],
    items: [
      watchedInstrument({ section_id: 5 }),
      watchedInstrument({
        item_id: 12,
        instrument_key: "NSE_EQ|INE467B01029",
        symbol: "TCS",
        name: "Tata Consultancy Services",
        tags: ["it"],
      }),
    ],
  });
}

/** The platform with one sectioned list and the writes these tests make. */
function stub(
  overrides: Record<string, Parameters<typeof stubPlatform>[0][string]> = {},
): ReturnType<typeof stubPlatform> {
  return stubPlatform({
    "/api/watchlists/1/sections/5": { body: { ...BANKS, name: "Lenders" } },
    "/api/watchlists/1/sections": { body: { section_id: 7, name: "Auto", position: 2 } },
    "/api/watchlists/1/items/11/section": { status: 204 },
    "/api/watchlists/1/items": { body: watchedInstrument() },
    "/api/watchlists/1": { body: sectioned() },
    "/api/watchlists": { body: [watchlistSummary()] },
    ...overrides,
  });
}

/** The requests made, as method and decoded path. */
function made(fetched: ReturnType<typeof stubPlatform>): string[] {
  return fetched.mock.calls.map(
    ([path, init]) => `${init?.method ?? "GET"} ${decodeURIComponent(path)}`,
  );
}

/** How many times the chosen list's page was read. */
function reads(fetched: ReturnType<typeof stubPlatform>): number {
  return made(fetched).filter((one) => one === "GET /api/watchlists/1").length;
}

describe("Watchlists, sections", () => {
  it("shows each company under its heading, with the headings' own buttons", async () => {
    stub();
    renderPage(<Watchlists />);

    const table = await screen.findByRole("table", { name: "Watched companies" });
    await within(table).findByRole("rowheader", { name: /Banks/ });

    const order = within(table)
      .getAllByRole("row")
      .slice(1)
      .map(
        (row) =>
          row.querySelector("th")?.textContent ??
          within(row).queryAllByRole("link")[0]?.textContent,
      );
    expect(order[0]).toContain("TCS");
    expect(order[1]).toContain("Banks");
    expect(order[2]).toContain("RELIANCE");
    expect(order[3]).toContain("Pharma");
    expect(within(table).getByText("No companies in this section yet.")).toBeInTheDocument();
  });

  it("adds a section and reads the list again", async () => {
    const fetched = stub();
    renderPage(<Watchlists />);
    await screen.findAllByRole("link", { name: /RELIANCE/ });
    const before = reads(fetched);

    await userEvent.click(screen.getByRole("button", { name: "Add section" }));
    const dialog = screen.getByRole("dialog", { name: "New section" });
    await userEvent.type(within(dialog).getByRole("textbox", { name: "Section name" }), "Auto");
    await userEvent.click(within(dialog).getByRole("button", { name: "Make section" }));

    await waitFor(() => {
      expect(made(fetched)).toContain("POST /api/watchlists/1/sections");
    });
    const posted = fetched.mock.calls.find(([, init]) => init?.method === "POST");
    expect(JSON.parse(posted?.[1]?.body as string)).toEqual({ name: "Auto" });
    await waitFor(() => {
      expect(reads(fetched)).toBeGreaterThan(before);
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renames a section, starting from its own name", async () => {
    const fetched = stub();
    renderPage(<Watchlists />);

    await userEvent.click(await screen.findByRole("button", { name: "Rename section Banks" }));
    const dialog = screen.getByRole("dialog", { name: "Rename section" });
    const field = within(dialog).getByRole("textbox", { name: "Section name" });
    expect(field).toHaveValue("Banks");
    await userEvent.clear(field);
    await userEvent.type(field, "Lenders{Enter}");

    await waitFor(() => {
      expect(made(fetched)).toContain("PATCH /api/watchlists/1/sections/5");
    });
    const patched = fetched.mock.calls.find(([, init]) => init?.method === "PATCH");
    expect(JSON.parse(patched?.[1]?.body as string)).toEqual({ name: "Lenders" });
  });

  it("deletes a section after saying its companies stay", async () => {
    const fetched = stub({ "/api/watchlists/1/sections/5": { status: 204 } });
    renderPage(<Watchlists />);
    await userEvent.click(await screen.findByRole("button", { name: "Delete section Banks" }));

    const confirm = screen.getByRole("dialog", { name: /Delete the section “Banks”/ });
    expect(confirm).toHaveTextContent("Its companies stay on the list");
    await userEvent.click(within(confirm).getByRole("button", { name: "Delete section" }));

    await waitFor(() => {
      expect(made(fetched)).toContain("DELETE /api/watchlists/1/sections/5");
    });
  });

  it("shows the platform's refusal of a taken name in the dialog", async () => {
    stub({
      "/api/watchlists/1/sections": {
        status: 409,
        body: { detail: "this list already has a section called 'Banks'" },
      },
    });
    renderPage(<Watchlists />);
    await screen.findAllByRole("link", { name: /RELIANCE/ });

    await userEvent.click(screen.getByRole("button", { name: "Add section" }));
    const dialog = screen.getByRole("dialog", { name: "New section" });
    await userEvent.type(
      within(dialog).getByRole("textbox", { name: "Section name" }),
      "Banks{Enter}",
    );

    expect(await within(dialog).findByText(/already has a section called/)).toBeVisible();
  });

  it("hides a heading with no company left under the chosen tag", async () => {
    stub();
    renderPage(<Watchlists />);
    await screen.findByRole("rowheader", { name: /Banks/ });

    await userEvent.click(screen.getByRole("button", { name: /^it$/ }));
    expect(screen.queryByRole("rowheader", { name: /Banks/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("rowheader", { name: /Pharma/ })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /^oil$/ }));
    expect(screen.getByRole("rowheader", { name: /Banks/ })).toBeInTheDocument();
    expect(screen.queryByRole("rowheader", { name: /Pharma/ })).not.toBeInTheDocument();
  });

  it("offers no Add section on a list kept updated", async () => {
    stub({
      "/api/watchlists": {
        body: [
          watchlistSummary({
            source: {
              kind: "movers",
              key: "top-losers",
              scope_kind: "sector",
              scope_key: "IT - Software",
              universe: "all",
              depth: 10,
            },
          }),
        ],
      },
      "/api/kept-lists/rows": { body: { kind: "movers", key: "top-losers", name: null, rows: [] } },
    });
    renderPage(<Watchlists />);

    expect(await screen.findByRole("button", { name: /Rename/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add section" })).not.toBeInTheDocument();
  });
});

describe("Watchlists, an item's section", () => {
  it("moves an item to another section from its dialog", async () => {
    const fetched = stub();
    renderPage(<Watchlists />);
    await userEvent.click(await screen.findByRole("button", { name: "Edit RELIANCE" }));

    const dialog = screen.getByRole("dialog", { name: /RELIANCE: notes and levels/ });
    const choice = within(dialog).getByRole("combobox", { name: "Section" });
    expect(choice).toHaveValue("5");
    expect(within(choice).getByRole("option", { name: "None" })).toBeInTheDocument();
    await userEvent.selectOptions(choice, "Pharma");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(made(fetched)).toContain("PUT /api/watchlists/1/items/11/section");
    });
    const put = fetched.mock.calls.find(([, init]) => init?.method === "PUT");
    expect(JSON.parse(put?.[1]?.body as string)).toEqual({ section_id: 6 });
  });

  it("takes an item out of its section with None, and leaves it alone when unchanged", async () => {
    const fetched = stub();
    renderPage(<Watchlists />);
    await userEvent.click(await screen.findByRole("button", { name: "Edit TCS" }));

    // TCS sits under no heading: saving without a change makes no call.
    let dialog = screen.getByRole("dialog", { name: /TCS: notes and levels/ });
    expect(within(dialog).getByRole("combobox", { name: "Section" })).toHaveValue("");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(made(fetched)).toContain("PATCH /api/watchlists/1/items/12");
    });
    expect(made(fetched).some((one) => one.startsWith("PUT"))).toBe(false);

    await userEvent.click(await screen.findByRole("button", { name: "Edit RELIANCE" }));
    dialog = screen.getByRole("dialog", { name: /RELIANCE: notes and levels/ });
    await userEvent.selectOptions(
      within(dialog).getByRole("combobox", { name: "Section" }),
      "None",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => {
      expect(made(fetched)).toContain("PUT /api/watchlists/1/items/11/section");
    });
    const put = fetched.mock.calls.find(([, init]) => init?.method === "PUT");
    expect(JSON.parse(put?.[1]?.body as string)).toEqual({ section_id: null });
  });

  it("offers no section choice on a list with no sections", async () => {
    stub({ "/api/watchlists/1": { body: watchlistPage() } });
    renderPage(<Watchlists />);
    await userEvent.click(await screen.findByRole("button", { name: "Edit RELIANCE" }));

    expect(
      within(screen.getByRole("dialog")).queryByRole("combobox", { name: "Section" }),
    ).not.toBeInTheDocument();
  });
});
