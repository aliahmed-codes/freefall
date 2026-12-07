import Stage from "./Stage";
import Sky from "./Sky";
import Diver from "./Diver";
import Helix from "./Helix";
import Input from "./Input";
import Hud from "./Hud";
import PixelGame from "./PixelGame";
import Motion from "./Motion";
import { MODEL } from "./config";

class App {
  constructor() {
    this.stage = new Stage(document.getElementById("stage"));
    this.sky = new Sky(this.stage.scene);
    this.diver = new Diver(this.stage.scene);
    this.helix = new Helix(this.stage.scene);
    this.input = new Input(this.stage.canvas);
    this.game = new PixelGame(document.querySelector(".game"));
    this.hud = new Hud({
      onFilter: (filter) => this.helix.setFilter(filter),
      onHold: (on) => (this.held = on),
      onClose: () => this.focus(-1),
      onGame: () => this.game.toggle(),
    });

    this.held = false;
    this.flow = 1;
    this.time = 0;
    this.fall = 0;
    this.altitude = 12000;
    this.idle = 1;
    this.last = performance.now();

    this.bind();
    this.resize();
    this.diver.load(MODEL).finally(() => document.documentElement.classList.add("is-ready"));
    requestAnimationFrame((now) => this.tick(now));
  }

  bind() {
    window.addEventListener("resize", () => this.resize());

    this.input.on("scroll", (amount) => {
      if (this.game.open) return;
      this.helix.scroll(amount);
      this.idle = 0;
    });

    this.input.on("release", () => (this.idle = 0));
    this.input.on("click", () => this.click());
    this.input.on("key", (event) => this.key(event));
  }

  key(event) {
    const key = event.key.toLowerCase();

    if (this.game.open) {
      if (key === "escape" || key === "g") this.game.toggle(false);
      return;
    }

    if (key === "g") this.game.toggle(true);
    if (key === "escape") this.focus(-1);
    if (key === "arrowdown" || key === "arrowright") this.helix.scroll(1);
    if (key === "arrowup" || key === "arrowleft") this.helix.scroll(-1);
    if (key === "enter" && event.target === document.body) this.focus(this.helix.current);
    this.idle = 0;
  }

  click() {
    if (this.helix.focused >= 0) {
      this.focus(-1);
      return;
    }

    const index = this.helix.hit(this.input.pointer, this.stage.camera);
    if (index >= 0) this.focus(index);
  }

  focus(index) {
    this.helix.focus(index);
    this.hud.focus(index >= 0);
    this.idle = 0;
  }

  resize() {
    this.stage.resize();
    this.sky.resize(window.innerWidth / window.innerHeight);
  }

  drift(dt, frozen) {
    this.idle += dt;

    if (this.input.down || frozen) return;

    if (this.idle > 2.6) this.helix.target += dt * 0.12 * this.flow;
    else if (this.idle > 0.25) this.helix.settle();
  }

  tick(now) {
    const dt = Math.min((now - this.last) / 1000, 1 / 20);
    this.last = now;
    requestAnimationFrame((time) => this.tick(time));

    if (this.game.open) return;

    const frozen = this.held || this.helix.focused >= 0;
    this.flow = Motion.damp(this.flow, frozen ? 0.06 : 1, dt, 3);
    this.drift(dt, frozen);

    this.time += dt * this.flow;
    this.fall += dt * (0.35 * this.flow + this.helix.speed * 0.28);
    this.altitude -= dt * (54 * this.flow + this.helix.speed * 90);
    if (this.altitude < 400) this.altitude += 11600;
    if (this.altitude > 12000) this.altitude -= 11600;

    const pointer = this.input.pointer;
    this.helix.hovered = this.helix.focused >= 0 ? -1 : this.helix.hit(pointer, this.stage.camera);
    document.body.classList.toggle("is-hovering", this.helix.hovered >= 0);

    this.helix.update(dt, this.time, this.stage.camera, this.stage.narrow);
    this.diver.update(dt, this.time, this.helix.speed, pointer, this.helix.progress);
    this.sky.update(this.time, this.fall, this.helix.speed + this.flow * 0.4);

    this.hud.label(this.helix.focused >= 0 ? this.helix.focused : this.helix.current);
    this.hud.meter(this.altitude, Math.abs(195 * this.flow + this.helix.speed * 120));
    this.stage.render();
  }
}

Promise.all([document.fonts.load("800 20px Inter"), document.fonts.load("500 20px Inter")]).finally(() => new App());
