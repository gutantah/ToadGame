import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

let inputQueue = [];
let currentMove = null;
let playerModel = null;
let canAttack = true;
let attackVisuals = [];
const JUMP_HEIGHT = 40;
const JUMP_DISTANCE = 50;
const COLLISION_DISTANCE = 30;

let isGameOver = false;

// Input collection
window.addEventListener('keydown', (event) => {
    if (isGameOver) return;

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
        inputQueue.push(event.key);
    }
    if (event.code === 'Space') {
        inputQueue.push('Space');
    }
});

export function setIsGameOver(value) {
    isGameOver = value;
}

export function createPlayer() {
    const playerGroup = new THREE.Group();
    const loader = new GLTFLoader();

    loader.load('/models/tode.glb', (gltf) => {
        playerModel = gltf.scene;
        
        // Add model rotation
        playerModel.rotation.x = Math.PI / 2;
        
        // Scale the model using a scalar of 20
        playerModel.scale.setScalar(20);

        // Calculate the Z-offset based on the model height to ensure Tode sits flush on the ground
        const box = new THREE.Box3().setFromObject(playerModel);
        const height = box.max.z - box.min.z;
        playerModel.position.z = -box.min.z;

        playerGroup.add(playerModel);
    });

    return playerGroup;
}

export function updatePlayer(playerGroup, enemies = [], scene, currentPlayerSpeed, currentAttackCooldown, currentAttackRadius, houseBoundingBoxes = []) {
    if (!playerModel || isGameOver) return 0;

    let killedCount = 0;

    if (inputQueue.length > 0) {
        if (inputQueue[0] === 'Space') {
            inputQueue.shift();
            if (canAttack) {
                killedCount = triggerAttack(playerGroup, enemies, scene, currentAttackCooldown, currentAttackRadius);
            }
        }
    }

    if (!currentMove && inputQueue.length > 0) {
        const direction = inputQueue.shift();
        let targetRotation = 0;
        let moveVector = new THREE.Vector3();

        switch (direction) {
            case 'ArrowUp':
                targetRotation = Math.PI;
                moveVector.set(0, JUMP_DISTANCE, 0);
                break;
            case 'ArrowDown':
                targetRotation = 0;
                moveVector.set(0, -JUMP_DISTANCE, 0);
                break;
            case 'ArrowLeft':
                targetRotation = -Math.PI / 2;
                moveVector.set(-JUMP_DISTANCE, 0, 0);
                break;
            case 'ArrowRight':
                targetRotation = Math.PI / 2;
                moveVector.set(JUMP_DISTANCE, 0, 0);
                break;
        }

        const nextPosition = playerGroup.position.clone().add(moveVector);
        
        // Collision check with enemies
        const hasEnemyCollision = enemies.some(enemy => {
            const distance = nextPosition.distanceTo(enemy.position);
            return distance < COLLISION_DISTANCE;
        });

        // Collision check with houses
        const hasHouseCollision = houseBoundingBoxes.some(box => {
            // Check if the next position (at ground level) is inside the house box
            // We treat the player as a point for house collision as per spec "coordinate does not intersect"
            return box.containsPoint(nextPosition);
        });

        if (!hasEnemyCollision && !hasHouseCollision) {
            currentMove = {
                direction,
                progress: 0,
                startPosition: playerGroup.position.clone(),
                targetPosition: nextPosition,
                targetRotation
            };

            // Rotate the inner model
            playerModel.rotation.y = targetRotation;
        }
    }

    if (currentMove) {
        currentMove.progress += currentPlayerSpeed / 100;

        if (currentMove.progress >= 1) {
            currentMove.progress = 1;
        }

        // Linear interpolation for X and Y position
        playerGroup.position.lerpVectors(currentMove.startPosition, currentMove.targetPosition, currentMove.progress);

        // Sinusoidal jump logic for Z axis
        const jumpZ = Math.sin(currentMove.progress * Math.PI) * JUMP_HEIGHT;
        playerModel.position.z = jumpZ + (playerModel.userData.baseZ || 0);

        // Set baseZ if not set (to keep the offset from createPlayer)
        if (playerModel.userData.baseZ === undefined) {
             const box = new THREE.Box3().setFromObject(playerModel);
             playerModel.userData.baseZ = -box.min.z;
             playerModel.position.z += playerModel.userData.baseZ;
        }

        if (currentMove.progress >= 1) {
            currentMove = null;
        }
    }

    return killedCount;
}

function triggerAttack(playerGroup, enemies, scene, currentAttackCooldown, currentAttackRadius) {
    canAttack = false;
    setTimeout(() => { canAttack = true; }, currentAttackCooldown);

    let killedCount = 0;

    // Create visual circle
    const geometry = new THREE.CircleGeometry(currentAttackRadius, 32);
    const material = new THREE.MeshBasicMaterial({ 
        color: 0xffff00, 
        transparent: true, 
        opacity: 0.5,
        side: THREE.DoubleSide
    });
    const circle = new THREE.Mesh(geometry, material);
    
    circle.position.copy(playerGroup.position);
    circle.position.z = 0.25;
    scene.add(circle);
    attackVisuals.push(circle);

    // Combat logic
    for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        if (playerGroup.position.distanceTo(enemy.position) < currentAttackRadius) {
            scene.remove(enemy);
            enemies.splice(i, 1);
            killedCount++;
        }
    }

    return killedCount;
}

export function updateAttack(scene) {
    for (let i = attackVisuals.length - 1; i >= 0; i--) {
        const circle = attackVisuals[i];
        circle.material.opacity -= 0.02;
        circle.scale.addScalar(0.01);

        if (circle.material.opacity <= 0) {
            scene.remove(circle);
            circle.geometry.dispose();
            circle.material.dispose();
            attackVisuals.splice(i, 1);
        }
    }
}
