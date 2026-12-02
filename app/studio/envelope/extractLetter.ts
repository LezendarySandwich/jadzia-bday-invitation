import * as T from "three";
import { posePocket } from "../buildEnvelope";
import { extractSheet } from "../../stationery/extractSheet";

export function extractLetter(sheet: HTMLElement, pocket: T.Object3D, camera: T.Camera, viewport: DOMRect) {
  const projected = (x: number, y: number) => {
    const p = pocket.localToWorld(new T.Vector3(x, y, .08)).project(camera);
    return {
      x: viewport.left + (p.x + 1) * viewport.width / 2,
      y: viewport.top + (1 - p.y) * viewport.height / 2
    };
  };
  const animation = extractSheet(sheet, viewport.top, t => {
    posePocket(pocket, t);
    return {left: projected(-2.03, 1.22), middle: projected(0, .06), right: projected(2.03, 1.22)};
  });
  posePocket(pocket, 0);
  pocket.updateWorldMatrix(true, true);
  return animation;
}
