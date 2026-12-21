import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import App from "../App.tsx";

function open(path: string) {
  window.history.replaceState(null, "", path);
  vi.stubGlobal("fetch", () => Promise.reject(new Error("offline")));
  render(<App />);
}

describe("App", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("shows the bio and recent activity on /about", async () => {
    open("/about");
    expect(await screen.findByText("recent activity")).toBeInTheDocument();
    expect(document.title).toBe("about william salas");
  });

  it("moves between its own pages without loading them", async () => {
    open("/btc");
    expect(document.title).toBe("BTC Visualizer");
    fireEvent.click(screen.getByLabelText("Menu"));
    fireEvent.click(screen.getByText("About"));
    expect(window.location.pathname).toBe("/about");
    expect(await screen.findByText("recent activity")).toBeInTheDocument();
  });

  it("leaves the app for the homepage", () => {
    open("/about");
    fireEvent.click(screen.getByLabelText("Menu"));
    const home = screen.getByText("Home");
    expect(home).toHaveAttribute("href", "/");
    // The browser has to follow this link, so the app may not stop it
    let stopped = true;
    window.addEventListener(
      "click",
      (e) => {
        stopped = e.defaultPrevented;
        e.preventDefault();
      },
      { once: true },
    );
    fireEvent.click(home);
    expect(stopped).toBe(false);
  });
});
