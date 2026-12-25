import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RpkRsmPage } from "./RpkRsmPage";
import { useAuthStore } from "@/stores/authStore";

vi.mock("@/hooks/useProgress", () => ({
  useTheoryProgressRows: () => ({ data: [], isPending: false, isError: false, refetch: vi.fn() }),
  useUpdateTheoryProgress: () => ({
    mutate: vi.fn(),
    reset: vi.fn(),
    isPending: false,
    isSuccess: false,
    isError: false,
    variables: undefined,
  }),
}));

describe("RpkRsmPage", () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({
      user: { id: "u1", email: "test@example.com" } as never,
      isAuthenticated: true,
      isDevBypass: false,
      isLoading: false,
    });
  });

  const renderPage = (initial = "/rpk-rsm") => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={[initial]}>
          <RpkRsmPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );
  };

  it("renders RPK and RSM topic buttons that are actionable and switch panels", () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "RPK / RSM" })).toBeInTheDocument();

    const engineBtn = screen.getByRole("button", { name: "Engine bay" });
    fireEvent.click(engineBtn);
    expect(engineBtn).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("heading", { level: 2, name: "Engine bay" })).toBeInTheDocument();

    const postureBtn = screen.getByRole("button", { name: "Get in and sit right" });
    fireEvent.click(postureBtn);
    expect(postureBtn).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("button", { name: /Hide posture guide/i })).toBeInTheDocument();
  });

  it("allows toggling step checkboxes and photo compact/expand control cleanly", () => {
    renderPage("/rpk-rsm?topic=rsm-position");
    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes.length).toBeGreaterThan(0);

    fireEvent.click(checkboxes[0]);
    expect(checkboxes[0]).toBeChecked();

    const expandBtn = screen.getByRole("button", { name: "Expand" });
    fireEvent.click(expandBtn);
    expect(screen.getByRole("button", { name: "Compact" })).toBeInTheDocument();
  });
});
