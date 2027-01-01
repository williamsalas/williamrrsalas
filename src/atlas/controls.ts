export interface Steer {
  ahead: number;
  aside: number;
  run: boolean;
  jump: boolean;
}

interface Handlers {
  look(dx: number, dy: number): void;
  zoom(factor: number): void;
  tap(x: number, y: number, touch: boolean): void;
  hover(x: number, y: number): void;
  /** Whether the left half of a touch screen steers. */
  steers(): boolean;
}

const KEYS: Record<string, "up" | "down" | "left" | "right" | "run"> = {
  KeyW: "up",
  ArrowUp: "up",
  KeyS: "down",
  ArrowDown: "down",
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  ShiftLeft: "run",
  ShiftRight: "run",
};
const STICK = 52;

/** Turns keys, the mouse and touches into where the visitor wants to go. */
export class Controls {
  private held = new Set<string>();
  private jumping = false;
  private stick: { id: number; x: number; y: number } | null = null;
  private push = { x: 0, y: 0 };
  private pointers = new Map<number, { x: number; y: number }>();
  private moved = 0;
  private readonly stickView: HTMLElement;

  constructor(
    canvas: HTMLCanvasElement,
    stickView: HTMLElement,
    jumpButton: HTMLElement,
    handlers: Handlers,
  ) {
    this.stickView = stickView;
    window.addEventListener("keydown", (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (!handlers.steers() || isField(event.target)) return;
      const onButton =
        event.target instanceof HTMLElement &&
        event.target.closest("button, a") !== null;
      if (event.code === "Space" && !onButton) {
        event.preventDefault();
        if (!event.repeat) this.jumping = true;
      }
      const key = KEYS[event.code];
      if (!key) return;
      if (event.code.startsWith("Arrow")) event.preventDefault();
      this.held.add(event.code);
    });
    window.addEventListener("keyup", (event) => this.held.delete(event.code));
    window.addEventListener("blur", () => this.release());

    jumpButton.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      this.jumping = true;
    });
    jumpButton.addEventListener("click", (event) => {
      // From a keyboard or a screen reader, which send no pointerdown
      if (event.detail === 0) this.jumping = true;
    });

    canvas.addEventListener("pointerdown", (event) => {
      canvas.setPointerCapture(event.pointerId);
      const at = { x: event.clientX, y: event.clientY };
      const left = event.clientX < window.innerWidth * 0.45;
      if (
        event.pointerType === "touch" &&
        handlers.steers() &&
        left &&
        !this.stick
      ) {
        this.stick = { id: event.pointerId, ...at };
        this.showStick();
        return;
      }
      if (this.pointers.size === 0) this.moved = 0;
      this.pointers.set(event.pointerId, at);
    });
    canvas.addEventListener("pointermove", (event) => {
      if (this.stick?.id === event.pointerId) {
        const dx = event.clientX - this.stick.x;
        const dy = event.clientY - this.stick.y;
        const length = Math.max(STICK, Math.hypot(dx, dy));
        this.push = { x: dx / length, y: dy / length };
        this.showStick();
        return;
      }
      const last = this.pointers.get(event.pointerId);
      if (!last) {
        if (event.pointerType === "mouse") {
          handlers.hover(event.clientX, event.clientY);
        }
        return;
      }
      const dx = event.clientX - last.x;
      const dy = event.clientY - last.y;
      const other = [...this.pointers].find(([id]) => id !== event.pointerId);
      if (other) {
        const before = Math.hypot(last.x - other[1].x, last.y - other[1].y);
        const after = Math.hypot(
          event.clientX - other[1].x,
          event.clientY - other[1].y,
        );
        if (before > 0 && after > 0) handlers.zoom(after / before);
        this.moved = 99;
      } else {
        handlers.look(dx, dy);
      }
      this.moved += Math.hypot(dx, dy);
      this.pointers.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      });
    });
    const end = (event: PointerEvent) => {
      if (this.stick?.id === event.pointerId) {
        this.stick = null;
        this.push = { x: 0, y: 0 };
        this.showStick();
        return;
      }
      const known = this.pointers.delete(event.pointerId);
      const tapped = event.type === "pointerup" && this.moved < 8;
      if (known && tapped && this.pointers.size === 0) {
        handlers.tap(
          event.clientX,
          event.clientY,
          event.pointerType !== "mouse",
        );
      }
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        handlers.zoom(Math.exp(-event.deltaY * 0.0012));
      },
      { passive: false },
    );
  }

  release() {
    this.held.clear();
    this.jumping = false;
    this.stick = null;
    this.push = { x: 0, y: 0 };
    this.pointers.clear();
    this.showStick();
  }

  read(): Steer {
    const has = (name: string) =>
      [...this.held].some((code) => KEYS[code] === name);
    const jump = this.jumping;
    this.jumping = false;
    if (this.stick) {
      const far = Math.hypot(this.push.x, this.push.y);
      // A small push is a slow walk, and all the way out is a run
      return {
        ahead: far < 0.15 ? 0 : -this.push.y,
        aside: far < 0.15 ? 0 : this.push.x,
        run: far > 0.94,
        jump,
      };
    }
    return {
      ahead: Number(has("up")) - Number(has("down")),
      aside: Number(has("right")) - Number(has("left")),
      run: has("run"),
      jump,
    };
  }

  private showStick() {
    this.stickView.hidden = !this.stick;
    if (!this.stick) return;
    this.stickView.style.translate = `${this.stick.x}px ${this.stick.y}px`;
    const knob = this.stickView.firstElementChild as HTMLElement;
    knob.style.translate = `${this.push.x * STICK}px ${this.push.y * STICK}px`;
  }
}

function isField(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && target.matches("input, textarea");
}
