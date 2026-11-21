/**
 * A yes-or-no question before something that cannot be taken back.
 *
 * Nearly always a deletion, so the action is drawn in the destructive
 * colour unless the caller says it destroys nothing.
 *
 * The action is awaited inside the dialog, so a refusal from the platform
 * is shown where it was asked rather than lost after the dialog closes.
 */

import { useState } from "react";

import { Dialog } from "@/components/Dialog";
import { Button } from "@/components/ui/button";
import { sentence } from "@/lib/format";

/**
 * Ask before something is done that cannot be taken back.
 *
 * @param props - What is asked, the action's name, and what it does.
 * @returns The dialog; it stays open showing why when the action fails.
 */
export function ConfirmDialog({
  open,
  title,
  description,
  action,
  onClose,
  onConfirm,
  focusAction = false,
  destructive = true,
}: {
  open: boolean;
  title: string;
  description: string;
  action: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  /**
   * Focus the action rather than Cancel, so Enter does it: for a removal
   * asked for by a key, where the key already said what was meant.
   */
  focusAction?: boolean;
  /**
   * Whether the action destroys something, and so is drawn in the error
   * colour. True unless said. False for a step that is asked about because
   * it has consequences but deletes nothing, such as making a reset link:
   * red there would say something is being lost.
   */
  destructive?: boolean;
}): React.JSX.Element {
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      actions={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={busy}
            {...(focusAction ? { "data-autofocus": "" } : {})}
            onClick={() => {
              setBusy(true);
              setProblem(null);
              onConfirm()
                .catch((error: unknown) => {
                  setProblem(error instanceof Error ? error.message : "Could not do that");
                })
                .finally(() => {
                  setBusy(false);
                });
            }}
          >
            {action}
          </Button>
        </>
      }
    >
      {problem !== null && <p className="text-sm text-destructive">{sentence(problem)}</p>}
    </Dialog>
  );
}
