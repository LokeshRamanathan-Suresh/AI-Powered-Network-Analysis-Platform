// frontend/src/components/NetworkMap.jsx
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls";
import styles from "./NetworkMap.module.css";

export default function NetworkMap({ nodes = [], edges = [] }) {
  const mountRef = useRef(null);

  useEffect(() => {
    if (!mount) return;
    const mount = mount;
    const width = mount.clientWidth;
    const height = mount.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a0a);

    const camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    camera.position.z = 30;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    // Nodes (spheres)
    nodes.forEach((n) => {
      const geometry = new THREE.SphereGeometry(0.8, 16, 16);
      const material = new THREE.MeshStandardMaterial({
        color: n.status === "compromised" ? 0xff3e3e : 0x4caf50,
      });
      const sphere = new THREE.Mesh(geometry, material);
      sphere.position.set(n.x, n.y, n.z);
      scene.add(sphere);
    });

    // Edges (lines)
    edges.forEach((e) => {
      const material = new THREE.LineBasicMaterial({
        color: e.isAlert ? 0xff6f00 : 0x777777,
      });
      const points = [new THREE.Vector3(...e.from), new THREE.Vector3(...e.to)];
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      scene.add(new THREE.Line(geometry, material));
    });

    // Light
    const light = new THREE.DirectionalLight(0xffffff, 1);
    light.position.set(5, 10, 7);
    scene.add(light);

    let animationFrameId;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      controls.dispose();
      renderer.dispose();
      if (mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [nodes, edges]);

  return <div ref={mountRef} className={styles.container} />;
}
