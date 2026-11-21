/** Tests for choosing a new password with a reset link from the owner. */

import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ACCOUNT, renderPage, stubPlatform } from "@/test/support";

import { ResetPassword } from "./ResetPassword";

afterEach(() => {
  vi.unstubAllGlobals();
});

/** The code a reset link carries, with characters an address must escape. */
const CODE = "s3cret+code/1";

/** Where such a link leads. */
const LINK = `/reset-password#code=${encodeURIComponent(CODE)}`;

/**
 * Render the page at an address, signed out unless said.
 *
 * @returns What the page calls once someone is signed in.
 */
function show(at: string, signedIn = false): ReturnType<typeof vi.fn> {
  const onSignedIn = vi.fn();
  renderPage(<ResetPassword signedIn={signedIn} onSignedIn={onSignedIn} />, { at });
  return onSignedIn;
}

/** Type a new password, twice, and submit. */
async function choose(password: string, repeated = password): Promise<void> {
  await userEvent.type(screen.getByLabelText("New password"), password);
  await userEvent.type(screen.getByLabelText("Confirm new password"), repeated);
  await userEvent.click(screen.getByRole("button", { name: "Set password and sign in" }));
}

describe("ResetPassword with a code", () => {
  it("spends the code with the new password, and hands back the account signed in", async () => {
    const fetchMock = stubPlatform({ "/api/password-reset": { body: ACCOUNT } });
    const onSignedIn = show(LINK);

    await choose("a long enough passphrase");

    await waitFor(() => {
      expect(onSignedIn).toHaveBeenCalledWith(ACCOUNT);
    });
    // One request, carrying the code as the link gave it and nothing else.
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [path, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(path).toBe("/api/password-reset");
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({
      code: CODE,
      password: "a long enough passphrase",
    });
  });

  it("keeps the code out of the browser's storage", async () => {
    stubPlatform({ "/api/password-reset": { body: ACCOUNT } });
    const onSignedIn = show(LINK);

    await choose("a long enough passphrase");

    await waitFor(() => {
      expect(onSignedIn).toHaveBeenCalled();
    });
    for (const storage of [window.localStorage, window.sessionStorage]) {
      expect(JSON.stringify(storage)).not.toContain("s3cret");
    }
  });

  it("says a password is too short before asking the platform", async () => {
    const fetchMock = stubPlatform({});
    show(LINK);

    await choose("too short");

    expect(screen.getByRole("alert")).toHaveTextContent("at least 12 characters");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("says the two entries differ before asking the platform", async () => {
    // Only this side can tell: the platform is sent one password.
    const fetchMock = stubPlatform({});
    show(LINK);

    await choose("a long enough passphrase", "a long enough passphrasd");

    expect(screen.getByRole("alert")).toHaveTextContent("The two passwords do not match.");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("says a refused link may have been used or have expired, and to ask the owner", async () => {
    // The platform does not tell an unknown code from a used or expired one.
    stubPlatform({
      "/api/password-reset": { status: 403, body: { detail: "that reset code is not valid" } },
    });
    const onSignedIn = show(LINK);

    await choose("a long enough passphrase");

    const refusal = await screen.findByRole("alert");
    expect(refusal).toHaveTextContent("This link is not valid.");
    expect(refusal).toHaveTextContent("It may have been used already, or have expired.");
    expect(refusal).toHaveTextContent("Ask the owner for a new one.");
    expect(onSignedIn).not.toHaveBeenCalled();
  });

  it("reports any other failure where it happened, in the platform's words", async () => {
    stubPlatform({
      "/api/password-reset": { status: 503, body: { detail: "the platform is restarting" } },
    });
    show(LINK);

    await choose("a long enough passphrase");

    expect(await screen.findByRole("alert")).toHaveTextContent("The platform is restarting");
    // And the form can be sent again: the code is not spent by a failure.
    expect(screen.getByRole("button", { name: "Set password and sign in" })).toBeEnabled();
  });

  it("says it is working while the platform answers", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined)),
    );
    show(LINK);

    await choose("a long enough passphrase");

    expect(screen.getByRole("button", { name: "Setting password…" })).toBeDisabled();
  });

  it("marks both fields for a password manager, and says how long a password must be", () => {
    show(LINK);

    for (const label of ["New password", "Confirm new password"]) {
      expect(screen.getByLabelText(label)).toHaveAttribute("autocomplete", "new-password");
      expect(screen.getByLabelText(label)).toHaveAttribute("type", "password");
    }
    expect(screen.getByText(/At least 12 characters/)).toBeInTheDocument();
  });

  it("carries the brand, and the way back to sign in", () => {
    show(LINK);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Artha Science");
    expect(screen.getByRole("heading", { name: "Choose a new password" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute("href", "/");
  });
});

describe("ResetPassword without a code", () => {
  it("says a reset is a link from the owner, and that there is no self-service reset", () => {
    show("/reset-password");

    expect(screen.getByRole("heading", { name: "Reset your password" })).toBeInTheDocument();
    expect(screen.getByText(/reset with a link the owner makes for you/)).toBeInTheDocument();
    expect(screen.getByText(/There is no self-service reset/)).toBeInTheDocument();
    expect(screen.getByText(/sends no email/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to sign in" })).toHaveAttribute("href", "/");
  });

  it("offers no form at all: nothing a visitor could ask for a reset with", () => {
    const fetchMock = stubPlatform({});
    const { container } = renderPage(<ResetPassword signedIn={false} onSignedIn={vi.fn()} />, {
      at: "/reset-password",
    });

    expect(container.querySelector("form")).toBeNull();
    expect(container.querySelector("input")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("treats an empty code as none", () => {
    show("/reset-password#code=");

    expect(screen.getByRole("heading", { name: "Reset your password" })).toBeInTheDocument();
  });

  it("names the way back for where it leads when someone is signed in", () => {
    show("/reset-password", true);

    expect(screen.getByRole("link", { name: "Back to the overview" })).toHaveAttribute("href", "/");
    expect(screen.queryByRole("link", { name: "Back to sign in" })).not.toBeInTheDocument();
  });
});
