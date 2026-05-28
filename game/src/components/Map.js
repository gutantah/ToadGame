import * as THREE from 'three';

export function createMap() {
    const mapGroup = new THREE.Group();
    const size = 1000;
    const divisions = 20;
    const tileSize = size / divisions;

    for (let i = 0; i < divisions; i++) {
        for (let j = 0; j < divisions; j++) {
            const color = (i + j) % 2 === 0 ? 0x228B22 : 0x90EE90;
            const geometry = new THREE.PlaneGeometry(tileSize, tileSize);
            const material = new THREE.MeshBasicMaterial({ color: color });
            const plane = new THREE.Mesh(geometry, material);

            plane.position.x = (i - divisions / 2 + 0.5) * tileSize;
            plane.position.y = (j - divisions / 2 + 0.5) * tileSize;
            plane.position.z = 0;

            mapGroup.add(plane);
        }
    }

    return mapGroup;
}
