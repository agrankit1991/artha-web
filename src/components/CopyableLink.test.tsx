/** Tests for a link shown once, with its Copy button. */

import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CopyableLink } from "./CopyableLink";

const LINK = "https://artha.example/?invite=abc123";

/**
 * Give the browser a clipboard, or take it away.
 *
 * @param clipboard - What `navigator.clipboard` is; undefined for a page
 *   served without HTTPS, which has none.
 */
function giveClipboard(
  clipboard: { writeText: (text: string) => Promise<void> } | undefined,
): void {
  Object.defineProperty(navigator, "clipboard", { value: clipboard, configurable: true });
}

afterEach(() => {
  giveClipboard(undefined);
});

describe("CopyableLink", () => {
  it("shows the link under its name, and copies the whole of it", async () => {
    const written = vi.fn(() => Promise.resolve());
    giveClipboard({ writeText: written });
    render(<CopyableLink url={LINK} label="Invitation link" />);

    expect(screen.getByLabelText("Invitation link")).toHaveTextContent(LINK);
    await userEvent.click(screen.getByRole("button", { name: "Copy" }));

    expect(written).toHaveBeenCalledWith(LINK);
    // Said in words, not only by the tick.
    expect(await screen.findByRole("button", { name: "Copied" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("says what to do instead when the browser refuses the clipboard", async () => {
    giveClipboard({ writeText: () => Promise.reject(new Error("denied")) });
    render(<CopyableLink url={LINK} label="Invitation link" />);

    await userEvent.click(screen.getByRole("button", { name: "Copy" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The browser refused the clipboard; select the link and copy it.",
    );
    // It has not copied, and does not say it has.
    expect(screen.getByRole("button", { name: "Copy" })).toBeInTheDocument();
  });

  it("says the same on a page with no clipboard at all", async () => {
    // A page served without HTTPS has none, and reading it throws at once.
    giveClipboard(undefined);
    render(<CopyableLink url={LINK} label="Invitation link" />);

    await userEvent.click(screen.getByRole("button", { name: "Copy" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("refused the clipboard");
  });

  it("withdraws the refusal once a copy goes through", async () => {
    const written = vi
      .fn<(text: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error("denied"))
      .mockResolvedValue(undefined);
    giveClipboard({ writeText: written });
    render(<CopyableLink url={LINK} label="Invitation link" />);
    await userEvent.click(screen.getByRole("button", { name: "Copy" }));
    await screen.findByRole("alert");

    await userEvent.click(screen.getByRole("button", { name: "Copy" }));

    expect(await screen.findByRole("button", { name: "Copied" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
