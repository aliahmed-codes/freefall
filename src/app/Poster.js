import * as THREE from "three";
import Motion from "./Motion";

const WIDTH = 960;
const HEIGHT = 556;

export default class Poster {
  static texture(work, index) {
    const canvas = document.createElement("canvas");
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    Poster.draw(canvas.getContext("2d"), work, index);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  static draw(ctx, work, index) {
    const [bg, a, b, ink] = work.palette;
    const random = Motion.random(index * 313 + 11);
    const kinds = [Poster.sun, Poster.bars, Poster.rings, Poster.tiles];

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    kinds[(index >> 1) % kinds.length](ctx, [a, b], random);

    ctx.fillStyle = ink;
    ctx.font = "800 96px Inter, sans-serif";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(work.title, 44, HEIGHT - 48);
    ctx.font = "500 24px Inter, sans-serif";
    ctx.fillText(work.kind.toUpperCase(), 48, 62);
  }

  static sun(ctx, [a, b]) {
    ctx.fillStyle = a;
    ctx.beginPath();
    ctx.arc(690, 220, 160, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = b;

    for (let i = 0; i < 6; i++) {
      ctx.fillRect(480, 240 + i * 28, 420, 4 + i * 2);
    }
  }

  static bars(ctx, [a, b], random) {
    for (let i = 0; i < 13; i++) {
      const h = 80 + random() * 260;
      ctx.fillStyle = i % 2 ? b : a;
      ctx.fillRect(340 + i * 44, 80 + (320 - h) / 2, 26, h);
    }
  }

  static rings(ctx, [a, b]) {
    ctx.lineWidth = 22;

    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = i % 2 ? b : a;
      ctx.beginPath();
      ctx.arc(760, 90, 60 + i * 52, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  static tiles(ctx, [a, b], random) {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 6; x++) {
        if (random() < 0.35) continue;
        ctx.fillStyle = random() > 0.5 ? a : b;
        ctx.beginPath();
        ctx.roundRect(360 + x * 94, 40 + y * 90, 82, 80, random() < 0.3 ? 40 : 10);
        ctx.fill();
      }
    }
  }
}
