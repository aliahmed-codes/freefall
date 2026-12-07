import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export default class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    this.camera.position.set(0, 0, 11.4);

    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();

    const sun = new THREE.DirectionalLight("#ffd2a6", 3.4);
    sun.position.set(-5, 1.5, 3);
    const rim = new THREE.DirectionalLight("#ff9d5c", 3);
    rim.position.set(-3, 2, -4);
    const sky = new THREE.DirectionalLight("#8fb2ff", 1.6);
    sky.position.set(4, 5, 2);
    const bounce = new THREE.HemisphereLight("#9db7ea", "#c9cbd6", 0.7);
    this.scene.add(sun, rim, sky, bounce);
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

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
