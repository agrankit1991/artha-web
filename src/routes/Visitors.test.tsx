/** Tests for the owner's visitors page. */

import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { Visitors as VisitorsReport } from "@/api/client";
import { renderPage, stubPlatform } from "@/test/support";

import { Visitors } from "./Visitors";

vi.mock("lightweight-charts", async () => (await import("@/test/chartStub")).chartModule());

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Two people, one of whom has not opened anything, and a stranger at the door. */
function report(overrides: Partial<VisitorsReport> = {}): VisitorsReport {
  return {
    since: "2026-08-31",
    people: [
      {
        account_id: 2,
        name: "A Member",
        email: "member@example.com",
        joined_at: "2026-09-21T10:00:00+05:30",
        last_seen_at: "2026-09-29T09:00:00+05:30",
        active_days: 3,
        visits: 5,
        page_views: 42,
      },
      {
        account_id: 1,
        name: "Tester",
        email: "tester@example.com",
        joined_at: "2026-09-20T10:00:00+05:30",
        last_seen_at: null,
        active_days: 0,
        visits: 0,
        page_views: 0,
      },
    ],
    anonymous: { visitors: 4, page_views: 9 },
    pages: [
      { path: "/breadth", page_views: 30, people: 1 },
      { path: "/", page_views: 9, people: 0 },
    ],
    days: [
      { day: "2026-09-28", people: 1, anonymous_visitors: 2, page_views: 20 },
      { day: "2026-09-29", people: 1, anonymous_visitors: 2, page_views: 31 },
    ],
    ...overrides,
  };
}

/** The visitors requests made, as the platform reads them. */
function asked(fetchMock: ReturnType<typeof stubPlatform>): string[] {
  return fetchMock.mock.calls
    .map((call) => call[0])
    .filter((path) => path.startsWith("/api/visitors"));
}

