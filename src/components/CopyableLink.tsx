/**
 * A link to pass on to somebody, with a button that copies it.
 *
 * An invitation and a password reset are both a link the owner is shown
 * once and hands to one person. This is the box such a link sits in: the
 * address, a Copy button that says when it has copied, and what to do when
 * the browser refuses the clipboard.
 */

import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

interface CopyableLinkProps {
  /** The whole address, as it is to be pasted. */
  url: string;
  /** What the link is, for a reader who cannot see the box: "Invitation link". */
  label: string;
}

/**
 * Render the link and its Copy button.
 *
 * The component keeps whether it has copied, so give a new link a new `key`
 * for it to start afresh.
 *
 * @param props - The address and what it is called.
 * @returns The box, with the refusal under it when the clipboard was refused.
 */
export function CopyableLink({ url, label }: CopyableLinkProps): React.JSX.Element {
  const [copied, setCopied] = useState(false);
  const [refused, setRefused] = useState(false);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setRefused(false);
    } catch {
      // No clipboard on a page served without HTTPS, or refused outright.
      setRefused(true);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <code
          // One click selects the whole of it, for copying by hand when the
          // clipboard is refused; the address is longer than the box shows.
          className="min-w-0 flex-1 select-all truncate rounded bg-muted px-2 py-1.5 text-xs"
          aria-label={label}
        >
          {url}
        </code>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            void copy();
          }}
        >
          {copied ? (
            <Check aria-hidden="true" className="mr-1.5 h-4 w-4" />
          ) : (
            <Copy aria-hidden="true" className="mr-1.5 h-4 w-4" />
          )}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      {refused && (
        <p role="alert" className="text-sm text-destructive">
          The browser refused the clipboard; select the link and copy it.
        </p>
      )}
    </div>
  );
}
