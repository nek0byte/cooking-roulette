import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Page from "./page";

describe("Home page", () => {
  it("renders the heading and links to the roulette and recipes pages", () => {
    render(<Page />);

    expect(
      screen.getByRole("heading", { name: /cooking roulette/i }),
    ).toBeDefined();
    expect(
      screen.getByRole("link", { name: /get started/i }).getAttribute("href"),
    ).toBe("/roulette");
    expect(
      screen.getByRole("link", { name: /browse recipes/i }).getAttribute("href"),
    ).toBe("/recipes");
  });
});
