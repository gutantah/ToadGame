import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const COLLISION_DISTANCE = 30;

export function createEnemy(scene, spawnPosition) {
    const enemyGroup = new THREE.Group();
    enemyGroup.position.copy(spawnPosition);
    
    const loader = new GLTFLoader();
    loader.load('/models/enemy.glb', (gltf) => {
        const model = gltf.scene;
        
        // Apply rotation
        model.rotation.x = Math.PI / 2;
        
        // Set scale
        model.scale.setScalar(5);
        
        // Calculate Z offset to position on top of the ground
        const box = new THREE.Box3().setFromObject(model);
        const height = box.max.z - box.min.z;
        model.position.z = -box.min.z;
        
        enemyGroup.add(model);
    });

    scene.add(enemyGroup);
    return enemyGroup;
}

export function updateEnemy(enemy, playerPosition, allEnemies = [], currentEnemySpeed, houseBoundingBoxes = []) {
    if (!enemy) return;

    // Calculate direction vector towards player in XY plane
    const direction = new THREE.Vector3().copy(playerPosition).sub(enemy.position);
    direction.z = 0; // Keep it in the XY plane
    direction.normalize();

    // Calculate intended next position
    const moveStep = direction.clone().multiplyScalar(currentEnemySpeed);
    const nextPosition = enemy.position.clone().add(moveStep);

    // Collision check against other enemies
    const hasCollisionWithOtherEnemy = allEnemies.some(otherEnemy => {
        if (otherEnemy === enemy) return false;
        return nextPosition.distanceTo(otherEnemy.position) < COLLISION_DISTANCE;
    });

    // Collision check with houses
    const hasHouseCollision = houseBoundingBoxes.some(box => {
        return box.containsPoint(nextPosition);
    });

    if (hasCollisionWithOtherEnemy || hasHouseCollision) {
        return; // Cancel movement
    }

    // Move enemy
    enemy.position.add(moveStep);

    // Rotate enemy to face the player
    const angle = Math.atan2(direction.y, direction.x);
    enemy.rotation.z = angle;
}
