import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export default class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.autoClear = false;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.scene = new THREE.Scene();
    this.hero = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    this.camera.position.set(0, 0, 11.4);
    this.light();
  }

  light() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.hero.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.hero.environmentIntensity = 0.55;
    pmrem.dispose();

    const key = new THREE.DirectionalLight("#ffffff", 3.2);
    key.position.set(-4, 4, 5);
    const rim = new THREE.DirectionalLight("#ffffff", 4.2);
    rim.position.set(5, 2, -4);
    const edge = new THREE.DirectionalLight("#ffffff", 2.4);
    edge.position.set(-5, -1, -3);
    const fill = new THREE.HemisphereLight("#ffffff", "#8a8a8a", 0.7);
    this.hero.add(key, rim, edge, fill);
  }

  get narrow() {
    return window.innerWidth < 760;
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.fov = this.narrow ? 52 : 36;
    this.camera.updateProjectionMatrix();
  }

  render(behind) {
    const layers = behind ? [this.hero, this.scene] : [this.scene, this.hero];

    this.renderer.clear();

    layers.forEach((layer) => {
      this.renderer.clearDepth();
      this.renderer.render(layer, this.camera);
    });
  }
}
