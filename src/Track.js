import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export class Track {
    constructor(scene, world) {
        this.scene = scene;
        this.world = world;
        this.checkpoints = [];
        this.waypoints = [];

        this.createTrack();
        this.createEnvironment();
    }

    createTrack() {
        // Ground plane
        const groundGeometry = new THREE.PlaneGeometry(500, 500);
        const groundMaterial = new THREE.MeshStandardMaterial({
            color: 0x228b22,
            roughness: 0.8
        });
        const ground = new THREE.Mesh(groundGeometry, groundMaterial);
        ground.rotation.x = -Math.PI / 2;
        ground.receiveShadow = true;
        this.scene.add(ground);

        // Physics ground
        const groundShape = new CANNON.Plane();
        const groundBody = new CANNON.Body({
            mass: 0,
            shape: groundShape,
            material: new CANNON.Material()
        });
        groundBody.quaternion.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2);
        this.world.addBody(groundBody);

        // Create racing circuit - Figure-8 style track
        this.createCircuitTrack();
    }

    createCircuitTrack() {
        const trackWidth = 15;
        const segments = 64;
        const radius = 80;

        // Generate track path (figure-8 shape)
        const trackPoints = [];
        for (let i = 0; i <= segments; i++) {
            const t = (i / segments) * Math.PI * 2;
            const x = radius * Math.sin(t);
            const z = radius * Math.sin(t) * Math.cos(t);
            trackPoints.push(new THREE.Vector3(x, 0.1, z));
        }

        // Create track surface
        for (let i = 0; i < trackPoints.length - 1; i++) {
            const point1 = trackPoints[i];
            const point2 = trackPoints[i + 1];

            const direction = new THREE.Vector3().subVectors(point2, point1);
            const length = direction.length();
            const perpendicular = new THREE.Vector3(-direction.z, 0, direction.x).normalize();

            // Track segment
            const segmentGeometry = new THREE.BoxGeometry(trackWidth, 0.2, length);
            const segmentMaterial = new THREE.MeshStandardMaterial({
                color: 0x333333,
                roughness: 0.6
            });
            const segment = new THREE.Mesh(segmentGeometry, segmentMaterial);

            segment.position.copy(point1).add(direction.multiplyScalar(0.5));
            segment.lookAt(point2.x, point1.y, point2.z);
            segment.receiveShadow = true;
            this.scene.add(segment);

            // Physics body for track
            const trackShape = new CANNON.Box(new CANNON.Vec3(trackWidth / 2, 0.1, length / 2));
            const trackBody = new CANNON.Body({
                mass: 0,
                shape: trackShape
            });
            trackBody.position.copy(segment.position);
            trackBody.quaternion.copy(segment.quaternion);
            this.world.addBody(trackBody);

            // Add white lines
            if (i % 4 === 0) {
                const lineGeometry = new THREE.BoxGeometry(1, 0.21, length);
                const lineMaterial = new THREE.MeshStandardMaterial({
                    color: 0xffffff
                });
                const line = new THREE.Mesh(lineGeometry, lineMaterial);
                line.position.copy(segment.position);
                line.rotation.copy(segment.rotation);
                this.scene.add(line);
            }

            // Add curbs
            const curbHeight = 0.3;
            const curbWidth = 1;

            // Left curb
            const leftCurbGeometry = new THREE.BoxGeometry(curbWidth, curbHeight, length);
            const curbMaterial = new THREE.MeshStandardMaterial({
                color: i % 2 === 0 ? 0xff0000 : 0xffffff
            });
            const leftCurb = new THREE.Mesh(leftCurbGeometry, curbMaterial);
            const leftOffset = perpendicular.clone().multiplyScalar(trackWidth / 2);
            leftCurb.position.copy(segment.position).add(leftOffset);
            leftCurb.position.y += curbHeight / 2;
            leftCurb.rotation.copy(segment.rotation);
            this.scene.add(leftCurb);

            // Right curb
            const rightCurb = new THREE.Mesh(leftCurbGeometry, curbMaterial.clone());
            const rightOffset = perpendicular.clone().multiplyScalar(-trackWidth / 2);
            rightCurb.position.copy(segment.position).add(rightOffset);
            rightCurb.position.y += curbHeight / 2;
            rightCurb.rotation.copy(segment.rotation);
            this.scene.add(rightCurb);
        }

        // Create checkpoints (8 checkpoints around the track)
        const checkpointInterval = Math.floor(segments / 8);
        for (let i = 0; i < segments; i += checkpointInterval) {
            const point = trackPoints[i];
            this.checkpoints.push({ x: point.x, y: point.y, z: point.z });
            this.waypoints.push({ x: point.x, y: point.y, z: point.z });

            // Visual checkpoint marker (only for start/finish)
            if (i === 0) {
                const markerGeometry = new THREE.BoxGeometry(trackWidth, 0.3, 1);
                const markerMaterial = new THREE.MeshStandardMaterial({
                    color: 0xffd700,
                    emissive: 0xffd700,
                    emissiveIntensity: 0.5
                });
                const marker = new THREE.Mesh(markerGeometry, markerMaterial);
                marker.position.set(point.x, 0.3, point.z);
                this.scene.add(marker);

                // Start/finish banner
                const bannerGeometry = new THREE.BoxGeometry(trackWidth, 5, 0.5);
                const bannerMaterial = new THREE.MeshStandardMaterial({
                    color: 0xffffff,
                    transparent: true,
                    opacity: 0.8
                });
                const banner = new THREE.Mesh(bannerGeometry, bannerMaterial);
                banner.position.set(point.x, 3, point.z);
                this.scene.add(banner);

                // Checkered pattern on banner
                const checkeredTexture = this.createCheckeredTexture();
                bannerMaterial.map = checkeredTexture;
                bannerMaterial.needsUpdate = true;
            }
        }

        // Add barriers around the track
        this.createBarriers(trackPoints, trackWidth);
    }

    createCheckeredTexture() {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const ctx = canvas.getContext('2d');

        const squareSize = 32;
        for (let x = 0; x < 8; x++) {
            for (let y = 0; y < 8; y++) {
                ctx.fillStyle = (x + y) % 2 === 0 ? '#000000' : '#ffffff';
                ctx.fillRect(x * squareSize, y * squareSize, squareSize, squareSize);
            }
        }

        const texture = new THREE.CanvasTexture(canvas);
        return texture;
    }

    createBarriers(trackPoints, trackWidth) {
        const barrierHeight = 2;
        const barrierWidth = 1;
        const barrierDistance = trackWidth / 2 + 3;

        for (let i = 0; i < trackPoints.length - 1; i += 3) {
            const point1 = trackPoints[i];
            const point2 = trackPoints[i + 1];

            const direction = new THREE.Vector3().subVectors(point2, point1);
            const perpendicular = new THREE.Vector3(-direction.z, 0, direction.x).normalize();

            // Left barrier
            const barrierGeometry = new THREE.BoxGeometry(barrierWidth, barrierHeight, 3);
            const barrierMaterial = new THREE.MeshStandardMaterial({
                color: i % 6 === 0 ? 0xff0000 : 0xeeeeee,
                roughness: 0.7
            });

            const leftBarrier = new THREE.Mesh(barrierGeometry, barrierMaterial);
            const leftOffset = perpendicular.clone().multiplyScalar(barrierDistance);
            leftBarrier.position.copy(point1).add(leftOffset);
            leftBarrier.position.y = barrierHeight / 2;
            leftBarrier.lookAt(point2.x + leftOffset.x, leftBarrier.position.y, point2.z + leftOffset.z);
            leftBarrier.castShadow = true;
            this.scene.add(leftBarrier);

            // Right barrier
            const rightBarrier = new THREE.Mesh(barrierGeometry, barrierMaterial.clone());
            const rightOffset = perpendicular.clone().multiplyScalar(-barrierDistance);
            rightBarrier.position.copy(point1).add(rightOffset);
            rightBarrier.position.y = barrierHeight / 2;
            rightBarrier.lookAt(point2.x + rightOffset.x, rightBarrier.position.y, point2.z + rightOffset.z);
            rightBarrier.castShadow = true;
            this.scene.add(rightBarrier);

            // Physics barriers
            const barrierShape = new CANNON.Box(new CANNON.Vec3(barrierWidth / 2, barrierHeight / 2, 1.5));

            const leftBarrierBody = new CANNON.Body({
                mass: 0,
                shape: barrierShape
            });
            leftBarrierBody.position.copy(leftBarrier.position);
            leftBarrierBody.quaternion.copy(leftBarrier.quaternion);
            this.world.addBody(leftBarrierBody);

            const rightBarrierBody = new CANNON.Body({
                mass: 0,
                shape: barrierShape
            });
            rightBarrierBody.position.copy(rightBarrier.position);
            rightBarrierBody.quaternion.copy(rightBarrier.quaternion);
            this.world.addBody(rightBarrierBody);
        }
    }

    createEnvironment() {
        // Trees
        for (let i = 0; i < 50; i++) {
            const angle = Math.random() * Math.PI * 2;
            const distance = 120 + Math.random() * 80;
            const x = Math.cos(angle) * distance;
            const z = Math.sin(angle) * distance;

            this.createTree(x, z);
        }

        // Buildings in the distance
        for (let i = 0; i < 10; i++) {
            const angle = Math.random() * Math.PI * 2;
            const distance = 200 + Math.random() * 100;
            const x = Math.cos(angle) * distance;
            const z = Math.sin(angle) * distance;

            this.createBuilding(x, z);
        }

        // Grandstands near start/finish
        this.createGrandstand(30, -20);
        this.createGrandstand(-30, -20);

        // Clouds
        for (let i = 0; i < 30; i++) {
            const x = (Math.random() - 0.5) * 500;
            const y = 40 + Math.random() * 20;
            const z = (Math.random() - 0.5) * 500;
            this.createCloud(x, y, z);
        }
    }

    createTree(x, z) {
        // Trunk
        const trunkGeometry = new THREE.CylinderGeometry(0.5, 0.7, 5, 8);
        const trunkMaterial = new THREE.MeshStandardMaterial({
            color: 0x8b4513,
            roughness: 0.9
        });
        const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
        trunk.position.set(x, 2.5, z);
        trunk.castShadow = true;
        this.scene.add(trunk);

        // Foliage
        const foliageGeometry = new THREE.SphereGeometry(3, 8, 8);
        const foliageMaterial = new THREE.MeshStandardMaterial({
            color: 0x228b22,
            roughness: 0.8
        });
        const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
        foliage.position.set(x, 7, z);
        foliage.castShadow = true;
        this.scene.add(foliage);
    }

    createBuilding(x, z) {
        const height = 20 + Math.random() * 40;
        const width = 10 + Math.random() * 15;
        const depth = 10 + Math.random() * 15;

        const buildingGeometry = new THREE.BoxGeometry(width, height, depth);
        const buildingMaterial = new THREE.MeshStandardMaterial({
            color: new THREE.Color(0.5 + Math.random() * 0.3, 0.5 + Math.random() * 0.3, 0.5 + Math.random() * 0.3),
            roughness: 0.7
        });
        const building = new THREE.Mesh(buildingGeometry, buildingMaterial);
        building.position.set(x, height / 2, z);
        building.castShadow = true;
        this.scene.add(building);
    }

    createGrandstand(x, z) {
        const standGeometry = new THREE.BoxGeometry(40, 8, 10);
        const standMaterial = new THREE.MeshStandardMaterial({
            color: 0x555555,
            roughness: 0.6
        });
        const stand = new THREE.Mesh(standGeometry, standMaterial);
        stand.position.set(x, 4, z);
        stand.castShadow = true;
        this.scene.add(stand);

        // Seats
        const seatGeometry = new THREE.BoxGeometry(38, 1, 8);
        for (let i = 0; i < 5; i++) {
            const seatMaterial = new THREE.MeshStandardMaterial({
                color: i % 2 === 0 ? 0xff0000 : 0x0000ff
            });
            const seat = new THREE.Mesh(seatGeometry, seatMaterial);
            seat.position.set(x, 1 + i * 1.5, z);
            this.scene.add(seat);
        }
    }

    createCloud(x, y, z) {
        const cloudGeometry = new THREE.SphereGeometry(5 + Math.random() * 5, 8, 8);
        const cloudMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.7,
            roughness: 1
        });
        const cloud = new THREE.Mesh(cloudGeometry, cloudMaterial);
        cloud.position.set(x, y, z);
        this.scene.add(cloud);
    }

    getCheckpoints() {
        return this.checkpoints;
    }

    getWaypoints() {
        return this.waypoints;
    }
}
