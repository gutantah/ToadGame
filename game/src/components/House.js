import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export const houseBoundingBoxes = [];

export function spawnHouses(scene) {
    const loader = new GLTFLoader();
    const numberOfHouses = 3;
    const mapSize = 800; // Assuming playable area is roughly within spawn points (-400 to 400)

    for (let i = 0; i < numberOfHouses; i++) {
        loader.load('/models/small_house.glb', (gltf) => {
            const house = gltf.scene;

            // Scale
            house.scale.setScalar(65);

            // X-rotation for Z-up
            house.rotation.x = Math.PI / 2;

            // Random Y-rotation in multiples of 90 degrees
            const randomRotation = Math.floor(Math.random() * 4) * (Math.PI / 2);
            house.rotation.y = randomRotation;

            // Random position
            const posX = (Math.random() - 0.5) * mapSize;
            const posY = (Math.random() - 0.5) * mapSize;
            
            // Ensure houses are not too close to the center (spawn point)
            const minCenterDist = 150;
            let finalX = posX;
            let finalY = posY;
            if (Math.abs(posX) < minCenterDist && Math.abs(posY) < minCenterDist) {
                finalX += posX > 0 ? minCenterDist : -minCenterDist;
                finalY += posY > 0 ? minCenterDist : -minCenterDist;
            }
            house.position.set(finalX, finalY, 0);

            // Correct Z position using bounding box
            const box = new THREE.Box3().setFromObject(house);
            const zOffset = -box.min.z;
            house.position.z = zOffset;

            scene.add(house);

            // Update bounding box for collision detection
            // We need to re-calculate after position is set
            const finalBox = new THREE.Box3().setFromObject(house);
            houseBoundingBoxes.push(finalBox);
        });
    }
}
