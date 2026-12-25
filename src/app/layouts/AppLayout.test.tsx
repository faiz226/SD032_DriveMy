import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import { AppLayout } from "./AppLayout";
import { useUIStore } from "@/stores/uiStore";
import { useAuthStore } from "@/stores/authStore";

describe("AppLayout DriveMy Home logo link", () => {
  beforeEach(() => {
    useUIStore.setState({ activeSession: false, examMode: false, sidebarCollapsed: false });
    useAuthStore.setState({
      user: { id: "u1", email: "learner@example.com", user_metadata: { full_name: "Aisyah" } } as never,
      isAuthenticated: true,
      isDevBypass: false,
      isLoading: false,
    });
  });

  const renderShell = (initial = "/theory") =>
    render(
      <MemoryRouter initialEntries={[initial]}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<h1>Home page</h1>} />
            <Route path="/theory" element={<h1>Theory page</h1>} />
            <Route path="/simulations/:id" element={<h1>Simulator page</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

  it("hides navigation chrome on simulator routes so it never overlaps the 3D scene", () => {
    renderShell("/simulations/hill-start");
    expect(screen.getByRole("heading", { level: 1, name: "Simulator page" })).toBeInTheDocument();
    expect(screen.queryByRole("banner")).toBeNull();
    expect(screen.queryByRole("navigation", { name: "Main navigation" })).toBeNull();
    expect(screen.queryByRole("navigation", { name: "Mobile navigation" })).toBeNull();
  });

  it("exposes DriveMy logo lockups as accessible Home links and routes Home from sub-pages", () => {
    renderShell("/theory");
    const logoLinks = screen.getAllByRole("link", { name: /DriveMy/i });
    expect(logoLinks.length).toBeGreaterThan(0);
    expect(logoLinks[0]).toHaveAttribute("href", "/");

    fireEvent.click(logoLinks[0]);
    expect(screen.getByRole("heading", { level: 1, name: "Home page" })).toBeInTheDocument();
  });

  it("asks for confirmation when clicking the DriveMy logo during an active session", () => {
    useUIStore.setState({ activeSession: true });
    renderShell("/theory");

    const header = screen.getByRole("banner");
    const headerLogo = header.querySelector('a[href="/"]');
    expect(headerLogo).not.toBeNull();
    fireEvent.click(headerLogo!);

    expect(screen.getByRole("heading", { name: /Leave current session/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Stay" }));
    expect(screen.getByRole("heading", { level: 1, name: "Theory page" })).toBeInTheDocument();

    fireEvent.click(headerLogo!);
    fireEvent.click(screen.getByRole("button", { name: "Go Home" }));
    expect(screen.getByRole("heading", { level: 1, name: "Home page" })).toBeInTheDocument();
  });
});
