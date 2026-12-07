export default class Input {
  constructor(element) {
    this.handlers = { scroll: [], spin: [], release: [], click: [], key: [] };
    this.pointer = { nx: 0, ny: 0 };
    this.down = false;
    this.moved = 0;
    this.last = 0;
    this.lastX = 0;

    element.addEventListener("pointerdown", (event) => this.onDown(event));
    window.addEventListener("pointermove", (event) => this.onMove(event));
    window.addEventListener("pointerup", () => this.onUp());
    window.addEventListener("pointercancel", () => this.onUp());
    window.addEventListener("wheel", (event) => this.onWheel(event), { passive: true });
    window.addEventListener("keydown", (event) => this.emit("key", event));
  }

  on(name, handler) {
    this.handlers[name].push(handler);
  }

  emit(name, ...args) {
    this.handlers[name].forEach((handler) => handler(...args));
  }

  track(event) {
    this.pointer.nx = (event.clientX / window.innerWidth) * 2 - 1;
    this.pointer.ny = (event.clientY / window.innerHeight) * 2 - 1;
  }

  onDown(event) {
    this.track(event);
    this.down = true;
    this.moved = 0;
    this.last = event.clientY;
    this.lastX = event.clientX;
  }

  onMove(event) {
    this.track(event);

    if (!this.down) return;

    const dy = event.clientY - this.last;
    const dx = event.clientX - this.lastX;
    this.moved += Math.abs(dy) + Math.abs(dx);
    this.last = event.clientY;
    this.lastX = event.clientX;
    this.emit("scroll", (-dy / window.innerHeight) * 7);
    this.emit("spin", (dx / window.innerWidth) * 7);
  }

  onUp() {
    if (!this.down) return;

    this.down = false;

    if (this.moved < 6) this.emit("click");
    else this.emit("release");
  }

  onWheel(event) {
    const unit = event.deltaMode === 1 ? 16 : 1;
    const delta = Math.max(-240, Math.min(240, event.deltaY * unit));
    this.emit("scroll", delta * 0.0042);
  }
}
