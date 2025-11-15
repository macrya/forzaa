import * as THREE from 'three';

class Particle {
    constructor(mesh, velocity, lifetime) {
        this.mesh = mesh;
        this.velocity = velocity;
        this.lifetime = lifetime;
        this.age = 0;
    }

    update(deltaTime) {
        this.age += deltaTime;
        this.mesh.position.add(this.velocity.clone().multiplyScalar(deltaTime));

        // Fade out
        const lifeRatio = this.age / this.lifetime;
        this.mesh.material.opacity = 1 - lifeRatio;

        // Slow down
        this.velocity.multiplyScalar(0.95);

        return this.age < this.lifetime;
    }
}

export class ParticleSystem {
    constructor(scene) {
        this.scene = scene;
        this.particles = [];
        this.maxParticles = 500;
    }

    createDustParticle(x, y, z) {
        if (this.particles.length >= this.maxParticles) {
            this.removeOldestParticle();
        }

        const geometry = new THREE.SphereGeometry(0.1, 4, 4);
        const material = new THREE.MeshBasicMaterial({
            color: 0xccaa88,
            transparent: true,
            opacity: 0.6
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);

        this.scene.add(mesh);

        const velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 2,
            Math.random() * 2,
            (Math.random() - 0.5) * 2
        );

        const particle = new Particle(mesh, velocity, 1.0);
        this.particles.push(particle);
    }

    createSmokeParticle(x, y, z) {
        if (this.particles.length >= this.maxParticles) {
            this.removeOldestParticle();
        }

        const geometry = new THREE.SphereGeometry(0.3, 6, 6);
        const material = new THREE.MeshBasicMaterial({
            color: 0x666666,
            transparent: true,
            opacity: 0.5
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);

        this.scene.add(mesh);

        const velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 3,
            Math.random() * 1 + 0.5,
            (Math.random() - 0.5) * 3
        );

        const particle = new Particle(mesh, velocity, 2.0);
        this.particles.push(particle);
    }

    createSparkParticle(x, y, z) {
        if (this.particles.length >= this.maxParticles) {
            this.removeOldestParticle();
        }

        const geometry = new THREE.SphereGeometry(0.05, 4, 4);
        const material = new THREE.MeshBasicMaterial({
            color: 0xffaa00,
            transparent: true,
            opacity: 1.0
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(x, y, z);

        this.scene.add(mesh);

        const velocity = new THREE.Vector3(
            (Math.random() - 0.5) * 5,
            Math.random() * 3,
            (Math.random() - 0.5) * 5
        );

        const particle = new Particle(mesh, velocity, 0.5);
        this.particles.push(particle);
    }

    removeOldestParticle() {
        const particle = this.particles.shift();
        if (particle) {
            this.scene.remove(particle.mesh);
            particle.mesh.geometry.dispose();
            particle.mesh.material.dispose();
        }
    }

    update(deltaTime) {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const particle = this.particles[i];
            const isAlive = particle.update(deltaTime);

            if (!isAlive) {
                this.scene.remove(particle.mesh);
                particle.mesh.geometry.dispose();
                particle.mesh.material.dispose();
                this.particles.splice(i, 1);
            }
        }
    }
}
