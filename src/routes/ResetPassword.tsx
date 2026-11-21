/**
 * Choosing a new password with a reset link from the owner.
 *
 * The platform sends no email, so there is deliberately no self-service
 * reset, and nothing here lets a visitor ask for one. The owner mints a
 * single-use code for an account (on the Visitors page) and passes the link
 * on; whoever opens `/reset-password#code=<code>` chooses their own password
 * and is signed in. With no code in the address the page only explains that,
 * with the way back.
 *
 * The code is read from the address's fragment and sent in the one request
 * that spends it. It is never stored and never logged: a fragment stays in
 * the browser, where a query would reach the proxy's access log.
 */

import { type SyntheticEvent, useState } from "react";
import { Link, useLocation } from "react-router-dom";

import type { Account } from "@/api/client";
import { ApiError, MINIMUM_PASSWORD_LENGTH, redeemPasswordReset } from "@/api/client";
import { BrandPage } from "@/components/BrandPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sentence } from "@/lib/format";
import { PATHS } from "@/lib/paths";

interface ResetPasswordProps {
  /**
   * Whether somebody is signed in already. The page works the same either
   * way; only the way back is named for where it leads.
   */
  signedIn: boolean;
  /**
   * Called with the account once its new password is set. The platform has
   * signed it in by then, so this is to be treated as a sign-in is.
   */
  onSignedIn: (account: Account) => void;
}

/**
 * Render the reset page: the form with a code in the address, the
 * explanation without one.
 *
 * @param props - Whether anyone is signed in, and what to do once someone is.
 * @returns The page.
 */
export function ResetPassword({ signedIn, onSignedIn }: ResetPasswordProps): React.JSX.Element {
  // In the fragment, not the query: a browser never sends a fragment, and the
  // site's proxy logs every address requested of it, which is where a code in
  // the query would have been written for anyone reading the logs to spend.
  const { hash } = useLocation();
  const code = new URLSearchParams(hash.replace(/^#/, "")).get("code") ?? "";
  const wayBack = (
    <Link
      to={PATHS.overview}
      className="text-center text-sm text-muted-foreground underline-offset-4 hover:underline"
    >
      {signedIn ? "Back to the overview" : "Back to sign in"}
    </Link>
  );

  return (
    <BrandPage>
      <Card className="shadow-md">
        {code === "" ? (
          <>
            <CardHeader>
              <CardTitle as="h2">Reset your password</CardTitle>
              <CardDescription>By a link from the owner.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 text-sm">
              <p>
                A password here is reset with a link the owner makes for you. Ask them for one, then
                open it to choose a new password.
              </p>
              <p className="text-muted-foreground">
                There is no self-service reset: Artha Science sends no email, so it has no way to
                send you a link itself.
              </p>
              {wayBack}
            </CardContent>
          </>
        ) : (
          <>
            <CardHeader>
              <CardTitle as="h2">Choose a new password</CardTitle>
              <CardDescription>
                With the reset link you were given. You will be signed in here, and signed out
                everywhere else.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <NewPasswordForm code={code} onSignedIn={onSignedIn} wayBack={wayBack} />
            </CardContent>
          </>
        )}
      </Card>
    </BrandPage>
  );
}

/**
 * The new password, typed twice, and the request that spends the code.
 *
 * Checked before sending: a password too short is refused by the platform
 * without spending the code, but saying so first saves the round trip, and
 * only this side can tell that the two entries differ.
 */
function NewPasswordForm({
  code,
  onSignedIn,
  wayBack,
}: {
  code: string;
  onSignedIn: (account: Account) => void;
  wayBack: React.ReactNode;
}): React.JSX.Element {
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = (event: SyntheticEvent): void => {
    event.preventDefault();
    if (password.length < MINIMUM_PASSWORD_LENGTH) {
      setFailure(`The password needs at least ${String(MINIMUM_PASSWORD_LENGTH)} characters.`);
      return;
    }
    if (password !== repeated) {
      setFailure("The two passwords do not match.");
      return;
    }
    setBusy(true);
    setFailure(null);
    redeemPasswordReset(code, password)
      .then(onSignedIn)
      .catch((error: unknown) => {
        setFailure(refusal(error));
      })
      .finally(() => {
        setBusy(false);
      });
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="new-password">New password</Label>
        <Input
          id="new-password"
          type="password"
          required
          autoComplete="new-password"
          minLength={MINIMUM_PASSWORD_LENGTH}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
          }}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="repeated-password">Confirm new password</Label>
        <Input
          id="repeated-password"
          type="password"
          required
          autoComplete="new-password"
          value={repeated}
          onChange={(event) => {
            setRepeated(event.target.value);
          }}
        />
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">
        At least {MINIMUM_PASSWORD_LENGTH} characters. A few words together is easier to remember
        and harder to guess.
      </p>
      {failure !== null && (
        <p role="alert" className="text-sm text-destructive">
          {failure}
        </p>
      )}
      <Button type="submit" disabled={busy}>
        {busy ? "Setting password…" : "Set password and sign in"}
      </Button>
      {wayBack}
    </form>
  );
}

/**
 * What to tell someone whose new password was not taken.
 *
 * @param error - What the request was rejected with.
 * @returns A sentence to show under the form.
 */
function refusal(error: unknown): string {
  // The platform does not say whether a code was wrong, used or expired, so
  // neither does the page: all three end the same way, with a new link.
  if (error instanceof ApiError && error.status === 403) {
    return "This link is not valid. It may have been used already, or have expired. Ask the owner for a new one.";
  }
  // The fallback is unreachable: a request is rejected only with an `ApiError`
  // or the browser's own `TypeError`. It is what the type of a caught value asks for.
  return error instanceof Error ? sentence(error.message) : "Could not set the password.";
}
