import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { Car } from './Car.js';
import { Track } from './Track.js';
import { AIOpponent } from './AIOpponent.js';
import { ParticleSystem } from './ParticleSystem.js';
import { AudioManager } from './AudioManager.js';
import { EventBus } from './EventBus.js';
import { ButtonManager } from './ButtonManager.js';

class RacingGame {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.world = null;
        this.car = null;
        this.track = null;
        this.aiOpponents = [];
        this.particleSystem = null;
        this.audioManager = null;

        // Button communication system
        this.eventBus = new EventBus();
        this.buttonManager = null;

        // Game state
        this.gameState = 'menu'; // menu, countdown, racing, paused, finished
        this.currentLap = 1;
        this.totalLaps = 3;
        this.lapStartTime = 0;
        this.lapTimes = [];
        this.checkpoints = [];
        this.lastCheckpoint = -1;
        this.pausedTime = 0;

        // Camera settings
        this.cameraMode = 0; // 0: follow, 1: chase, 2: cockpit
        this.cameraOffset = new THREE.Vector3(0, 3, -8);

        // Input
        this.keys = {};
        this.boost = 100;
        this.maxBoost = 100;

        // Time
        this.clock = new THREE.Clock();
        this.lastTime = 0;

        this.init();
        this.setupEventListeners();
        this.setupButtonCommunication();
    }

    init() {
        // Initialize Three.js
        this.scene = new THREE.Scene();
        this.scene.fog = new THREE.Fog(0x87ceeb, 50, 500);
        this.scene.background = new THREE.Color(0x87ceeb);

        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );

        this.renderer = new THREE.WebGLRenderer({
            canvas: this.canvas,
            antialias: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        // Lighting
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
        this.scene.add(ambientLight);

        const sunLight = new THREE.DirectionalLight(0xffffff, 0.8);
        sunLight.position.set(50, 100, 50);
        sunLight.castShadow = true;
        sunLight.shadow.camera.left = -100;
        sunLight.shadow.camera.right = 100;
        sunLight.shadow.camera.top = 100;
        sunLight.shadow.camera.bottom = -100;
        sunLight.shadow.camera.far = 200;
        sunLight.shadow.mapSize.width = 2048;
        sunLight.shadow.mapSize.height = 2048;
        this.scene.add(sunLight);

        // Initialize Cannon.js physics
        this.world = new CANNON.World();
        this.world.gravity.set(0, -20, 0);
        this.world.broadphase = new CANNON.SAPBroadphase(this.world);
        this.world.defaultContactMaterial.friction = 0.4;

        // Create track
        this.track = new Track(this.scene, this.world);
        this.checkpoints = this.track.getCheckpoints();

        // Create car
        this.car = new Car(this.scene, this.world, { x: 0, y: 2, z: 0 });

        // Create AI opponents
        const aiStartPositions = [
            { x: -4, y: 2, z: -5 },
            { x: 4, y: 2, z: -5 },
            { x: -4, y: 2, z: -10 },
            { x: 4, y: 2, z: -10 }
        ];

        aiStartPositions.forEach((pos, index) => {
            const ai = new AIOpponent(
                this.scene,
                this.world,
                pos,
                this.track.getWaypoints(),
                index
            );
            this.aiOpponents.push(ai);
        });

        // Create particle system
        this.particleSystem = new ParticleSystem(this.scene);

        // Create audio manager
        this.audioManager = new AudioManager();

        // Position camera
        this.camera.position.set(0, 10, -20);
        this.camera.lookAt(0, 0, 0);
    }

    setupEventListeners() {
        // Keyboard
        window.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;

            if (e.key.toLowerCase() === 'c') {
                this.cameraMode = (this.cameraMode + 1) % 3;
            }

            if (e.key.toLowerCase() === 'r' && this.gameState === 'racing') {
                this.resetCar();
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });

        // Window resize
        window.addEventListener('resize', () => {
            this.camera.aspect = window.innerWidth / window.innerHeight;
            this.camera.updateProjectionMatrix();
            this.renderer.setSize(window.innerWidth, window.innerHeight);
        });

        // ESC key for pause
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.gameState === 'racing') {
                this.pauseGame();
            }
        }, true);
    }

    setupButtonCommunication() {
        // Initialize ButtonManager
        this.buttonManager = new ButtonManager(this.eventBus);

        // Register all buttons
        this.buttonManager.registerButton('startButton', {
            event: 'game:start'
        });

        this.buttonManager.registerButton('instructionsButton', {
            event: 'game:showInstructions'
        });

        this.buttonManager.registerButton('pauseButton', {
            event: 'game:pause',
            enabled: false
        });

        this.buttonManager.registerButton('resumeButton', {
            event: 'game:resume',
            enabled: false
        });

        this.buttonManager.registerButton('restartButton', {
            event: 'game:restart',
            enabled: false
        });

        this.buttonManager.registerButton('resumeMenuButton', {
            event: 'game:resume'
        });

        this.buttonManager.registerButton('restartMenuButton', {
            event: 'game:restart'
        });

        this.buttonManager.registerButton('quitButton', {
            event: 'game:quit'
        });

        // Set up event listeners for button events
        this.eventBus.on('game:start', () => this.startRace());
        this.eventBus.on('game:showInstructions', () => this.showInstructions());
        this.eventBus.on('game:pause', () => this.pauseGame());
        this.eventBus.on('game:resume', () => this.resumeGame());
        this.eventBus.on('game:restart', () => this.restartRace());
        this.eventBus.on('game:quit', () => this.quitToMenu());

        // Listen to button click events for debugging/logging
        this.eventBus.on('button:click', (data) => {
            console.log(`Button clicked: ${data.buttonId} (event: ${data.event})`);
        });

        // Listen to game state changes to update button states
        this.eventBus.on('game:stateChanged', (state) => {
            this.updateButtonStates(state);
        });
    }

    updateButtonStates(state) {
        switch (state) {
            case 'menu':
                this.buttonManager.enable('startButton');
                this.buttonManager.enable('instructionsButton');
                this.buttonManager.disable('pauseButton');
                this.buttonManager.disable('resumeButton');
                this.buttonManager.disable('restartButton');
                this.buttonManager.hide('pauseButton');
                this.buttonManager.hide('resumeButton');
                this.buttonManager.hide('restartButton');
                break;

            case 'racing':
                this.buttonManager.disable('startButton');
                this.buttonManager.disable('instructionsButton');
                this.buttonManager.enable('pauseButton');
                this.buttonManager.enable('restartButton');
                this.buttonManager.show('pauseButton');
                this.buttonManager.show('restartButton');
                this.buttonManager.hide('resumeButton');
                break;

            case 'paused':
                this.buttonManager.enable('resumeButton');
                this.buttonManager.enable('restartButton');
                this.buttonManager.disable('pauseButton');
                this.buttonManager.show('resumeButton');
                this.buttonManager.hide('pauseButton');
                break;

            case 'countdown':
                this.buttonManager.disable('startButton');
                this.buttonManager.disable('instructionsButton');
                this.buttonManager.disable('pauseButton');
                this.buttonManager.disable('resumeButton');
                this.buttonManager.disable('restartButton');
                break;

            case 'finished':
                this.buttonManager.disable('pauseButton');
                this.buttonManager.disable('resumeButton');
                this.buttonManager.enable('restartButton');
                break;
        }
    }

    showInstructions() {
        alert('CONTROLS:\n\nW/↑ - Accelerate\nS/↓ - Brake/Reverse\nA/← - Turn Left\nD/→ - Turn Right\nSPACE - Handbrake\nSHIFT - Boost\nC - Change Camera\nR - Reset Car\nESC - Pause');
    }

    pauseGame() {
        if (this.gameState !== 'racing') return;

        this.gameState = 'paused';
        this.pausedTime = performance.now();
        document.getElementById('pauseMenu').classList.remove('hidden');

        this.eventBus.emit('game:stateChanged', 'paused');
        console.log('Game paused');
    }

    resumeGame() {
        if (this.gameState !== 'paused') return;

        const pauseDuration = performance.now() - this.pausedTime;
        this.lapStartTime += pauseDuration;

        this.gameState = 'racing';
        document.getElementById('pauseMenu').classList.add('hidden');

        this.eventBus.emit('game:stateChanged', 'racing');
        console.log('Game resumed');
    }

    restartRace() {
        console.log('Restarting race...');
        location.reload();
    }

    quitToMenu() {
        console.log('Quitting to menu...');
        location.reload();
    }

    startRace() {
        document.getElementById('menu').classList.add('hidden');
        document.getElementById('hud').style.display = 'block';

        this.gameState = 'countdown';
        this.eventBus.emit('game:stateChanged', 'countdown');

        let count = 3;
        const countdownEl = document.getElementById('countdown');
        countdownEl.style.display = 'block';
        countdownEl.textContent = count;

        this.audioManager.playCountdown();

        const countdownInterval = setInterval(() => {
            count--;
            if (count > 0) {
                countdownEl.textContent = count;
                this.audioManager.playCountdown();
            } else if (count === 0) {
                countdownEl.textContent = 'GO!';
                this.audioManager.playGo();
                this.gameState = 'racing';
                this.lapStartTime = performance.now();
                this.eventBus.emit('game:stateChanged', 'racing');
            } else {
                countdownEl.style.display = 'none';
                clearInterval(countdownInterval);
            }
        }, 1000);

        this.animate();
    }

    resetCar() {
        this.car.reset({ x: 0, y: 2, z: 0 });
    }

    handleInput(deltaTime) {
        if (this.gameState !== 'racing' || this.gameState === 'paused') return;

        const input = {
            forward: this.keys['w'] || this.keys['arrowup'] || false,
            backward: this.keys['s'] || this.keys['arrowdown'] || false,
            left: this.keys['a'] || this.keys['arrowleft'] || false,
            right: this.keys['d'] || this.keys['arrowright'] || false,
            handbrake: this.keys[' '] || false,
            boost: this.keys['shift'] || false
        };

        // Handle boost
        if (input.boost && this.boost > 0) {
            this.boost = Math.max(0, this.boost - deltaTime * 30);
            this.car.applyBoost(1.5);
        } else {
            this.boost = Math.min(this.maxBoost, this.boost + deltaTime * 10);
        }

        this.car.handleInput(input, deltaTime);
    }

    updateCamera() {
        const carPosition = this.car.getPosition();
        const carRotation = this.car.getRotation();

        if (this.cameraMode === 0) {
            // Follow camera
            const offset = new THREE.Vector3(0, 4, -10);
            offset.applyQuaternion(carRotation);
            this.camera.position.copy(carPosition).add(offset);

            const lookAt = new THREE.Vector3(0, 1, 5);
            lookAt.applyQuaternion(carRotation);
            this.camera.lookAt(carPosition.clone().add(lookAt));
        } else if (this.cameraMode === 1) {
            // Chase camera (higher and further)
            const offset = new THREE.Vector3(0, 8, -15);
            offset.applyQuaternion(carRotation);
            this.camera.position.copy(carPosition).add(offset);
            this.camera.lookAt(carPosition);
        } else {
            // Cockpit camera
            const offset = new THREE.Vector3(0, 1.2, 1);
            offset.applyQuaternion(carRotation);
            this.camera.position.copy(carPosition).add(offset);

            const lookAt = new THREE.Vector3(0, 1, 10);
            lookAt.applyQuaternion(carRotation);
            this.camera.lookAt(carPosition.clone().add(lookAt));
        }
    }

    checkCheckpoints() {
        const carPos = this.car.getPosition();

        this.checkpoints.forEach((checkpoint, index) => {
            const distance = new THREE.Vector2(
                carPos.x - checkpoint.x,
                carPos.z - checkpoint.z
            ).length();

            if (distance < 10) {
                const expectedCheckpoint = (this.lastCheckpoint + 1) % this.checkpoints.length;

                if (index === expectedCheckpoint) {
                    this.lastCheckpoint = index;

                    // Completed a lap
                    if (index === 0 && this.currentLap > 0) {
                        const lapTime = performance.now() - this.lapStartTime;
                        this.lapTimes.push(lapTime);
                        this.currentLap++;
                        this.lapStartTime = performance.now();

                        this.audioManager.playLapComplete();

                        if (this.currentLap > this.totalLaps) {
                            this.finishRace();
                        }
                    }
                }
            }
        });
    }

    finishRace() {
        this.gameState = 'finished';
        this.eventBus.emit('game:stateChanged', 'finished');

        setTimeout(() => {
            const bestLap = Math.min(...this.lapTimes);
            const totalTime = this.lapTimes.reduce((a, b) => a + b, 0);
            alert(`RACE FINISHED!\n\nTotal Time: ${this.formatTime(totalTime)}\nBest Lap: ${this.formatTime(bestLap)}`);
            location.reload();
        }, 2000);
    }

    formatTime(ms) {
        const minutes = Math.floor(ms / 60000);
        const seconds = Math.floor((ms % 60000) / 1000);
        const milliseconds = Math.floor(ms % 1000);
        return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(3, '0')}`;
    }

    updateHUD() {
        const speed = this.car.getSpeed();
        const rpm = this.car.getRPM();
        const gear = this.car.getGear();

        document.getElementById('speedValue').textContent = Math.round(speed);
        document.getElementById('rpm').textContent = `RPM: ${Math.round(rpm)}`;
        document.getElementById('gear').textContent = gear;

        const currentTime = performance.now() - this.lapStartTime;
        document.getElementById('lapTime').textContent = this.formatTime(currentTime);
        document.getElementById('currentLap').textContent = `LAP ${Math.min(this.currentLap, this.totalLaps)}/${this.totalLaps}`;

        // Update position
        const positions = this.calculatePositions();
        const playerPosition = positions.findIndex(p => p.isPlayer) + 1;
        const suffix = ['th', 'st', 'nd', 'rd'][playerPosition] || 'th';
        document.getElementById('position').textContent = `${playerPosition}${suffix}`;

        // Update boost bar
        const boostPercent = (this.boost / this.maxBoost) * 100;
        document.getElementById('boostFill').style.width = `${boostPercent}%`;

        // Update minimap
        this.updateMinimap();
    }

    calculatePositions() {
        const racers = [
            { isPlayer: true, checkpoint: this.lastCheckpoint, position: this.car.getPosition() },
            ...this.aiOpponents.map((ai, index) => ({
                isPlayer: false,
                checkpoint: ai.currentCheckpoint,
                position: ai.getPosition()
            }))
        ];

        racers.sort((a, b) => {
            if (a.checkpoint !== b.checkpoint) {
                return b.checkpoint - a.checkpoint;
            }
            // If same checkpoint, compare distance to next checkpoint
            const nextCheckpoint = this.checkpoints[(a.checkpoint + 1) % this.checkpoints.length];
            const distA = new THREE.Vector2(a.position.x - nextCheckpoint.x, a.position.z - nextCheckpoint.z).length();
            const distB = new THREE.Vector2(b.position.x - nextCheckpoint.x, b.position.z - nextCheckpoint.z).length();
            return distA - distB;
        });

        return racers;
    }

    updateMinimap() {
        const canvas = document.getElementById('minimapCanvas');
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(0, 0, 200, 200);

        // Draw track outline (simplified)
        ctx.strokeStyle = '#00ff88';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(100, 100, 80, 0, Math.PI * 2);
        ctx.stroke();

        // Draw checkpoints
        this.checkpoints.forEach((cp, index) => {
            const x = 100 + (cp.x / 150) * 70;
            const y = 100 + (cp.z / 150) * 70;
            ctx.fillStyle = index === this.lastCheckpoint ? '#ffd700' : '#00ff88';
            ctx.beginPath();
            ctx.arc(x, y, 3, 0, Math.PI * 2);
            ctx.fill();
        });

        // Draw AI opponents
        this.aiOpponents.forEach(ai => {
            const pos = ai.getPosition();
            const x = 100 + (pos.x / 150) * 70;
            const y = 100 + (pos.z / 150) * 70;
            ctx.fillStyle = '#ff6b6b';
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fill();
        });

        // Draw player
        const carPos = this.car.getPosition();
        const x = 100 + (carPos.x / 150) * 70;
        const y = 100 + (carPos.z / 150) * 70;
        ctx.fillStyle = '#00ffff';
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
    }

    update(deltaTime) {
        // Update physics
        this.world.step(1 / 60, deltaTime, 3);

        // Handle input
        this.handleInput(deltaTime);

        // Update car
        this.car.update(deltaTime);

        // Update AI
        this.aiOpponents.forEach(ai => ai.update(deltaTime));

        // Update camera
        this.updateCamera();

        // Check checkpoints
        if (this.gameState === 'racing') {
            this.checkCheckpoints();
        }

        // Update particles
        const carVelocity = this.car.getVelocity();
        const speed = carVelocity.length();

        if (speed > 5) {
            const carPos = this.car.getPosition();
            const isDrifting = this.keys[' '] && speed > 10;

            // Dust particles
            if (Math.random() > 0.7) {
                this.particleSystem.createDustParticle(
                    carPos.x + (Math.random() - 0.5) * 2,
                    carPos.y - 0.5,
                    carPos.z + (Math.random() - 0.5) * 2
                );
            }

            // Tire smoke when drifting
            if (isDrifting && Math.random() > 0.5) {
                this.particleSystem.createSmokeParticle(
                    carPos.x + (Math.random() - 0.5) * 2,
                    carPos.y - 0.3,
                    carPos.z + (Math.random() - 0.5) * 2
                );
            }
        }

        this.particleSystem.update(deltaTime);

        // Update audio
        this.audioManager.updateEngine(this.car.getSpeed(), this.car.getRPM());

        // Update HUD
        if (this.gameState === 'racing') {
            this.updateHUD();
        }
    }

    animate() {
        requestAnimationFrame(() => this.animate());

        const currentTime = this.clock.getElapsedTime();
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;

        if (this.gameState === 'racing' && this.gameState !== 'paused') {
            this.update(Math.min(deltaTime, 0.1));
        }

        this.renderer.render(this.scene, this.camera);
    }
}

// Start the game
const game = new RacingGame();
