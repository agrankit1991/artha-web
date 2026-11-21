/** Tests for a scheduled job's state badge. */

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { JobState } from "./JobState";

describe("JobState", () => {
  it("says each state in words, never by colour alone", () => {
    for (const [state, word] of [
      ["failing", "Failing"],
      ["missed", "Missed slots"],
      ["running", "Running"],
      ["healthy", "Healthy"],
    ] as const) {
      const { unmount } = render(<JobState state={state} />);
      expect(screen.getByText(word)).toBeInTheDocument();
      unmount();
    }
  });

  it("draws a failing job in the error colour, not a fall's", () => {
    render(<JobState state="failing" />);

    const badge = screen.getByText("Failing");
    expect(badge).toHaveClass("text-destructive");
    expect(badge).not.toHaveClass("text-loss");
  });

  it("draws missed slots as worth a look, and the rest without alarm", () => {
    const { unmount } = render(<JobState state="missed" />);
    expect(screen.getByText("Missed slots")).toHaveClass("text-caution");
    unmount();

    render(
      <>
        <JobState state="running" />
        <JobState state="healthy" />
      </>,
    );
    for (const word of ["Running", "Healthy"]) {
      expect(screen.getByText(word)).not.toHaveClass("text-destructive");
      expect(screen.getByText(word)).not.toHaveClass("text-caution");
    }
  });
});
