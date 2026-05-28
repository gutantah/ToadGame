import * as THREE from 'three';
import './style.css';
import { createCamera } from './components/Camera.js';
import { createRenderer } from './components/Renderer.js';
import { createPlayer, updatePlayer, updateAttack, setIsGameOver } from './components/Player.js';
import { createEnemy, updateEnemy } from './components/Enemy.js';
import { createMap } from './components/Map.js';
import { spawnHouses, houseBoundingBoxes } from './components/House.js';

// Game state
let isGameOver = false;
const COLLISION_RADIUS = 30; // From spec and previous steps
const gameOverUI = document.getElementById('gameOverUI');

// Create Scene
const scene = new THREE.Scene();

// Lighting
const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 1.5);
directionalLight.position.set(-100, -100, 200);
scene.add(directionalLight);

// Components
const camera = createCamera();
const renderer = createRenderer();
const player = createPlayer();

// Add player to scene
scene.add(player);

// Map and Houses
const map = createMap();
scene.add(map);
spawnHouses(scene);

// Add camera as child of player group
player.add(camera);

// Enemies setup
const enemies = [];
const BASE_SPAWN_DELAY = 2000;
let currentSpawnDelay = BASE_SPAWN_DELAY;
let spawnTimer = 0;
const spawnLocations = [
    new THREE.Vector3(400, 400, 0),
    new THREE.Vector3(-400, 400, 0),
    new THREE.Vector3(400, -400, 0),
    new THREE.Vector3(-400, -400, 0)
];

function spawnEnemy() {
    const randomLocation = spawnLocations[Math.floor(Math.random() * spawnLocations.length)];
    const enemy = createEnemy(scene, randomLocation);
    enemies.push(enemy);
}

// Start spawning
// Spawning is now handled in the animation loop

// Score setup
const SCORE_PER_SECOND = 0.1;
const SCORE_PER_KILL = 10;
let score = 0;
const scoreUI = document.getElementById('scoreUI');
const clock = new THREE.Clock();

// Complexity parameters
const COMPLEXITY_GROWTH_RATE = 0.05;
const BASE_PLAYER_SPEED = 2;
const BASE_ENEMY_SPEED = 0.5;
const BASE_ATTACK_COOLDOWN = 1000;
const BASE_ATTACK_RADIUS = 100;

function setGameOver() {
    isGameOver = true;
    setIsGameOver(true);
    if (gameOverUI) gameOverUI.style.display = 'block';
    player.visible = false;
}

function resetGame() {
    isGameOver = false;
    setIsGameOver(false);
    if (gameOverUI) gameOverUI.style.display = 'none';
    
    // Reset score
    score = 0;
    if (scoreUI) scoreUI.textContent = 'Score: 0';
    
    // Reset player
    player.position.set(0, 0, 0);
    player.visible = true;
    
    // Clear enemies
    enemies.forEach(enemy => scene.remove(enemy));
    enemies.length = 0;
    
    // Reset spawn timer
    spawnTimer = 0;
    currentSpawnDelay = BASE_SPAWN_DELAY;
    clock.getDelta(); // Reset clock delta
}

window.addEventListener('keydown', (event) => {
    if (isGameOver && event.code === 'Space') {
        resetGame();
    }
});

// Animation loop
renderer.setAnimationLoop(() => {
    if (!isGameOver) {
        const delta = clock.getDelta();
        score += SCORE_PER_SECOND * delta;

        // Difficulty Factor
        const difficultyFactor = score * COMPLEXITY_GROWTH_RATE;

        // Dynamic parameters
        currentSpawnDelay = Math.max(500, BASE_SPAWN_DELAY - (difficultyFactor * 100));
        const currentEnemySpeed = BASE_ENEMY_SPEED + (difficultyFactor * 0.2);
        const currentPlayerSpeed = BASE_PLAYER_SPEED + (difficultyFactor * 0.05);
        const currentAttackCooldown = Math.max(200, BASE_ATTACK_COOLDOWN - (difficultyFactor * 50));
        const currentAttackRadius = BASE_ATTACK_RADIUS + (difficultyFactor * 2);

        // Spawning logic
        spawnTimer += delta;
        if (spawnTimer >= currentSpawnDelay / 1000) {
            spawnEnemy();
            spawnTimer = 0;
        }

        const killedEnemies = updatePlayer(player, enemies, scene, currentPlayerSpeed, currentAttackCooldown, currentAttackRadius, houseBoundingBoxes);
        score += killedEnemies * SCORE_PER_KILL;

        if (scoreUI) {
            scoreUI.textContent = `Score: ${Math.floor(score)}`;
        }

        updateAttack(scene);
        
        // Update enemies and check collision with player
        enemies.forEach(enemy => {
            updateEnemy(enemy, player.position, enemies, currentEnemySpeed, houseBoundingBoxes);
        });

        // Game Over distance check (checked after all movements)
        const isPlayerHit = enemies.some(enemy => 
            player.position.distanceTo(enemy.position) < COLLISION_RADIUS
        );

        if (isPlayerHit) {
            setGameOver();
        }
    }

    renderer.render(scene, camera);
});

// Handle resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

