import {
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
} from "three";
import type { WebGLRenderer } from "three";
import { buildMascot } from "./mascots.ts";
import { MASCOTS } from "./save.ts";
import type { MascotId } from "./save.ts";

export const MASCOT_NAMES: Record<MascotId, string> = {
  bear: "Bear",
  cat: "Cat",
  collie: "Collie",
};

/** Takes a picture of every mascot, so that none has to be downloaded. */
export function portraits(renderer: WebGLRenderer): Record<MascotId, string> {
  const scene = new Scene();
  const light = new DirectionalLight(0xfff1da, 2.6);
  light.position.set(-1, 1.6, 2);
  scene.add(light, new HemisphereLight(0xe6f0ff, 0xb5a08a, 1.7));
  const camera = new PerspectiveCamera(24, 1, 0.1, 20);
  camera.position.set(0.9, 1.35, 4.6);
  camera.lookAt(0, 0.9, 0);
  renderer.setPixelRatio(1);
  renderer.setSize(168, 168, false);
  renderer.setClearColor(0xdfe9ea, 1);
  const pictures = {} as Record<MascotId, string>;
  for (const id of MASCOTS) {
    const mascot = buildMascot(id);
    mascot.animate(0, 0, { speed: 0, inAir: false });
    scene.add(mascot.group);
    renderer.render(scene, camera);
    pictures[id] = renderer.domElement.toDataURL("image/png");
    scene.remove(mascot.group);
    mascot.dispose();
  }
  return pictures;
}
