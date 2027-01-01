import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import {
  act,
  render,
  screen,
  cleanup,
  fireEvent,
  waitFor,
  within,
} from "@testing-library/react";
import { BtcPage } from "../BtcPage.tsx";

vi.mock("../../../hooks/useBtcPrices.ts", () => {
  const prices = {
    btc: 72_508.44,
    fbtc: 63.68,
    ibit: 41.45,
    gbtc: 56.975,
    btcPerShare: { fbtc: 0.00088, ibit: 0.00057, gbtc: 0.00079 },
    ts: "2025-01-01T00:00:00Z",
    source: "default" as const,
  };
  return { useBtcPrices: () => ({ prices, loading: false }) };
});

beforeEach(() => {
  localStorage.clear();
  HTMLDialogElement.prototype.showModal =
    HTMLDialogElement.prototype.showModal ||
    vi.fn(function (this: HTMLDialogElement) {
      this.setAttribute("open", "");
    });
  HTMLDialogElement.prototype.close =
    HTMLDialogElement.prototype.close ||
    vi.fn(function (this: HTMLDialogElement) {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    });
  window.matchMedia =
    window.matchMedia || vi.fn(() => ({ matches: false }) as MediaQueryList);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const SAVED_BTC = "btc-holdings-btc";
const SAVED_FBTC = "btc-holdings-fbtc-shares";

function type(label: string, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

/** Saves something like another tab would */
function saveInOtherTab(key: string, entries: unknown[]) {
  localStorage.setItem(key, JSON.stringify(entries));
  window.dispatchEvent(new StorageEvent("storage", { key }));
}

function savedIn(key: string) {
  return JSON.parse(localStorage.getItem(key) ?? "null");
}

describe("BtcPage", () => {
  it("renders the heading", () => {
    render(<BtcPage />);
    expect(screen.getByText("BTC Holdings Visualizer")).toBeInTheDocument();
  });

  it("renders BTC and FBTC input groups", () => {
    render(<BtcPage />);
    expect(screen.getByText("BTC Holdings")).toBeInTheDocument();
    expect(screen.getByText("FBTC Holdings")).toBeInTheDocument();
  });

  it("renders 4 fund selector buttons", () => {
    const { container } = render(<BtcPage />);
    const selector = within(
      container.querySelector(".fund-selector")! as HTMLElement,
    );
    expect(selector.getByRole("button", { name: "BTC" })).toBeInTheDocument();
    expect(selector.getByRole("button", { name: "FBTC" })).toBeInTheDocument();
    expect(selector.getByRole("button", { name: "IBIT" })).toBeInTheDocument();
    expect(selector.getByRole("button", { name: "GBTC" })).toBeInTheDocument();
  });

  it("toggling IBIT shows its input group", () => {
    const { container } = render(<BtcPage />);
    const selector = within(
      container.querySelector(".fund-selector")! as HTMLElement,
    );
    expect(screen.queryByText("IBIT Holdings")).not.toBeInTheDocument();
    fireEvent.click(selector.getByRole("button", { name: "IBIT" }));
    expect(screen.getByText("IBIT Holdings")).toBeInTheDocument();
  });

  it("toggling off a fund hides its input group", () => {
    const { container } = render(<BtcPage />);
    const selector = within(
      container.querySelector(".fund-selector")! as HTMLElement,
    );
    expect(screen.getByText("FBTC Holdings")).toBeInTheDocument();
    fireEvent.click(selector.getByRole("button", { name: "FBTC" }));
    expect(screen.queryByText("FBTC Holdings")).not.toBeInTheDocument();
  });

  it("cannot deselect all funds - defaults back to BTC", () => {
    const { container } = render(<BtcPage />);
    const selector = within(
      container.querySelector(".fund-selector")! as HTMLElement,
    );
    fireEvent.click(selector.getByRole("button", { name: "FBTC" }));
    fireEvent.click(selector.getByRole("button", { name: "BTC" }));
    expect(screen.getByText("BTC Holdings")).toBeInTheDocument();
  });

  it("shows total holdings as zero initially", () => {
    render(<BtcPage />);
    expect(screen.getByTestId("total-btc")).toHaveTextContent("0.00000000");
    expect(screen.getByTestId("current-value")).toHaveTextContent("$0.00");
  });

  it("updates total when BTC amount is entered", () => {
    render(<BtcPage />);
    const btcInput = screen.getByLabelText("BTC amount 1");
    fireEvent.change(btcInput, { target: { value: "1" } });
    expect(screen.getByTestId("total-btc")).toHaveTextContent("1.00000000");
  });

  it("renders the what-if table with price points", () => {
    render(<BtcPage />);
    expect(screen.getByText("$100,000.00")).toBeInTheDocument();
    expect(screen.getByText("$200,000.00")).toBeInTheDocument();
    expect(screen.getByText("$500,000.00")).toBeInTheDocument();
    expect(screen.getByText("$1,000,000.00")).toBeInTheDocument();
  });

  it("persists BTC entries to localStorage as FundEntry array", () => {
    render(<BtcPage />);
    const btcInput = screen.getByLabelText("BTC amount 1");
    fireEvent.change(btcInput, { target: { value: "2.5" } });
    expect(localStorage.getItem("btc-holdings-btc")).toBe('[{"amount":"2.5"}]');
  });

  it("loads BTC entries from localStorage (JSON array)", () => {
    localStorage.setItem("btc-holdings-btc", '["3.14","1.5"]');
    render(<BtcPage />);
    const inputs = screen.getAllByLabelText(/^BTC amount \d+$/);
    expect(inputs).toHaveLength(2);
    expect((inputs[0] as HTMLInputElement).value).toBe("3.14");
    expect((inputs[1] as HTMLInputElement).value).toBe("1.5");
  });

  it("migrates legacy single-value localStorage to array", () => {
    localStorage.setItem("btc-holdings-btc", "3.14");
    render(<BtcPage />);
    const btcInput = screen.getByLabelText("BTC amount 1") as HTMLInputElement;
    expect(btcInput.value).toBe("3.14");
  });

  it("updates what-if values when custom price is entered", () => {
    render(<BtcPage />);
    const btcInput = screen.getByLabelText("BTC amount 1");
    fireEvent.change(btcInput, { target: { value: "1" } });
    const customInput = screen.getByLabelText("Custom BTC price");
    fireEvent.change(customInput, { target: { value: "150000" } });
    expect(screen.getByText("$150,000.00")).toBeInTheDocument();
  });

  it("opens the add dialog", () => {
    render(<BtcPage />);
    fireEvent.click(screen.getByText("Add BTC"));
    expect(screen.getByText("Add BTC Entry")).toBeInTheDocument();
  });

  it("adds entry via dialog in native mode", () => {
    render(<BtcPage />);
    fireEvent.click(screen.getByText("Add BTC"));
    const amountInput = screen.getByLabelText("BTC amount");
    expect(amountInput).toHaveFocus();
    fireEvent.change(amountInput, { target: { value: "1.5" } });
    fireEvent.submit(amountInput);
    expect(screen.queryByText("Add BTC Entry")).not.toBeInTheDocument();
    // It takes the place of the blank row
    const inputs = screen.getAllByLabelText(/^BTC amount \d+$/);
    expect(inputs).toHaveLength(1);
    expect((inputs[0] as HTMLInputElement).value).toBe("1.5");
  });

  it("adds entry via dialog in USD mode with its buy price", () => {
    render(<BtcPage />);
    fireEvent.click(screen.getByText("Add BTC"));
    fireEvent.click(screen.getByText("USD"));
    const amountInput = screen.getByLabelText("USD amount for BTC");
    fireEvent.change(amountInput, { target: { value: "72508.44" } });
    fireEvent.click(screen.getByText("Add"));
    expect(screen.getByLabelText("BTC amount 1")).toHaveValue("1");
    expect(screen.getByLabelText("Buy price for BTC entry 1")).toHaveValue(
      "72508.44",
    );
  });

  it("cancel dismisses dialog without adding", () => {
    render(<BtcPage />);
    fireEvent.click(screen.getByText("Add BTC"));
    expect(screen.getByText("Add BTC Entry")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.queryByText("Add BTC Entry")).not.toBeInTheDocument();
    expect(screen.getAllByLabelText(/^BTC amount \d+$/)).toHaveLength(1);
  });

  it("removes a BTC entry when x is clicked", () => {
    localStorage.setItem("btc-holdings-btc", '["1","2"]');
    render(<BtcPage />);
    const removeButton = screen.getByLabelText("Remove BTC entry 1");
    fireEvent.click(removeButton);
    const inputs = screen.getAllByLabelText(/^BTC amount \d+$/);
    expect(inputs).toHaveLength(1);
    expect((inputs[0] as HTMLInputElement).value).toBe("2");
  });

  it("sums multiple BTC entries in total", () => {
    localStorage.setItem("btc-holdings-btc", '["1","2.5"]');
    render(<BtcPage />);
    expect(screen.getByTestId("total-btc")).toHaveTextContent("3.50000000");
  });

  it("clears value instead of removing when only one entry", () => {
    localStorage.setItem("btc-holdings-btc", '["2.5"]');
    render(<BtcPage />);
    const removeButton = screen.getByLabelText("Remove BTC entry 1");
    fireEvent.click(removeButton);
    const input = screen.getByLabelText("BTC amount 1") as HTMLInputElement;
    expect(input.value).toBe("");
  });

  it("does not persist empty or zero entries to localStorage", () => {
    render(<BtcPage />);
    const btcInput = screen.getByLabelText("BTC amount 1");
    fireEvent.change(btcInput, { target: { value: "0" } });
    expect(localStorage.getItem("btc-holdings-btc")).toBeNull();
    fireEvent.change(btcInput, { target: { value: "" } });
    expect(localStorage.getItem("btc-holdings-btc")).toBeNull();
  });

  it("only persists non-empty non-zero entries", () => {
    localStorage.setItem("btc-holdings-btc", '["1","2"]');
    render(<BtcPage />);
    const inputs = screen.getAllByLabelText(/^BTC amount \d+$/);
    fireEvent.change(inputs[0], { target: { value: "0" } });
    expect(localStorage.getItem("btc-holdings-btc")).toBe('[{"amount":"2"}]');
  });

  it("shows price source attribution", () => {
    render(<BtcPage />);
    expect(
      screen.getByText(/Pricing information accurate as of/),
    ).toBeInTheDocument();
  });

  it("renders total banner with USD and BTC values", () => {
    localStorage.setItem("btc-holdings-btc", '["1"]');
    render(<BtcPage />);
    const banner = screen.getByTestId("total-banner");
    expect(banner).toHaveTextContent("$72,508.44");
    expect(banner).toHaveTextContent("1 bitcoin");
    type("BTC amount 1", "0.0375");
    expect(banner).toHaveTextContent("0.0375 bitcoin");
  });

  it("offers to merge only with 2 or more entries", () => {
    localStorage.setItem(SAVED_BTC, '["1","2"]');
    render(<BtcPage />);
    expect(screen.getByLabelText("Merge BTC entries")).toBeInTheDocument();
    expect(screen.queryByLabelText("Merge FBTC entries")).toBeNull();
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("merges only the picked entries", () => {
    localStorage.setItem(SAVED_BTC, '["1","2","3"]');
    render(<BtcPage />);
    fireEvent.click(screen.getByLabelText("Merge BTC entries"));
    fireEvent.click(screen.getByLabelText("Select BTC entry 1"));
    expect(screen.getByText("Pick 2 or more")).toBeDisabled();
    fireEvent.click(screen.getByLabelText("Select BTC entry 3"));
    fireEvent.click(screen.getByText("Merge 2 entries"));
    expect(savedIn(SAVED_BTC)).toEqual([{ amount: "4" }, { amount: "2" }]);
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("cancels merging without changing anything", () => {
    localStorage.setItem(SAVED_BTC, '["1","2"]');
    render(<BtcPage />);
    fireEvent.click(screen.getByLabelText("Merge BTC entries"));
    fireEvent.click(screen.getByLabelText("Select BTC entry 1"));
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(savedIn(SAVED_BTC)).toEqual(["1", "2"]);
  });

  it("reads a decimal comma, and shows the number after typing", () => {
    render(<BtcPage />);
    const input = screen.getByLabelText("BTC amount 1");
    type("BTC amount 1", "0,5");
    expect(input).toHaveValue("0,5");
    expect(screen.getByText("Counts as 0.5.")).toBeInTheDocument();
    expect(savedIn(SAVED_BTC)).toEqual([{ amount: "0.5" }]);
    fireEvent.blur(input);
    expect(input).toHaveValue("0.5");
    expect(screen.queryByText(/Counts as/)).not.toBeInTheDocument();
  });

  it("says how it read a comma that could mean two things", () => {
    render(<BtcPage />);
    type("FBTC shares 1", "1,234");
    expect(
      screen.getByText("Counts as 1234. For a decimal, type 1.234."),
    ).toBeInTheDocument();
    expect(savedIn(SAVED_FBTC)).toEqual([{ amount: "1234" }]);
  });

  it("saves a buy price with an amount in BTC, but only a typed one", () => {
    render(<BtcPage />);
    fireEvent.click(screen.getByText("Add BTC"));
    type("BTC amount", "1");
    fireEvent.click(screen.getByText("Add"));
    fireEvent.click(screen.getByText("Add BTC"));
    type("BTC amount", "2");
    type("Buy price per BTC", "30.000,50");
    fireEvent.click(screen.getByText("Add"));
    expect(savedIn(SAVED_BTC)).toEqual([
      { amount: "1" },
      { amount: "2", buyPrice: 30000.5 },
    ]);
  });

  it("changes a buy price, also by clearing it first", () => {
    localStorage.setItem(SAVED_BTC, '[{"amount":"1","buyPrice":30000}]');
    render(<BtcPage />);
    const price = screen.getByLabelText("Buy price for BTC entry 1");
    fireEvent.focus(price);
    type("Buy price for BTC entry 1", "");
    expect(savedIn(SAVED_BTC)).toEqual([{ amount: "1" }]);
    expect(price).toBeInTheDocument();
    type("Buy price for BTC entry 1", "0");
    expect(price).toHaveValue("0");
    type("Buy price for BTC entry 1", "42000");
    expect(savedIn(SAVED_BTC)).toEqual([{ amount: "1", buyPrice: 42000 }]);
  });

  it("closes the price and note when they are left empty", () => {
    render(<BtcPage />);
    fireEvent.click(screen.getByLabelText("Price and note for BTC entry 1"));
    const note = screen.getByLabelText("Note for BTC entry 1");
    expect(note).toHaveFocus();
    fireEvent.blur(note, {
      relatedTarget: screen.getByLabelText("Buy price for BTC entry 1"),
    });
    expect(note).toBeInTheDocument();
    fireEvent.blur(note);
    expect(note).not.toBeInTheDocument();
  });

  it("saves only the fund that changed", () => {
    render(<BtcPage />);
    // Without the storage event, like in a tab that was frozen
    localStorage.setItem(SAVED_BTC, '[{"amount":"5"}]');
    type("FBTC shares 1", "10");
    expect(savedIn(SAVED_FBTC)).toEqual([{ amount: "10" }]);
    expect(savedIn(SAVED_BTC)).toEqual([{ amount: "5" }]);
  });

  it("shows what other tabs saved, and keeps it", () => {
    render(<BtcPage />);
    act(() => saveInOtherTab(SAVED_BTC, [{ amount: "5" }]));
    expect(screen.getByLabelText("BTC amount 1")).toHaveValue("5");
    fireEvent.click(screen.getByText("Add BTC"));
    type("BTC amount", "2");
    fireEvent.click(screen.getByText("Add"));
    expect(savedIn(SAVED_BTC)).toEqual([{ amount: "5" }, { amount: "2" }]);
  });

  it("catches up with other tabs when it becomes visible", () => {
    render(<BtcPage />);
    localStorage.setItem(SAVED_BTC, '[{"amount":"5"}]');
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    expect(screen.getByLabelText("BTC amount 1")).toHaveValue("5");
  });

  it("works without storage and says that nothing is saved", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });
    render(<BtcPage />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    type("BTC amount 1", "1");
    expect(screen.getByTestId("total-btc")).toHaveTextContent("1.00000000");
    expect(screen.getByRole("alert")).toHaveTextContent("isn't saving");
  });

  it("keeps the note while the amount is being replaced", () => {
    const entry = { amount: "1", buyPrice: 30000, description: "Coinbase" };
    localStorage.setItem(SAVED_BTC, JSON.stringify([entry]));
    render(<BtcPage />);
    type("BTC amount 1", "");
    expect(savedIn(SAVED_BTC)).toEqual([{ ...entry, amount: "" }]);
  });

  it("removes the note and buy price with the only entry, and undoes it", () => {
    const entry = { amount: "1", buyPrice: 30000, description: "Coinbase" };
    localStorage.setItem(SAVED_BTC, JSON.stringify([entry]));
    render(<BtcPage />);
    fireEvent.click(screen.getByLabelText("Remove BTC entry 1"));
    expect(savedIn(SAVED_BTC)).toBeNull();
    fireEvent.click(screen.getByText("Undo"));
    expect(savedIn(SAVED_BTC)).toEqual([entry]);
    expect(screen.queryByText("Undo")).not.toBeInTheDocument();
  });

  it("doesn't offer to undo removing a blank row", () => {
    render(<BtcPage />);
    fireEvent.click(screen.getByLabelText("Remove BTC entry 1"));
    expect(screen.queryByText("Undo")).not.toBeInTheDocument();
  });

  it("undoes a merge", () => {
    localStorage.setItem(SAVED_BTC, '["1","2"]');
    render(<BtcPage />);
    fireEvent.click(screen.getByLabelText("Merge BTC entries"));
    fireEvent.click(screen.getByLabelText("Select BTC entry 1"));
    fireEvent.click(screen.getByLabelText("Select BTC entry 2"));
    fireEvent.click(screen.getByText("Merge 2 entries"));
    expect(savedIn(SAVED_BTC)).toEqual([{ amount: "3" }]);
    fireEvent.click(screen.getByText("Undo"));
    expect(savedIn(SAVED_BTC)).toEqual([{ amount: "1" }, { amount: "2" }]);
  });

  it("says which funds the total leaves out", () => {
    localStorage.setItem("btc-holdings-gbtc-shares", '["1000"]');
    render(<BtcPage />);
    expect(screen.getByTestId("total-banner")).toHaveTextContent(
      "Not counting GBTC, which is turned off below",
    );
  });

  it("hides and shows the price and note", () => {
    localStorage.setItem(SAVED_BTC, '[{"amount":"1","description":"x"}]');
    render(<BtcPage />);
    fireEvent.click(screen.getByLabelText("Price and note for BTC entry 1"));
    expect(
      screen.queryByLabelText("Note for BTC entry 1"),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText("Price and note for BTC entry 1"));
    expect(screen.getByLabelText("Note for BTC entry 1")).toHaveValue("x");
  });

  it("restores a backup, and undoes it", async () => {
    localStorage.setItem(SAVED_BTC, '["1"]');
    render(<BtcPage />);
    const pick = (text: string) =>
      fireEvent.change(screen.getByLabelText("Backup file"), {
        target: { files: [new File([text], "backup.json")] },
      });

    pick('{"hello":1}');
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "isn't a backup",
    );
    expect(savedIn(SAVED_BTC)).toEqual(["1"]);

    pick('{"version":1,"holdings":{"FBTC":[{"amount":"7"}]}}');
    await screen.findByText("Undo");
    // It saves in an effect, which can run after the button shows
    await waitFor(() => expect(savedIn(SAVED_BTC)).toBeNull());
    expect(savedIn(SAVED_FBTC)).toEqual([{ amount: "7" }]);

    fireEvent.click(screen.getByText("Undo"));
    expect(savedIn(SAVED_BTC)).toEqual([{ amount: "1" }]);
    expect(savedIn(SAVED_FBTC)).toBeNull();
  });

  it("keeps retirement accounts out of the total, in a tally of their own", () => {
    localStorage.setItem(SAVED_BTC, '["0.5","0.25"]');
    render(<BtcPage />);
    expect(screen.queryByTestId("retirement-banner")).not.toBeInTheDocument();
    fireEvent.click(
      screen.getByLabelText("BTC entry 2 is in a retirement account"),
    );
    expect(savedIn(SAVED_BTC)).toEqual([
      { amount: "0.5" },
      { amount: "0.25", retirement: true },
    ]);
    expect(screen.getByTestId("headline-total")).toHaveTextContent(
      "0.5 bitcoin",
    );
    expect(screen.getByTestId("retirement-banner")).toHaveTextContent(
      "0.25 bitcoin$18,127.11",
    );
    expect(
      screen.getAllByText("$100,000.00")[0].closest("tr"),
    ).toHaveTextContent("$100,000.00$50,000.00$25,000.00");
    expect(screen.getByTestId("outside-retirement-btc")).toHaveTextContent(
      "0.50000000",
    );
    expect(screen.getByTestId("retirement-btc")).toHaveTextContent(
      "0.25000000",
    );
    expect(screen.getByTestId("total-btc")).toHaveTextContent("0.75000000");
  });

  it("adds retirement to the total when asked, and remembers it", () => {
    localStorage.setItem(
      SAVED_BTC,
      '[{"amount":"0.5"},{"amount":"0.25","retirement":true}]',
    );
    render(<BtcPage />);
    fireEvent.click(screen.getByText("Add retirement to total"));
    cleanup();
    render(<BtcPage />);
    expect(screen.getByTestId("headline-total")).toHaveTextContent(
      "0.75 bitcoin",
    );
    expect(screen.queryByTestId("retirement-banner")).not.toBeInTheDocument();
    expect(screen.getByText("$75,000.00")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Show retirement separately"));
    expect(screen.getByTestId("headline-total")).toHaveTextContent(
      "0.5 bitcoin",
    );
  });

  it("has one total when everything is in retirement accounts", () => {
    localStorage.setItem(SAVED_BTC, '[{"amount":"0.5","retirement":true}]');
    render(<BtcPage />);
    expect(screen.getByTestId("headline-total")).toHaveTextContent(
      "Retirement0.5 bitcoin",
    );
    expect(screen.queryByTestId("retirement-banner")).not.toBeInTheDocument();
    expect(screen.queryByText("Add retirement to total")).toBeNull();
    expect(screen.getByText("$50,000.00")).toBeInTheDocument();
  });

  it("adds an entry in a retirement account", () => {
    render(<BtcPage />);
    fireEvent.click(screen.getByText("Add FBTC"));
    type("FBTC amount", "10");
    fireEvent.click(screen.getByLabelText("In a retirement account"));
    fireEvent.click(screen.getByText("Add"));
    expect(savedIn(SAVED_FBTC)).toEqual([{ amount: "10", retirement: true }]);
  });

  it("doesn't merge entries in and outside retirement accounts", () => {
    localStorage.setItem(
      SAVED_BTC,
      '[{"amount":"1"},{"amount":"2","retirement":true},{"amount":"3","retirement":true}]',
    );
    render(<BtcPage />);
    fireEvent.click(screen.getByLabelText("Merge BTC entries"));
    fireEvent.click(screen.getByLabelText("Select BTC entry 1"));
    fireEvent.click(screen.getByLabelText("Select BTC entry 2"));
    expect(screen.getByText("Can't mix in retirement")).toBeDisabled();
    fireEvent.click(screen.getByLabelText("Select BTC entry 1"));
    fireEvent.click(screen.getByLabelText("Select BTC entry 3"));
    fireEvent.click(screen.getByText("Merge 2 entries"));
    expect(savedIn(SAVED_BTC)).toEqual([
      { amount: "5", retirement: true },
      { amount: "1" },
    ]);
  });
});
