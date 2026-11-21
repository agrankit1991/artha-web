/**
 * A page that is all brand, for someone not yet inside the application.
 *
 * The logo, the name in its two colours and in Devanagari, one line on what
 * the site is and the theme on offer, over a soft wash of the logo's teal
 * and orange; the page's own card sits under them. Sign-in was the one such
 * page. Choosing a new password from a reset link is the second, and the
 * frame is here so the two cannot drift apart.
 */

// Tiro Devanagari Sanskrit, for the name in Devanagari: loaded with this
// frame alone, since nothing inside the application is set in it.
import "@fontsource/tiro-devanagari-sanskrit/devanagari-400.css";

import { ThemeMenu } from "@/components/ThemeMenu";

/**
 * Render the frame around a page's card.
 *
 * @param props - The card: a form, or a few words.
 * @returns The whole page, filling the window.
 */
export function BrandPage({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="relative flex min-h-svh flex-col bg-background">
      {/* A soft wash of the logo's two colours behind the page: the one
          place the brand is the whole of what a visitor sees. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,color-mix(in_oklab,var(--primary)_14%,transparent),transparent_55%),radial-gradient(ellipse_at_bottom_right,color-mix(in_oklab,var(--brand)_12%,transparent),transparent_55%)]"
      />
      <div className="relative flex justify-end p-4">
        <ThemeMenu />
      </div>
      <div className="relative flex flex-1 items-center justify-center px-6 pb-16">
        <div className="w-full max-w-sm space-y-8">
          <div className="flex flex-col items-center gap-3 text-center">
            {/* Decorative: the name below says whose it is. */}
            <img
              src="/brand/logo.svg"
              alt=""
              className="h-20 w-20 motion-safe:animate-surface-in"
            />
            <div>
              <h1 className="text-page font-bold tracking-tight">
                <span className="text-wordmark-artha">Artha</span>{" "}
                <span className="text-wordmark-science">Science</span>
              </h1>
              <p lang="hi" className="font-devanagari text-2xl leading-snug">
                <span className="text-wordmark-artha">अर्थ</span>{" "}
                <span className="text-wordmark-science">विज्ञान</span>
              </p>
            </div>
            <p className="text-sm text-muted-foreground">End-of-day research for Indian markets.</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
