import * as THREE from 'three'

export class ItemManager {
    constructor(scene) {
        this.scene = scene
        this.items = []
        this.collectedCount = 0
        this.totalItems = 5
        
        // Locations for items (You can add more)
        this.locations = [
            new THREE.Vector3(3.55, 1, 31.95),
            new THREE.Vector3(7.639948721895849, 1, 3.583743954162484),
            new THREE.Vector3(-1.6982470195726076, 6.108897196427047, -2.472672283327807), 
            new THREE.Vector3(14.101347102133902, 6.108897196427047, -2.029049263241238), 
            new THREE.Vector3(19.274015417882087, 6.108897196427047, 12.288836731361194)
        ]

        this.initItems()
    }

    initItems() {
        const geometry = new THREE.SphereGeometry(0.3, 16, 16)
        const material = new THREE.MeshStandardMaterial({ 
            color: 0x00ffff, 
            emissive: 0x00ffff,
            emissiveIntensity: 1
        })

        for(let i=0; i<this.totalItems; i++) {
            const mesh = new THREE.Mesh(geometry, material)
            const pos = this.locations[i % this.locations.length]
            
            mesh.position.set(pos.x, pos.y, pos.z)
            
            const light = new THREE.PointLight(0x00ffff, 1, 5)
            mesh.add(light)

            this.scene.add(mesh)
            
            this.items.push({ 
                mesh: mesh, 
                active: true, 
                baseY: pos.y 
            })
        }
    }

    update(playerPos, deltaTime) {
        // Rotate items (Visual effect)
        this.items.forEach(item => {
            if(item.active) {
                item.mesh.rotation.y += deltaTime
                item.mesh.position.y = item.baseY + Math.sin(Date.now() * 0.003) * 0.2 // Bobbing
            }
        })

        // Check Collision with Player
        for(let item of this.items) {
            if(item.active) {
                const dist = item.mesh.position.distanceTo(playerPos)
                if(dist < 1.5) {
                    this.collect(item)
                }
            }
        }
    }

    collect(item) {
        item.active = false
        item.mesh.visible = false // Hide it
        this.collectedCount++
        
        // Update UI
        document.getElementById('score').innerText = this.collectedCount
        
        // Play Sound (Optional)
        //const audio = new Audio('./static/sounds/hit.mp3'); audio.play();
    }

    checkWin() {
        return this.collectedCount >= this.totalItems
    }
}