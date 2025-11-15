import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export class Car {
    constructor(scene, world, startPosition) {
        this.scene = scene;
        this.world = world;
        this.startPosition = startPosition;

        // Physics properties
        this.engineForce = 0;
        this.maxEngineForce = 1500;
        this.maxReverseForce = 800;
        this.steeringValue = 0;
        this.maxSteeringValue = 0.5;
        this.brakingForce = 0;
        this.maxBrakingForce = 100;

        // Car stats
        this.speed = 0;
        this.rpm = 0;
        this.gear = 'N';

        // Boost
        this.boostMultiplier = 1;

        this.createCar();
    }

    createCar() {
        // Visual car body
        const carGroup = new THREE.Group();

        // Main body
        const bodyGeometry = new THREE.BoxGeometry(2, 0.8, 4);
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: 0xff0000,
            metalness: 0.8,
            roughness: 0.2
        });
        const bodyMesh = new THREE.Mesh(bodyGeometry, bodyMaterial);
        bodyMesh.position.y = 0;
        bodyMesh.castShadow = true;
        bodyMesh.receiveShadow = true;
        carGroup.add(bodyMesh);

        // Cabin
        const cabinGeometry = new THREE.BoxGeometry(1.6, 0.6, 2);
        const cabinMaterial = new THREE.MeshStandardMaterial({
            color: 0x222222,
            metalness: 0.6,
            roughness: 0.4
        });
        const cabinMesh = new THREE.Mesh(cabinGeometry, cabinMaterial);
        cabinMesh.position.set(0, 0.7, 0.2);
        cabinMesh.castShadow = true;
        carGroup.add(cabinMesh);

        // Windows
        const windowMaterial = new THREE.MeshStandardMaterial({
            color: 0x4488ff,
            metalness: 0.9,
            roughness: 0.1,
            transparent: true,
            opacity: 0.5
        });

        // Front window
        const frontWindowGeometry = new THREE.BoxGeometry(1.4, 0.4, 0.1);
        const frontWindow = new THREE.Mesh(frontWindowGeometry, windowMaterial);
        frontWindow.position.set(0, 0.8, 1.1);
        frontWindow.rotation.x = -0.3;
        carGroup.add(frontWindow);

        // Rear window
        const rearWindow = new THREE.Mesh(frontWindowGeometry, windowMaterial);
        rearWindow.position.set(0, 0.8, -0.7);
        rearWindow.rotation.x = 0.3;
        carGroup.add(rearWindow);

        // Wheels (visual)
        const wheelGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 16);
        const wheelMaterial = new THREE.MeshStandardMaterial({
            color: 0x333333,
            metalness: 0.5,
            roughness: 0.7
        });

        this.wheels = [];
        const wheelPositions = [
            { x: -1.1, y: -0.4, z: 1.3 },  // Front left
            { x: 1.1, y: -0.4, z: 1.3 },   // Front right
            { x: -1.1, y: -0.4, z: -1.3 }, // Rear left
            { x: 1.1, y: -0.4, z: -1.3 }   // Rear right
        ];

        wheelPositions.forEach(pos => {
            const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(pos.x, pos.y, pos.z);
            wheel.castShadow = true;
            this.wheels.push(wheel);
            carGroup.add(wheel);
        });

        // Headlights
        const headlightGeometry = new THREE.SphereGeometry(0.15, 8, 8);
        const headlightMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffaa,
            emissive: 0xffffaa,
            emissiveIntensity: 1
        });

        const leftHeadlight = new THREE.Mesh(headlightGeometry, headlightMaterial);
        leftHeadlight.position.set(-0.6, 0.1, 2);
        carGroup.add(leftHeadlight);

        const rightHeadlight = new THREE.Mesh(headlightGeometry, headlightMaterial);
        rightHeadlight.position.set(0.6, 0.1, 2);
        carGroup.add(rightHeadlight);

        // Tail lights
        const taillightMaterial = new THREE.MeshStandardMaterial({
            color: 0xff0000,
            emissive: 0xff0000,
            emissiveIntensity: 0.5
        });

        const leftTaillight = new THREE.Mesh(headlightGeometry, taillightMaterial);
        leftTaillight.position.set(-0.6, 0.1, -2);
        carGroup.add(leftTaillight);

        const rightTaillight = new THREE.Mesh(headlightGeometry, taillightMaterial);
        rightTaillight.position.set(0.6, 0.1, -2);
        carGroup.add(rightTaillight);

        // Spoiler
        const spoilerGeometry = new THREE.BoxGeometry(1.8, 0.1, 0.6);
        const spoiler = new THREE.Mesh(spoilerGeometry, bodyMaterial);
        spoiler.position.set(0, 0.6, -1.8);
        carGroup.add(spoiler);

        const spoilerSupportGeometry = new THREE.BoxGeometry(0.1, 0.4, 0.1);
        const spoilerSupport1 = new THREE.Mesh(spoilerSupportGeometry, bodyMaterial);
        spoilerSupport1.position.set(-0.7, 0.4, -1.8);
        carGroup.add(spoilerSupport1);

        const spoilerSupport2 = new THREE.Mesh(spoilerSupportGeometry, bodyMaterial);
        spoilerSupport2.position.set(0.7, 0.4, -1.8);
        carGroup.add(spoilerSupport2);

        this.mesh = carGroup;
        this.scene.add(this.mesh);

        // Physics body - using a box shape
        const chassisShape = new CANNON.Box(new CANNON.Vec3(1, 0.4, 2));
        this.chassisBody = new CANNON.Body({
            mass: 150,
            position: new CANNON.Vec3(this.startPosition.x, this.startPosition.y, this.startPosition.z),
            shape: chassisShape,
            material: new CANNON.Material()
        });

        this.chassisBody.linearDamping = 0.3;
        this.chassisBody.angularDamping = 0.3;

        // Create vehicle
        this.vehicle = new CANNON.RaycastVehicle({
            chassisBody: this.chassisBody,
            indexRightAxis: 0,
            indexUpAxis: 1,
            indexForwardAxis: 2
        });

        const wheelOptions = {
            radius: 0.4,
            directionLocal: new CANNON.Vec3(0, -1, 0),
            suspensionStiffness: 40,
            suspensionRestLength: 0.3,
            frictionSlip: 3,
            dampingRelaxation: 2.3,
            dampingCompression: 4.4,
            maxSuspensionForce: 100000,
            rollInfluence: 0.01,
            axleLocal: new CANNON.Vec3(1, 0, 0),
            chassisConnectionPointLocal: new CANNON.Vec3(1, 1, 1),
            maxSuspensionTravel: 0.3,
            customSlidingRotationalSpeed: -30,
            useCustomSlidingRotationalSpeed: true
        };

        wheelOptions.chassisConnectionPointLocal.set(-1, 0, 1.3);
        this.vehicle.addWheel(wheelOptions);

        wheelOptions.chassisConnectionPointLocal.set(1, 0, 1.3);
        this.vehicle.addWheel(wheelOptions);

        wheelOptions.chassisConnectionPointLocal.set(-1, 0, -1.3);
        this.vehicle.addWheel(wheelOptions);

        wheelOptions.chassisConnectionPointLocal.set(1, 0, -1.3);
        this.vehicle.addWheel(wheelOptions);

        this.vehicle.addToWorld(this.world);

        // Wheel bodies for collision
        this.wheelBodies = [];
        this.vehicle.wheelInfos.forEach((wheel) => {
            const cylinderShape = new CANNON.Cylinder(wheel.radius, wheel.radius, wheel.radius / 2, 20);
            const wheelBody = new CANNON.Body({
                mass: 1,
                material: new CANNON.Material()
            });
            const quaternion = new CANNON.Quaternion();
            quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), Math.PI / 2);
            wheelBody.addShape(cylinderShape, new CANNON.Vec3(), quaternion);
            this.wheelBodies.push(wheelBody);
        });
    }

    handleInput(input, deltaTime) {
        // Reset forces
        this.brakingForce = 0;
        this.engineForce = 0;

        // Acceleration
        if (input.forward) {
            this.engineForce = this.maxEngineForce * this.boostMultiplier;
            this.gear = this.calculateGear();
        } else if (input.backward) {
            if (this.speed > 1) {
                this.brakingForce = this.maxBrakingForce;
                this.gear = 'B';
            } else {
                this.engineForce = -this.maxReverseForce;
                this.gear = 'R';
            }
        } else {
            this.gear = 'N';
        }

        // Steering
        const steeringSpeed = 2.5;
        if (input.left) {
            this.steeringValue = Math.min(this.steeringValue + deltaTime * steeringSpeed, this.maxSteeringValue);
        } else if (input.right) {
            this.steeringValue = Math.max(this.steeringValue - deltaTime * steeringSpeed, -this.maxSteeringValue);
        } else {
            // Return to center
            if (Math.abs(this.steeringValue) > 0.01) {
                this.steeringValue *= 0.9;
            } else {
                this.steeringValue = 0;
            }
        }

        // Handbrake
        if (input.handbrake) {
            this.brakingForce = this.maxBrakingForce * 1.5;
            // Reduce rear wheel friction for drifting
            this.vehicle.wheelInfos[2].frictionSlip = 1;
            this.vehicle.wheelInfos[3].frictionSlip = 1;
        } else {
            this.vehicle.wheelInfos[2].frictionSlip = 3;
            this.vehicle.wheelInfos[3].frictionSlip = 3;
        }

        // Apply forces to vehicle
        this.vehicle.applyEngineForce(this.engineForce, 2);
        this.vehicle.applyEngineForce(this.engineForce, 3);

        this.vehicle.setBrake(this.brakingForce, 0);
        this.vehicle.setBrake(this.brakingForce, 1);
        this.vehicle.setBrake(this.brakingForce, 2);
        this.vehicle.setBrake(this.brakingForce, 3);

        this.vehicle.setSteeringValue(this.steeringValue, 0);
        this.vehicle.setSteeringValue(this.steeringValue, 1);

        // Reset boost multiplier
        this.boostMultiplier = 1;
    }

    calculateGear() {
        if (this.speed < 20) return '1';
        if (this.speed < 40) return '2';
        if (this.speed < 60) return '3';
        if (this.speed < 80) return '4';
        if (this.speed < 100) return '5';
        return '6';
    }

    applyBoost(multiplier) {
        this.boostMultiplier = multiplier;
    }

    update(deltaTime) {
        // Update mesh position from physics
        this.mesh.position.copy(this.chassisBody.position);
        this.mesh.quaternion.copy(this.chassisBody.quaternion);

        // Update wheel positions and rotations
        this.vehicle.wheelInfos.forEach((wheel, index) => {
            this.vehicle.updateWheelTransform(index);
            const transform = wheel.worldTransform;
            const wheelMesh = this.wheels[index];

            wheelMesh.position.copy(transform.position);
            wheelMesh.quaternion.copy(transform.quaternion);
        });

        // Calculate speed
        const velocity = this.chassisBody.velocity;
        this.speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z) * 3.6; // km/h

        // Calculate RPM (simplified)
        this.rpm = Math.min(8000, (this.speed * 80) + Math.abs(this.engineForce) * 2);
    }

    reset(position) {
        this.chassisBody.position.set(position.x, position.y, position.z);
        this.chassisBody.quaternion.set(0, 0, 0, 1);
        this.chassisBody.velocity.set(0, 0, 0);
        this.chassisBody.angularVelocity.set(0, 0, 0);
    }

    getPosition() {
        return new THREE.Vector3(
            this.chassisBody.position.x,
            this.chassisBody.position.y,
            this.chassisBody.position.z
        );
    }

    getRotation() {
        return new THREE.Quaternion(
            this.chassisBody.quaternion.x,
            this.chassisBody.quaternion.y,
            this.chassisBody.quaternion.z,
            this.chassisBody.quaternion.w
        );
    }

    getVelocity() {
        return this.chassisBody.velocity;
    }

    getSpeed() {
        return this.speed;
    }

    getRPM() {
        return this.rpm;
    }

    getGear() {
        return this.gear;
    }
}
