import { _roots, addAfterEffect } from "@react-three/fiber";
import { Mesh, Vector2, Vector3 } from "three";

/** The outline of a closed book is the convex hull of its projected boards and pages. */
function bookOutline(points: Vector2[]) {
  points.sort((a, b) => a.x - b.x || a.y - b.y);
  const half = (ordered: Vector2[]) => {
    const edge: Vector2[] = [];
    for (const point of ordered) {
      while (edge.length >= 2) {
        const a = edge[edge.length - 2];
        const b = edge[edge.length - 1];
        if ((b.x - a.x) * (point.y - a.y) > (b.y - a.y) * (point.x - a.x)) break;
        edge.pop();
      }
      edge.push(point);
    }
    edge.pop();
    return edge;
  };
  return [...half(points), ...half(points.reverse())];
}

export function trackShelfCoverHitArea(wrapper: HTMLElement) {
  function update() {
    const trigger = wrapper.querySelector<HTMLElement>("[data-book-cover-trigger]");
    const viewport = trigger?.offsetParent;
    const canvas = wrapper.querySelector<HTMLCanvasElement>("[data-book-mesh] canvas");
    const state = canvas && _roots.get(canvas)?.store.getState();
    if (!trigger || !viewport || !canvas || !state) return;

    const rect = canvas.getBoundingClientRect();
    const parent = viewport.getBoundingClientRect();
    if (!rect.width || !rect.height || !parent.width || !parent.height) return;

    const points: Vector2[] = [];
    const vertex = new Vector3();
    state.scene.traverseVisible((mesh) => {
      if (!(mesh instanceof Mesh)) return;
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      // A little space around each face makes a thin spine easier to tap.
      const bounds = mesh.geometry.boundingBox.clone().expandByScalar(2);
      for (const x of [bounds.min.x, bounds.max.x]) {
        for (const y of [bounds.min.y, bounds.max.y]) {
          for (const z of [bounds.min.z, bounds.max.z]) {
            vertex.set(x, y, z).applyMatrix4(mesh.matrixWorld).project(state.camera);
            points.push(new Vector2(
              rect.left - parent.left + (1 + vertex.x) * rect.width / 2,
              rect.top - parent.top + (1 - vertex.y) * rect.height / 2,
            ));
          }
        }
      }
    });
    if (!points.length) return;

    const outline = bookOutline(points);
    const left = Math.min(...outline.map((p) => p.x));
    const right = Math.max(...outline.map((p) => p.x));
    const top = Math.min(...outline.map((p) => p.y));
    const bottom = Math.max(...outline.map((p) => p.y));
    const width = right - left;
    const height = bottom - top;
    if (width <= 0 || height <= 0) return;

    const polygon = outline.map((p) =>
      `${(p.x - left) / width * 100}% ${(p.y - top) / height * 100}%`).join(", ");
    Object.assign(trigger.style, {
      left: `${left / parent.width * 100}%`,
      top: `${top / parent.height * 100}%`,
      width: `${width / parent.width * 100}%`,
      height: `${height / parent.height * 100}%`,
      transform: "none",
    });
    trigger.style.setProperty("--shelf-cover-outline", `polygon(${polygon})`);
  }

  // Presets ease towards their target. Follow the rendered mesh each demand
  // frame, so hits agree with the book even halfway through that movement.
  const unsubscribe = addAfterEffect(update);
  // The library inserts the cover button after its first mesh frame.
  const observer = new MutationObserver(update);
  observer.observe(wrapper, { subtree: true, childList: true });
  update();
  return () => {
    unsubscribe();
    observer.disconnect();
  };
}
