/**
 * The owner making a password reset link for one person, and seeing it once.
 *
 * The platform sends no email, so nobody can reset their own password: the
 * owner makes a link here and passes it on, and the person chooses their own
 * password with it (the owner asked for a "forgot password" only if safe,
 * 2026-11-21). First the question, saying in plain words what the link does;
 * then the link, which the platform never shows again, since it keeps only
 * the code's fingerprint.
 *
 * The code lives in this dialog's state while it is open and nowhere else:
 * it is not stored, not logged, and gone when the dialog closes.
 */

import { useState } from "react";

import type { PasswordReset, PersonUse } from "@/api/client";
import { createPasswordReset } from "@/api/client";
import { Callout } from "@/components/Callout";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { CopyableLink } from "@/components/CopyableLink";
import { Dialog } from "@/components/Dialog";
import { Button } from "@/components/ui/button";
import { formatMomentInIndia } from "@/lib/format";
import { PATHS } from "@/lib/paths";

/**
 * How long a reset link stays valid, in hours. One figure, so what the
 * question promises is what the platform is asked for.
 */
const RESET_LINK_HOURS = 24;

interface ResetLinkDialogProps {
  /** Whose password the link resets. */
  person: PersonUse;
  /** Asked to close, at either step. Closing after the link is made loses it. */
  onClose: () => void;
}

/**
 * Ask before making the link, then show it.
 *
 * Mount it for the person chosen and unmount it on close: each mounting
 * starts at the question.
 *
 * @param props - The person, and how the dialog closes.
 * @returns The question, or once the platform has minted the code, the link.
 *   A refusal is shown under the question, which stays open.
 */
export function ResetLinkDialog({ person, onClose }: ResetLinkDialogProps): React.JSX.Element {
  const [reset, setReset] = useState<PasswordReset | null>(null);

  if (reset === null) {
    return (
      <ConfirmDialog
        open
        title={`Reset ${person.name}'s password?`}
        description={`This makes a one-time link, valid for ${String(RESET_LINK_HOURS)} hours, for you to pass on to them. They choose their own password with it, and are signed out everywhere else when they use it. Any earlier unused link for them stops working now.`}
        action="Make reset link"
        // Asked about for what follows from it, but nothing is deleted.
        destructive={false}
        onClose={onClose}
        onConfirm={async () => {
          setReset(await createPasswordReset(person.account_id, RESET_LINK_HOURS));
        }}
      />
    );
  }

  const url = `${window.location.origin}${PATHS.resetPassword}?code=${encodeURIComponent(reset.code)}`;
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Reset link for ${person.name}`}
      description={`For ${reset.email}. It works once, until ${formatMomentInIndia(reset.expires_at)}.`}
      actions={<Button onClick={onClose}>Done</Button>}
    >
      <CopyableLink url={url} label="Reset link" />
      <Callout tone="caution">
        Shown only now: once this closes the link cannot be shown again, and a new one has to be
        made. Pass it on privately, since anyone holding it can set this account&apos;s password.
      </Callout>
    </Dialog>
  );
}
