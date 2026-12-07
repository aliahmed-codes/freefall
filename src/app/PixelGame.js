const WIDTH = 120;
const HEIGHT = 160;

export default class PixelGame {
  constructor(root) {
    this.root = root;
    this.canvas = root.querySelector("canvas");
    this.score = root.querySelector("[data-score]");
    this.message = root.querySelector("[data-message]");
    this.canvas.width = WIDTH;
    this.canvas.height = HEIGHT;
    this.ctx = this.canvas.getContext("2d");
    this.open = false;
    this.keys = new Set();
    this.best = 0;
    this.frame = 0;

    window.addEventListener("keydown", (event) => this.keys.add(event.key));
    window.addEventListener("keyup", (event) => this.keys.delete(event.key));
    this.canvas.addEventListener("pointermove", (event) => this.steer(event));
    this.canvas.addEventListener("pointerdown", (event) => {
      this.steer(event);
      if (this.over) this.reset();
    });
    root.querySelector("[data-quit]").addEventListener("click", () => this.toggle(false));
  }

  toggle(open = !this.open) {
    this.open = open;
    this.root.classList.toggle("is-open", open);
    this.keys.clear();
    cancelAnimationFrame(this.frame);

    if (!open) return;

    this.reset();
    this.last = performance.now();
    this.frame = requestAnimationFrame((now) => this.tick(now));
  }

  reset() {
    this.x = WIDTH / 2;
    this.aim = null;
    this.things = [];
    this.timer = 0;
    this.time = 0;
    this.points = 0;
    this.over = false;
    this.message.textContent = "Arrows or drag. Grab stars, miss the birds.";
    this.score.textContent = "0";
  }

  steer(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.aim = ((event.clientX - rect.left) / rect.width) * WIDTH;
  }

  spawn() {
    this.things.push({ x: 8 + Math.random() * (WIDTH - 16), y: HEIGHT + 8, bird: Math.random() < 0.55 });
  }

  move(dt) {
    if (this.keys.has("ArrowLeft")) {
      this.x -= 90 * dt;
      this.aim = null;
    }

    if (this.keys.has("ArrowRight")) {
      this.x += 90 * dt;
      this.aim = null;
    }

    if (this.aim !== null) this.x += (this.aim - this.x) * Math.min(1, dt * 12);

    this.x = Math.max(8, Math.min(WIDTH - 8, this.x));
  }

  step(dt) {
    this.time += dt;
    this.timer -= dt;
    this.move(dt);

    if (this.timer <= 0) {
      this.spawn();
      this.timer = Math.max(0.24, 0.7 - this.time * 0.012);
    }

    const rise = 55 + this.time * 2.2;

    this.things = this.things.filter((thing) => {
      thing.y -= rise * dt;

      if (Math.abs(thing.x - this.x) < 8 && Math.abs(thing.y - 44) < 9) {
        if (thing.bird) this.end();
        else this.points += 1;
        this.score.textContent = String(this.points);
        return false;
      }

      return thing.y > -8;
    });
  }

  end() {
    this.over = true;
    this.best = Math.max(this.best, this.points);
    this.message.textContent = `Splat. Best ${this.best}. Tap or press Enter.`;
  }

  block(x, y, w, h, color) {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  draw() {
    this.block(0, 0, WIDTH, HEIGHT, "#0a1020");

    for (let i = 0; i < 26; i++) {
      const y = (i * 47 - this.time * 120 * (1 + (i % 3) * 0.4)) % HEIGHT;
      this.block((i * 37) % WIDTH, y < 0 ? y + HEIGHT : y, 1, 5, "#2d3a5c");
    }

    this.things.forEach(({ x, y, bird }) => {
      if (bird) {
        const flap = Math.floor(this.time * 8) % 2;
        this.block(x - 2, y, 5, 3, "#e8564a");
        this.block(x - 6, y - 2 + flap * 3, 4, 2, "#ff8a7c");
        this.block(x + 3, y - 2 + flap * 3, 4, 2, "#ff8a7c");
      } else {
        this.block(x - 1, y - 3, 3, 7, "#f4f1ea");
        this.block(x - 3, y - 1, 7, 3, "#f4f1ea");
      }
    });

    const x = this.x;
    const flail = Math.floor(this.time * 6) % 2;
    this.block(x - 2, 34, 5, 5, "#e9c3a4");
    this.block(x - 3, 39, 7, 8, "#7f9cc9");
    this.block(x - 8, 36 + flail * 2, 5, 2, "#7f9cc9");
    this.block(x + 4, 38 - flail * 2, 5, 2, "#7f9cc9");
    this.block(x - 5, 47, 3, 7 - flail, "#c9ced8");
    this.block(x + 3, 47, 3, 6 + flail, "#c9ced8");
  }

  tick(now) {
    if (!this.open) return;

    const dt = Math.min((now - this.last) / 1000, 1 / 20);
    this.last = now;

    if (!this.over) this.step(dt);
    else if (this.keys.has("Enter")) this.reset();

    this.draw();
    this.frame = requestAnimationFrame((time) => this.tick(time));
  }
}
