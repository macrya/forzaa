import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export class AIOpponent {
    constructor(scene, world, startPosition, waypoints, id) {
        this.scene = scene;
        this.world = world;
        this.startPosition = startPosition;
        this.waypoints = waypoints;
        this.id = id;
        this.currentWaypoint = 0;
        this.currentCheckpoint = 0;

        this.engineForce = 0;
        this.maxEngineForce = 1200 + Math.random() * 300; // Varied AI skill
        this.steeringValue = 0;
        this.maxSteeringValue = 0.45;

        this.speed = 0;

        this.createCar();
    }

    createCar() {
        // Visual car body
        const carGroup = new THREE.Group();

        // Main body - different colors for each AI
        const colors = [0x00ff00, 0x0000ff, 0xffff00, 0xff00ff];
        const bodyColor = colors[this.id % colors.length];

        const bodyGeometry = new THREE.BoxGeometry(2, 0.8, 4);
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: bodyColor,
            metalness: 0.8,
            roughness: 0.2
        });
        const bodyMesh = new THREE.Mesh(bodyGeometry, bodyMaterial);
        bodyMesh.position.y = 0;
        bodyMesh.castShadow = true;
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

        // Wheels
        const wheelGeometry = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 16);
        const wheelMaterial = new THREE.MeshStandardMaterial({
            color: 0x333333,
            metalness: 0.5,
            roughness: 0.7
        });

        this.wheels = [];
        const wheelPositions = [
            { x: -1.1, y: -0.4, z: 1.3 },
            { x: 1.1, y: -0.4, z: 1.3 },
            { x: -1.1, y: -0.4, z: -1.3 },
            { x: 1.1, y: -0.4, z: -1.3 }
        ];

        wheelPositions.forEach(pos => {
            const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(pos.x, pos.y, pos.z);
            wheel.castShadow = true;
            this.wheels.push(wheel);
            carGroup.add(wheel);
        });

        this.mesh = carGroup;
        this.scene.add(this.mesh);

        // Physics body
        const chassisShape = new CANNON.Box(new CANNON.Vec3(1, 0.4, 2));
        this.chassisBody = new CANNON.Body({
            mass: 150,
            position: new CANNON.Vec3(this.startPosition.x, this.startPosition.y, this.startPosition.z),
            shape: chassisShape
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
    }

    update(deltaTime) {
        // AI navigation
        const carPos = this.getPosition();
        const targetWaypoint = this.waypoints[this.currentWaypoint];

        if (!targetWaypoint) return;

        const targetVector = new THREE.Vector3(
            targetWaypoint.x - carPos.x,
            0,
            targetWaypoint.z - carPos.z
        );

        const distanceToWaypoint = targetVector.length();

        // Check if reached waypoint
        if (distanceToWaypoint < 15) {
            this.currentWaypoint = (this.currentWaypoint + 1) % this.waypoints.length;
            if (this.currentWaypoint === 0) {
                this.currentCheckpoint = (this.currentCheckpoint + 1);
            }
        }

        // Calculate steering
        targetVector.normalize();

        // Get car forward direction
        const carForward = new THREE.Vector3(0, 0, 1);
        const carRotation = this.getRotation();
        carForward.applyQuaternion(carRotation);
        carForward.y = 0;
        carForward.normalize();

        // Calculate angle to target
        const cross = new THREE.Vector3().crossVectors(carForward, targetVector);
        const dot = carForward.dot(targetVector);
        const angle = Math.acos(Math.max(-1, Math.min(1, dot)));

        // Determine steering direction
        const steerDirection = cross.y > 0 ? 1 : -1;

        // Apply steering with smoothing
        const targetSteering = Math.min(angle * 2, this.maxSteeringValue) * steerDirection;
        this.steeringValue += (targetSteering - this.steeringValue) * deltaTime * 3;

        this.vehicle.setSteeringValue(this.steeringValue, 0);
        this.vehicle.setSteeringValue(this.steeringValue, 1);

        // Apply throttle (reduce speed in tight turns)
        const turnIntensity = Math.abs(this.steeringValue) / this.maxSteeringValue;
        const throttleMultiplier = 1 - (turnIntensity * 0.4);
        this.engineForce = this.maxEngineForce * throttleMultiplier;

        this.vehicle.applyEngineForce(this.engineForce, 2);
        this.vehicle.applyEngineForce(this.engineForce, 3);

        // Update mesh position
        this.mesh.position.copy(this.chassisBody.position);
        this.mesh.quaternion.copy(this.chassisBody.quaternion);

        // Update wheels
        this.vehicle.wheelInfos.forEach((wheel, index) => {
            this.vehicle.updateWheelTransform(index);
            const transform = wheel.worldTransform;
            const wheelMesh = this.wheels[index];
            wheelMesh.position.copy(transform.position);
            wheelMesh.quaternion.copy(transform.quaternion);
        });

        // Calculate speed
        const velocity = this.chassisBody.velocity;
        this.speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z) * 3.6;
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
}
