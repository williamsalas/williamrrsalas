import { GROUP_COLORS } from "./board.ts";
import { regionById, searchRegions } from "./regions.ts";
import type { Region } from "./regions.ts";
import { parsePercent } from "./save.ts";
import type { Pick } from "./save.ts";
import { isBuilt } from "./worlds/index.ts";

interface Parts {
  chosen: HTMLElement;
  search: HTMLInputElement;
  results: HTMLElement;
  open: HTMLButtonElement;
}

export function groupColor(region: Region): string {
  return `#${GROUP_COLORS[region.group].toString(16).padStart(6, "0")}`;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text = "",
  className = "",
): HTMLElementTagNameMap[K] {
  const made = document.createElement(tag);
  made.textContent = text;
  if (className) made.className = className;
  return made;
}

/** The list where visitors put their regions together. */
export class Setup {
  private readonly parts: Parts;
  private picks: Pick[];
  private readonly onChange: (picks: Pick[]) => void;

  constructor(parts: Parts, picks: Pick[], onChange: (picks: Pick[]) => void) {
    this.parts = parts;
    this.picks = picks;
    this.onChange = onChange;
    parts.search.addEventListener("input", () => this.showResults());
    parts.search.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      // Only when there is no doubt about which one was meant
      const open = this.found().filter((region) => !this.has(region.id));
      if (parts.search.value.trim() && open.length > 0) this.add(open[0].id);
    });
    this.showChosen();
    this.showResults();
  }

  private has(id: string): boolean {
    return this.picks.some((pick) => pick.id === id);
  }

  private found(): Region[] {
    const query = this.parts.search.value;
    const found = searchRegions(query);
    // Names that start with the query come before ones that only contain it
    const start = query.trim().toLowerCase();
    const starts = (region: Region) =>
      region.name.toLowerCase().startsWith(start) ? 0 : 1;
    return start ? found.sort((a, b) => starts(a) - starts(b)) : found;
  }

  private add(id: string) {
    this.picks = [...this.picks, { id, percent: null }];
    this.parts.search.value = "";
    this.parts.search.focus();
    this.changed();
  }

  private remove(id: string) {
    this.picks = this.picks.filter((pick) => pick.id !== id);
    this.parts.search.focus();
    this.changed();
  }

  private changed() {
    this.onChange(this.picks);
    this.showChosen();
    this.showResults();
  }

  private showChosen() {
    const { chosen, open } = this.parts;
    open.disabled = this.picks.length === 0;
    if (this.picks.length === 0) {
      chosen.replaceChildren(
        element("li", "Nothing here yet. Search for a region below.", "empty"),
      );
      return;
    }
    chosen.replaceChildren(
      ...this.picks.map((pick) => {
        const region = regionById(pick.id)!;
        const item = element("li");
        item.style.setProperty("--group", groupColor(region));
        const percent = element("input");
        percent.inputMode = "decimal";
        percent.placeholder = "–";
        percent.maxLength = 6;
        percent.value = pick.percent === null ? "" : String(pick.percent);
        percent.setAttribute("aria-label", `Percentage of ${region.name}`);
        percent.addEventListener("change", () => {
          const value = parsePercent(percent.value);
          percent.value = value === null ? "" : String(value);
          this.picks = this.picks.map((other) =>
            other.id === pick.id ? { ...other, percent: value } : other,
          );
          this.onChange(this.picks);
        });
        const amount = element("label", "", "percent");
        amount.append(percent, "%");
        const remove = element("button", "×", "remove");
        remove.type = "button";
        remove.setAttribute("aria-label", `Remove ${region.name}`);
        remove.addEventListener("click", () => this.remove(pick.id));
        item.append(element("span", region.name, "name"), amount, remove);
        return item;
      }),
    );
  }

  private showResults() {
    const { results } = this.parts;
    const found = this.found();
    if (found.length === 0) {
      results.replaceChildren(
        element(
          "p",
          "No region with that name. Try a country, or part of the name.",
          "empty",
        ),
      );
      return;
    }
    const searching = this.parts.search.value.trim() !== "";
    const rows: HTMLElement[] = [];
    let group = "";
    for (const region of found) {
      if (!searching && region.group !== group) {
        group = region.group;
        const title = element("h3", group);
        title.style.setProperty("--group", groupColor(region));
        rows.push(title);
      }
      const button = element("button", region.name, "result");
      button.type = "button";
      button.disabled = this.has(region.id);
      button.style.setProperty("--group", groupColor(region));
      if (isBuilt(region.id)) button.append(element("small", "finished"));
      button.addEventListener("click", () => this.add(region.id));
      rows.push(button);
    }
    const scroll = results.scrollTop;
    results.replaceChildren(...rows);
    results.scrollTop = searching ? 0 : scroll;
  }
}