describe("Visitors", () => {
  it("names every person by name and email, with how much they used the platform", async () => {
    stubPlatform({ "/api/visitors": { body: report() } });

    renderPage(<Visitors />);

    const people = await screen.findByRole("table", { name: "People" });
    const [, member, owner] = within(people).getAllByRole("row");
    expect(member).toHaveTextContent("A Member");
    expect(member).toHaveTextContent("member@example.com");
    expect(member).toHaveTextContent("42");
    // Never seen reads as a dash, not as a date.
    expect(owner).toHaveTextContent("tester@example.com");
    expect(owner).toHaveTextContent("-");
  });

  it("totals the span, the browsers nobody was signed in on included", async () => {
    stubPlatform({ "/api/visitors": { body: report() } });

    renderPage(<Visitors />);

    const totals = await screen.findByRole("region", { name: "Totals" });
    await waitFor(() => {
      expect(totals).toHaveTextContent("1 of 2");
    });
    // 42 by people and 9 by nobody signed in.
    expect(totals).toHaveTextContent("51");
    expect(totals).toHaveTextContent("9 views");
  });

  it("ranks the pages opened, each leading to itself", async () => {
    stubPlatform({ "/api/visitors": { body: report() } });

    renderPage(<Visitors />);

    const pages = await screen.findByRole("table", { name: "Pages" });
    expect(within(pages).getByRole("link", { name: "/breadth" })).toHaveAttribute(
      "href",
      "/breadth",
    );
  });

  it("narrows the pages to one person when they are chosen, and back again", async () => {
    const fetchMock = stubPlatform({ "/api/visitors": { body: report() } });
    renderPage(<Visitors />);
    const people = await screen.findByRole("table", { name: "People" });

    await userEvent.click(within(people).getByText("A Member"));

    expect(await screen.findByText("A Member's pages")).toBeInTheDocument();
    await waitFor(() => {
      expect(asked(fetchMock)).toContain("/api/visitors?days=30&account_id=2");
    });
    // Their row is marked, and the totals narrow to them under their name.
    expect(within(people).getByText("A Member").closest("tr")).toHaveAttribute(
      "aria-current",
      "true",
    );
    const totals = screen.getByRole("region", { name: "Totals" });
    expect(within(totals).getByRole("heading", { name: "A Member" })).toBeInTheDocument();
    expect(within(totals).getByText("Days active")).toBeInTheDocument();
    expect(within(totals).queryByText("Not signed in")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Everyone's pages" }));

    expect(await screen.findByText("Most viewed pages")).toBeInTheDocument();
  });

  it("lets the people be sorted by when they joined or were last seen, and a choice be undone", async () => {
    const fetchMock = stubPlatform({ "/api/visitors": { body: report() } });
    renderPage(<Visitors />);
    const people = await screen.findByRole("table", { name: "People" });

    await userEvent.click(within(people).getByRole("button", { name: /Joined/ }));
    await userEvent.click(within(people).getByRole("button", { name: /Last seen/ }));
    await userEvent.click(within(people).getByText("A Member"));
    await screen.findByText("A Member's pages");
    await userEvent.click(within(people).getByText("A Member"));

    expect(await screen.findByText("Most viewed pages")).toBeInTheDocument();
    expect(asked(fetchMock).at(-1)).toBe("/api/visitors?days=30");
  });

  it("asks for the span chosen, a month to begin with", async () => {
    const fetchMock = stubPlatform({ "/api/visitors": { body: report() } });
    renderPage(<Visitors />);
    await screen.findByRole("table", { name: "People" });

    await userEvent.click(screen.getByRole("button", { name: "All time" }));

    await waitFor(() => {
      expect(asked(fetchMock)).toEqual(["/api/visitors?days=30", "/api/visitors?days=0"]);
    });
  });

  it("draws the days", async () => {
    stubPlatform({ "/api/visitors": { body: report() } });

    renderPage(<Visitors />);

    const drawn = await screen.findByRole("region", { name: "Day by day" });
    await waitFor(() => {
      expect(within(drawn).getByText("Page views")).toBeInTheDocument();
    });
    expect(within(drawn).getByText("Not signed in")).toBeInTheDocument();
  });

  it("reports a failure rather than showing an empty page", async () => {
    stubPlatform({ "/api/visitors": { status: 500, body: { detail: "the count broke" } } });

    renderPage(<Visitors />);

    expect(await screen.findByRole("alert")).toHaveTextContent("The count broke");
  });
});

describe("Visitors resetting a password", () => {
  /** A code minted for the member, good for a day. */
  const MINTED = {
    status: 201,
    body: {
      code: "abc123",
      email: "member@example.com",
      expires_at: "2026-11-22T19:05:00+05:30",
    },
  };

  /** The member's row, once the people have arrived. */
  async function memberRow(): Promise<HTMLElement> {
    const people = await screen.findByRole("table", { name: "People" });
    return within(people).getByText("A Member").closest("tr") as HTMLElement;
  }

  it("offers a reset on every person's row, and asks before making anything", async () => {
    const fetchMock = stubPlatform({
      "/api/visitors": { body: report() },
      "/api/password-resets": MINTED,
    });
    renderPage(<Visitors />);
    const people = await screen.findByRole("table", { name: "People" });
    await within(people).findByText("A Member");

    expect(within(people).getAllByRole("button", { name: "Reset password" })).toHaveLength(2);
    await userEvent.click(
      within(await memberRow()).getByRole("button", { name: "Reset password" }),
    );

    expect(screen.getByRole("dialog", { name: "Reset A Member's password?" })).toBeInTheDocument();
    // Asking is not choosing the person: their pages are not narrowed to.
    expect(screen.queryByText("A Member's pages")).not.toBeInTheDocument();
    expect(asked(fetchMock)).toEqual(["/api/visitors?days=30"]);
    expect(fetchMock.mock.calls.some((call) => call[0] === "/api/password-resets")).toBe(false);

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("makes the link for the person on the row, and shows it once", async () => {
    const fetchMock = stubPlatform({
      "/api/visitors": { body: report() },
      "/api/password-resets": MINTED,
    });
    renderPage(<Visitors />);
    await userEvent.click(
      within(await memberRow()).getByRole("button", { name: "Reset password" }),
    );

    await userEvent.click(screen.getByRole("button", { name: "Make reset link" }));

    const shown = await screen.findByRole("dialog", { name: "Reset link for A Member" });
    const minted = fetchMock.mock.calls.find((call) => call[0] === "/api/password-resets");
    expect(JSON.parse(minted?.[1]?.body as string)).toEqual({ account_id: 2, hours: 24 });
    expect(within(shown).getByLabelText("Reset link")).toHaveTextContent(
      `${window.location.origin}/reset-password#code=abc123`,
    );
    expect(shown).toHaveTextContent("For member@example.com.");
    expect(shown).toHaveTextContent("until 22 Nov 2026, 19:05 IST");
    expect(shown).toHaveTextContent("Shown only now");

    await userEvent.click(within(shown).getByRole("button", { name: "Done" }));

    // Gone with the dialog: asking again starts at the question.
    expect(screen.queryByLabelText("Reset link")).not.toBeInTheDocument();
    await userEvent.click(
      within(await memberRow()).getByRole("button", { name: "Reset password" }),
    );
    expect(screen.getByRole("dialog", { name: "Reset A Member's password?" })).toBeInTheDocument();
  });

  it("is reached by the keyboard without choosing the person", async () => {
    // The row takes Enter and Space to choose a person; the button inside
    // it must get the key instead.
    stubPlatform({ "/api/visitors": { body: report() }, "/api/password-resets": MINTED });
    renderPage(<Visitors />);
    const button = within(await memberRow()).getByRole("button", { name: "Reset password" });

    button.focus();
    await userEvent.keyboard("{Enter}");

    expect(screen.getByRole("dialog", { name: "Reset A Member's password?" })).toBeInTheDocument();
    expect(screen.queryByText("A Member's pages")).not.toBeInTheDocument();
  });

  it("reports a refused reset in the dialog that asked", async () => {
    stubPlatform({
      "/api/visitors": { body: report() },
      "/api/password-resets": { status: 404, body: { detail: "no such account" } },
    });
    renderPage(<Visitors />);
    await userEvent.click(
      within(await memberRow()).getByRole("button", { name: "Reset password" }),
    );

    await userEvent.click(screen.getByRole("button", { name: "Make reset link" }));

    const question = screen.getByRole("dialog", { name: "Reset A Member's password?" });
    expect(await within(question).findByText("No such account")).toBeInTheDocument();
    expect(screen.queryByLabelText("Reset link")).not.toBeInTheDocument();
  });
});
