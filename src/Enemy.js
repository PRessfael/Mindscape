import * as THREE from 'three'
import * as CANNON from 'cannon-es'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { world, playerMaterial } from './physics.js'
import chaseMusic from '../static/sounds/chased.mp3'

// Reuse math objects for performance
const dummy = new THREE.Object3D()
const dummyMatrix = new THREE.Matrix4()
const targetQuaternion = new THREE.Quaternion()

export class Enemy {
    constructor(scene) {
        this.scene = scene
        this.mesh = null
        this.body = null
        this.mixer = null
        this.loaded = false

        this.chaseSound = new Audio(chaseMusic)
        this.chaseSound.loop = true
        this.chaseSound.volume = 0.15
        
        // AI Settings
        this.state = 'PATROL' 
        this.spawnPoint = new THREE.Vector3(3.55, 0, 31.95)
        this.patrolTarget = new THREE.Vector3()
        this.breadcrumbs = [] // Memory of player path
        
        this.load()
    }

    load() {
        const loader = new GLTFLoader()
        loader.load('/models/enemy.glb', (gltf) => {
            this.mesh = gltf.scene
            this.mesh.scale.set(1.1, 1.1, 1.1)

            // Initial Patrol Target (Just nearby)
            this.patrolTarget.set(this.spawnPoint.x + 2, 0, this.spawnPoint.z)

            // Physics
            const shape = new CANNON.Box(new CANNON.Vec3(0.4, 1, 0.4))
            this.body = new CANNON.Body({ mass: 5, shape: shape, material: playerMaterial })
            this.body.position.set(this.spawnPoint.x, 2, this.spawnPoint.z)
            this.body.fixedRotation = true
            this.body.updateMassProperties()
            world.addBody(this.body)

            // Visuals
            this.mesh.traverse((c) => {
                if(c.isMesh) {
                    c.castShadow = true; c.receiveShadow = true;
                    c.material.emissive = new THREE.Color(0x333333)
                    c.material.emissiveIntensity = 0.1
                    c.frustumCulled = false
                }
            })
            this.scene.add(this.mesh)

            // Animation
            this.mixer = new THREE.AnimationMixer(this.mesh)
            if(gltf.animations.length > 0) {
                this.mixer.clipAction(gltf.animations[0]).play()
            }

            this.loaded = true
        })
    }

    setChaseMode(isActive) {
        if (isActive) {
            if (this.chaseSound.paused) {
                this.chaseSound.currentTime = 0
                this.chaseSound.play().catch(() => {})
            }
        } else {
            this.chaseSound.pause()
            this.chaseSound.currentTime = 0
        }
    }

    update(dt, playerBody) {
        if(!this.loaded) return

        const enemyPos = new THREE.Vector3(this.body.position.x, 0.5, this.body.position.z)
        const playerPos = new THREE.Vector3(playerBody.position.x, 0.5, playerBody.position.z)
        let targetPos = new THREE.Vector3()
        let speed = 2

        // --- VISION CHECK ---
        const distToPlayer = enemyPos.distanceTo(playerPos)
        const dirToPlayer = new THREE.Vector3().subVectors(playerPos, enemyPos).normalize()
        const ray = new THREE.Raycaster(enemyPos, dirToPlayer, 0, 15) 
        const hits = ray.intersectObjects(this.scene.children.filter(o => o !== this.mesh), true)
        
        let canSeePlayer = false
        if(distToPlayer < 15) {
            if(hits.length === 0 || hits[0].distance > distToPlayer) {
               canSeePlayer = true
            }
        }

        if (canSeePlayer) {
            this.state = 'CHASE'
            targetPos.copy(playerPos)
            this.setChaseMode(true)
            // Reset trail to current player pos
            this.breadcrumbs = [ new THREE.Vector3().copy(playerPos) ]
            speed = 4.0
            if(this.mixer) this.mixer.timeScale = 2.0
        } 
        else if (this.state === 'CHASE') {
            // LOST PLAYER: Follow Scent Trail
            const lastCrumb = this.breadcrumbs[this.breadcrumbs.length - 1]
            if (lastCrumb && lastCrumb.distanceTo(playerPos) > 1.0) {
                this.breadcrumbs.push(new THREE.Vector3().copy(playerPos))
            }

            if (this.breadcrumbs.length > 0) {
                targetPos.copy(this.breadcrumbs[0])
                if (enemyPos.distanceTo(targetPos) < 1.0) {
                    this.breadcrumbs.shift() 
                }
            } else {
                this.state = 'PATROL' 
            }
            speed = 4.5 
            if(this.mixer) this.mixer.timeScale = 2.0
        }
        else {
            // PATROL MODE
            targetPos.copy(this.patrolTarget)
            speed = 2.0
            if(this.mixer) this.mixer.timeScale = 1.0

            if (enemyPos.distanceTo(this.patrolTarget) < 1.5) {
                const angle = Math.random() * Math.PI * 2
                const radius = 2 
                
                this.patrolTarget.set(
                    this.spawnPoint.x + Math.cos(angle) * radius,
                    0,
                    this.spawnPoint.z + Math.sin(angle) * radius
                )
            }

            if(!this.chaseSound.paused) this.setChaseMode(false)
        }

        // --- WHISKERS (Doorway Navigation) ---
        let finalDir = new THREE.Vector3().subVectors(targetPos, enemyPos).normalize()
        
        const leftDir = finalDir.clone().applyAxisAngle(new THREE.Vector3(0,1,0), Math.PI/3) // 60 degrees left
        const rightDir = finalDir.clone().applyAxisAngle(new THREE.Vector3(0,1,0), -Math.PI/3) // 60 degrees right
        
        const whiskerRay = new THREE.Raycaster()
        whiskerRay.far = 1.2 
        
        const walls = this.scene.children.filter(o => o !== this.mesh)

        // Check Left
        whiskerRay.set(enemyPos, leftDir)
        const leftHit = whiskerRay.intersectObjects(walls, true).length > 0

        // Check Right
        whiskerRay.set(enemyPos, rightDir)
        const rightHit = whiskerRay.intersectObjects(walls, true).length > 0

        if (leftHit) {
            // Wall on left? Push Right
            finalDir.add(rightDir).normalize()
        } else if (rightHit) {
            // Wall on right? Push Left
            finalDir.add(leftDir).normalize()
        }

        this.body.velocity.x = finalDir.x * speed
        this.body.velocity.z = finalDir.z * speed

        this.mesh.position.copy(this.body.position)
        this.mesh.position.y -= 0.9

        const backwardDir = finalDir.clone().multiplyScalar(-1)
        if(backwardDir.lengthSq() > 0.001) {
            const lookTarget = new THREE.Vector3(
                this.mesh.position.x + backwardDir.x,
                this.mesh.position.y,
                this.mesh.position.z + backwardDir.z
            )
            dummyMatrix.lookAt(this.mesh.position, lookTarget, new THREE.Vector3(0,1,0))
            targetQuaternion.setFromRotationMatrix(dummyMatrix)
            this.mesh.quaternion.slerp(targetQuaternion, 0.1)
        }

        if(this.mixer) this.mixer.update(dt)
    }
}