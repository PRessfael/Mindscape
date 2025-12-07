import * as THREE from 'three'
import * as CANNON from 'cannon-es'
import { world, playerMaterial } from './physics.js'

export class Player {
    constructor(camera, domElement) {
        this.camera = camera
        this.domElement = domElement
        this.speed = 5
        this.height = 2.0
        
        // Input State
        this.move = { forward: false, backward: false, left: false, right: false }
        this.yaw = Math.PI
        this.pitch = 0
        
        // Physics Body
        const shape = new CANNON.Box(new CANNON.Vec3(0.25, 0.75, 0.25))
        this.body = new CANNON.Body({
            mass: 7,
            shape: shape,
            material: playerMaterial,
            position: new CANNON.Vec3(3, 3, 9),
            linearDamping: 0.5
        })
        this.body.fixedRotation = true
        this.body.updateMassProperties()
        world.addBody(this.body)

        // Init Camera
        this.camera.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'))
        
        this.addEventListeners()
    }

    addEventListeners() {
        document.addEventListener('keydown', (e) => {
            if(e.code === 'KeyW') this.move.forward = true
            if(e.code === 'KeyS') this.move.backward = true
            if(e.code === 'KeyA') this.move.left = true
            if(e.code === 'KeyD') this.move.right = true
        })
        document.addEventListener('keyup', (e) => {
            if(e.code === 'KeyW') this.move.forward = false
            if(e.code === 'KeyS') this.move.backward = false
            if(e.code === 'KeyA') this.move.left = false
            if(e.code === 'KeyD') this.move.right = false
        })
        document.addEventListener('mousemove', (e) => {
            if(document.pointerLockElement === this.domElement){
                this.yaw -= e.movementX * 0.002
                this.pitch -= e.movementY * 0.002
                this.pitch = Math.max(-Math.PI/2, Math.min(Math.PI/2, this.pitch))
                this.camera.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'))
            }
        })
        this.domElement.addEventListener('click', () => this.domElement.requestPointerLock())
    }

    update() {
        // Calculate Direction
        const forwardVector = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion)
        const rightVector = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion)

        let moveDir = new THREE.Vector3()
        if(this.move.forward) moveDir.add(forwardVector)
        if(this.move.backward) moveDir.sub(forwardVector)
        if(this.move.left) moveDir.sub(rightVector)
        if(this.move.right) moveDir.add(rightVector)

        moveDir.y = 0 // Flatten movement

        if(moveDir.length() > 0) {
            moveDir.normalize().multiplyScalar(this.speed)
            this.body.velocity.x = moveDir.x
            this.body.velocity.z = moveDir.z
        } else {
            this.body.velocity.x = 0
            this.body.velocity.z = 0
        }

        // Sync Camera
        this.camera.position.copy(this.body.position)
        this.camera.position.y += this.height * 0.4
    }
}