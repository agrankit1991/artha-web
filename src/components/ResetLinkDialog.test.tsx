/** Tests for the owner making a password reset link for one person. */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PersonUse } from "@/api/client";
import { stubPlatform } from "@/test/support";

import { ResetLinkDialog } from "./ResetLinkDialog";

afterEach(() => {
  vi.unstubAllGlobals();
});

/** The person whose password is to be reset. */
const PERSON: PersonUse = {
  account_id: 2,
  name: "A Member",
  email: "member@example.com",
  joined_at: "2026-09-21T10:00:00+05:30",
  last_seen_at: "2026-11-20T09:00:00+05:30",
  active_days: 3,
  visits: 5,
  page_views: 42,
};

/** A minted code with characters an address must escape, good for a day. */
const MINTED = {
  status: 201,
  body: {
    code: "s3cret+code/1",
    email: "member@example.com",
    expires_at: "2026-11-22T19:05:00+05:30",
  },
};

/** The link the owner is to pass on for that code. */
const LINK = `${window.location.origin}/reset-password?code=s3cret%2Bcode%2F1`;

describe("ResetLinkDialog", () => {
  it("asks first, in plain words, and makes nothing until told to", async () => {
    const fetchMock = stubPlatform({ "/api/password-resets": MINTED });
    const onClose = vi.fn();
    render(<ResetLinkDialog person={PERSON} onClose={onClose} />);

    const question = screen.getByRole("dialog", { name: "Reset A Member's password?" });
    // What it does, said before it is done.
    expect(question).toHaveTextContent("a one-time link, valid for 24 hours");
    expect(question).toHaveTextContent("They choose their own password with it");
    expect(question).toHaveTextContent("signed out everywhere else when they use it");
    expect(question).toHaveTextContent("Any earlier unused link for them stops working now");
    // Making a link deletes nothing, so its button is not the colour of a deletion.
    expect(within(question).getByRole("button", { name: "Make reset link" })).not.toHaveAttribute(
      "data-variant",
      "destructive",
    );

    await userEvent.click(within(question).getByRole("button", { name: "Cancel" }));

    expect(onClose).toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("mints a code for that account, good for the day the question promised", async () => {
    const fetchMock = stubPlatform({ "/api/password-resets": MINTED });
    render(<ResetLinkDialog person={PERSON} onClose={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: "Make reset link" }));

    await screen.findByRole("dialog", { name: "Reset link for A Member" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [path, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(path).toBe("/api/password-resets");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({ account_id: 2, hours: 24 });
  });

  it("shows the link once, with who it is for, when it expires and how to pass it on", async () => {
    const written = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: written },
      configurable: true,
    });
    stubPlatform({ "/api/password-resets": MINTED });
    const onClose = vi.fn();
    render(<ResetLinkDialog person={PERSON} onClose={onClose} />);
    await userEvent.click(screen.getByRole("button", { name: "Make reset link" }));

    const shown = await screen.findByRole("dialog", { name: "Reset link for A Member" });
    expect(within(shown).getByLabelText("Reset link")).toHaveTextContent(LINK);
    expect(shown).toHaveTextContent(
      "For member@example.com. It works once, until 22 Nov 2026, 19:05 IST.",
    );
    expect(shown).toHaveTextContent("Shown only now");
    expect(shown).toHaveTextContent("Pass it on privately");

    await userEvent.click(within(shown).getByRole("button", { name: "Copy" }));
    expect(written).toHaveBeenCalledWith(LINK);
    expect(await within(shown).findByRole("button", { name: "Copied" })).toBeInTheDocument();

    await userEvent.click(within(shown).getByRole("button", { name: "Done" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("keeps the code out of the browser's storage", async () => {
    stubPlatform({ "/api/password-resets": MINTED });
    render(<ResetLinkDialog person={PERSON} onClose={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: "Make reset link" }));
    await screen.findByLabelText("Reset link");

    for (const storage of [window.localStorage, window.sessionStorage]) {
      expect(JSON.stringify(storage)).not.toContain("s3cret");
    }
  });

  it("reports a refusal where it was asked, and shows no link", async () => {
    stubPlatform({
      "/api/password-resets": { status: 404, body: { detail: "no such account" } },
    });
    render(<ResetLinkDialog person={PERSON} onClose={vi.fn()} />);

    await userEvent.click(screen.getByRole("button", { name: "Make reset link" }));

    const question = screen.getByRole("dialog", { name: "Reset A Member's password?" });
    expect(await within(question).findByText("No such account")).toBeInTheDocument();
    expect(screen.queryByLabelText("Reset link")).not.toBeInTheDocument();
    // It can be asked again once whatever was wrong is put right.
    expect(within(question).getByRole("button", { name: "Make reset link" })).toBeEnabled();
  });
});
