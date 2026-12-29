import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SiteFooter } from "@/components/layout/site-footer";

vi.mock("@/lib/locations/helpers", () => ({
  loadLocationTree: async () => [],
  flattenCities: () => [],
}));

describe("SiteFooter", () => {
  it("credits PryonSolutions with a link that opens in a new tab", async () => {
    render(await SiteFooter());

    const link = screen.getByRole("link", { name: "PryonSolutions" });
    expect(link).toHaveAttribute("href", "https://pryonsolution.com/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.parentElement).toHaveTextContent("Made by PryonSolutions");
  });
});
