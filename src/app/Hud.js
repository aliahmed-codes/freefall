import { FILTERS, WORKS } from "./config";

export default class Hud {
  constructor({ onFilter, onHold, onClose, onGame }) {
    this.root = document.documentElement;
    this.altitude = document.querySelector("[data-altitude]");
    this.speed = document.querySelector("[data-speed]");
    this.title = document.querySelector("[data-title]");
    this.kind = document.querySelector("[data-kind]");
    this.number = document.querySelector("[data-number]");
    this.marker = document.querySelector("[data-marker]");
    this.credit = document.querySelector("[data-credit]");
    this.list = document.querySelector(".filters");
    this.hold = document.querySelector("[data-hold]");
    this.shown = -1;

    this.buttons = FILTERS.map((filter, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "filters__item";
      button.textContent = filter;
      button.classList.toggle("is-active", i === 0);
      button.addEventListener("click", () => {
        this.buttons.forEach((other) => other.classList.toggle("is-active", other === button));
        button.blur();
        onFilter(filter);
      });
      this.list.append(button);
      return button;
    });

    this.hold.addEventListener("click", () => {
      const on = this.hold.getAttribute("aria-pressed") !== "true";
      this.hold.setAttribute("aria-pressed", String(on));
      this.hold.blur();
      onHold(on);
    });

    document.querySelector("[data-close]").addEventListener("click", onClose);

    const game = document.querySelector("[data-game]");
    game.addEventListener("click", () => {
      game.blur();
      onGame();
    });
  }

  label(index) {
    if (index === this.shown) return;

    this.shown = index;
    const work = WORKS[index];
    this.title.textContent = work.title;
    this.kind.textContent = work.kind;
    this.credit.textContent = `Photograph by ${work.by}`;
    this.number.textContent = String(index + 1).padStart(2, "0");

    this.title.classList.remove("is-in");
    void this.title.offsetWidth;
    this.title.classList.add("is-in");
  }

  focus(on) {
    this.root.classList.toggle("is-focused", on);
  }

  meter(altitude, speed) {
    this.altitude.textContent = Math.round(altitude).toLocaleString("en-US");
    this.speed.textContent = String(Math.round(speed));
    this.marker.style.top = `${(1 - altitude / 12000) * 100}%`;
  }
}
