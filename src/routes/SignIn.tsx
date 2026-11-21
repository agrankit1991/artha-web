/**
 * The sign-in page, and sign-up for someone holding an invitation.
 *
 * There is no open sign-up: an account is made only with a single-use code
 * the owner minted. An invitation link (`/?invite=<code>`) opens the
 * sign-up form with the code filled in; anyone else can switch to it and
 * paste a code they were sent.
 *
 * Nor is there a self-service password reset, since the platform sends no
 * email: "Forgot your password?" leads to the page that says so, and that a
 * reset is a link from the owner.
 */

import { type SyntheticEvent, useState } from "react";
import { Link } from "react-router-dom";

import type { Account } from "@/api/client";
import { MINIMUM_PASSWORD_LENGTH, register, signIn } from "@/api/client";
import { BrandPage } from "@/components/BrandPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { sentence } from "@/lib/format";
import { PATHS } from "@/lib/paths";

/**
 * Ask for an address and a password -- and, with an invitation, a name.
 *
 * @param props - What to do once someone is signed in.
 * @returns The page.
 */
export function SignIn({
  onSignedIn,
}: {
  onSignedIn: (account: Account) => void;
}): React.JSX.Element {
  const invited = new URLSearchParams(window.location.search).get("invite") ?? "";
  const [joining, setJoining] = useState(invited !== "");
  const [code, setCode] = useState(invited);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const signedIn = (account: Account): void => {
    // The code is spent; it should not linger in the address bar or history.
    if (invited !== "") {
      window.history.replaceState(null, "", window.location.pathname);
    }
    onSignedIn(account);
  };

  const submit = (event: SyntheticEvent): void => {
    event.preventDefault();
    if (joining && password.length < MINIMUM_PASSWORD_LENGTH) {
      setFailure(`The password needs at least ${String(MINIMUM_PASSWORD_LENGTH)} characters.`);
      return;
    }
    setBusy(true);
    setFailure(null);
    const attempt = joining
      ? register({ invitation: code.trim(), email, display_name: name.trim(), password })
      : signIn(email, password);
    attempt
      .then(signedIn)
      .catch((error: unknown) => {
        setFailure(error instanceof Error ? sentence(error.message) : "Could not sign in.");
      })
      .finally(() => {
        setBusy(false);
      });
  };

  const field = (
    id: string,
    label: string,
    value: string,
    set: (next: string) => void,
    props: React.InputHTMLAttributes<HTMLInputElement> = {},
  ): React.JSX.Element => (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        required
        value={value}
        onChange={(event) => {
          set(event.target.value);
        }}
        {...props}
      />
    </div>
  );

  return (
    <BrandPage>
      <Card className="shadow-md">
        <CardHeader>
          <CardTitle as="h2">{joining ? "Create your account" : "Sign in"}</CardTitle>
          <CardDescription>
            {joining ? "With the invitation you were sent." : "Welcome back. Sign in to continue."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-4">
            {joining &&
              field("invitation", "Invitation code", code, setCode, { autoComplete: "off" })}
            {joining && field("name", "Your name", name, setName, { autoComplete: "name" })}
            {field("email", "Email", email, setEmail, {
              type: "email",
              autoComplete: "username",
            })}
            {field("password", "Password", password, setPassword, {
              type: "password",
              autoComplete: joining ? "new-password" : "current-password",
              ...(joining ? { minLength: MINIMUM_PASSWORD_LENGTH } : {}),
            })}
            {joining && (
              <p className="-mt-2 text-xs text-muted-foreground">
                At least {MINIMUM_PASSWORD_LENGTH} characters. A few words together is easier to
                remember and harder to guess.
              </p>
            )}
            {failure !== null && (
              <p role="alert" className="text-sm text-destructive">
                {failure}
              </p>
            )}
            <Button type="submit" disabled={busy}>
              {joining
                ? busy
                  ? "Creating account…"
                  : "Create account"
                : busy
                  ? "Signing in…"
                  : "Sign in"}
            </Button>
            <button
              type="button"
              className="text-sm text-muted-foreground underline-offset-4 hover:underline"
              onClick={() => {
                setJoining(!joining);
                setFailure(null);
              }}
            >
              {joining
                ? "Already have an account? Sign in"
                : "Have an invitation? Create an account"}
            </button>
            {/* Last and quiet: it leads to an explanation, not to a form. */}
            {!joining && (
              <Link
                to={PATHS.resetPassword}
                className="text-center text-xs text-muted-foreground underline-offset-4 hover:underline"
              >
                Forgot your password?
              </Link>
            )}
          </form>
        </CardContent>
      </Card>
    </BrandPage>
  );
}
