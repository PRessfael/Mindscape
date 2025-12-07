import * as THREE from 'three'
import * as dat from 'lil-gui'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as CANNON from 'cannon-es'
import backgroundMusicUrl from '../static/sounds/eerie-ambience.mp3'
import gameOverMusicUrl from '../static/sounds/game-over.mp3'


import { world, defaultMaterial } from './physics.js'
import { Player } from './Player.js'
import { Enemy } from './Enemy.js'
import { ItemManager } from './Item.js'


/**
 * Base Setup
 */
const canvas = document.querySelector('canvas.webgl')
const scene = new THREE.Scene()
//const gui = new dat.GUI()

// Music
const bgMusic = new Audio(backgroundMusicUrl)
bgMusic.loop = true
bgMusic.volume = 0.1
const gameOverMusic = new Audio(gameOverMusicUrl)
gameOverMusic.volume = 0.15

let isGameOver = false
let isGameWon = false


// Create the items
const items = new ItemManager(scene)

// --- START GAME LOGIC ---
const instructions = document.getElementById('instructions')

const startGame = () => {
    canvas.requestPointerLock()

    bgMusic.play()
    
    if (instructions.style.display !== 'none') {
        instructions.style.opacity = '0'
        
        setTimeout(() => {
            instructions.style.display = 'none'
        }, 1000)
    }
}

canvas.addEventListener('click', startGame)
if(instructions) instructions.addEventListener('click', startGame)

/**
 * Lights
 */
const ambientLight = new THREE.AmbientLight(0xffffff, 0.23)
scene.add(ambientLight)
const hemisphereLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.31)
hemisphereLight.position.set(0, 3, 0)
scene.add(hemisphereLight)
const directionalLight = new THREE.DirectionalLight(0xffffff, 0.33)
directionalLight.castShadow = true
directionalLight.shadow.mapSize.set(1024, 1024)
directionalLight.position.set(5, 5, 5)
scene.add(directionalLight)


/**
 * Load Environment
 */
const gltfLoader = new GLTFLoader()

// Visuals
gltfLoader.load('/models/house_visual2.glb', (gltf) => {
    gltf.scene.traverse(child => {
        if(child.isMesh) { child.castShadow = true; child.receiveShadow = true; }
    })
    scene.add(gltf.scene)
})

// Colliders
gltfLoader.load('/models/house_colliders3.glb', (gltf) => {
    gltf.scene.traverse((child) => {
        if (child.isMesh) {
            // Extract transform
            const pos = new THREE.Vector3(); const quat = new THREE.Quaternion(); const scale = new THREE.Vector3();
            child.getWorldPosition(pos); child.getWorldQuaternion(quat); child.getWorldScale(scale);
            
            // Create Body
            child.geometry.computeBoundingBox()
            const size = new THREE.Vector3(); child.geometry.boundingBox.getSize(size)
            const center = new THREE.Vector3(); child.geometry.boundingBox.getCenter(center)
            
            size.multiply(scale); center.multiply(scale); center.applyQuaternion(quat)
            const bodyPos = new CANNON.Vec3(pos.x + center.x, pos.y + center.y, pos.z + center.z)
            
            const body = new CANNON.Body({
                mass: 0,
                shape: new CANNON.Box(new CANNON.Vec3(size.x * 0.5, size.y * 0.5, size.z * 0.5)),
                material: defaultMaterial,
                position: bodyPos
            })
            body.quaternion.copy(quat)
            world.addBody(body)
        }
    })
})

/**
 * Camera & Resize
 */
const sizes = { width: window.innerWidth, height: window.innerHeight }
const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.001, 100)
scene.add(camera)

window.addEventListener('resize', () => {
    sizes.width = window.innerWidth
    sizes.height = window.innerHeight
    camera.aspect = sizes.width / sizes.height
    camera.updateProjectionMatrix()
    renderer.setSize(sizes.width, sizes.height)
})

/**
 * Game Objects
 */
const player = new Player(camera, canvas)
const enemy = new Enemy(scene)

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({ canvas: canvas })
renderer.shadowMap.enabled = true
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

/**
 * Game Loop
 */
const clock = new THREE.Clock()
let oldElapsedTime = 0

const tick = () => {
    const elapsedTime = clock.getElapsedTime()
    const deltaTime = elapsedTime - oldElapsedTime
    oldElapsedTime = elapsedTime

    if (!isGameOver && !isGameWon) {
        world.step(1/60, deltaTime, 3)

        player.update()
        enemy.update(deltaTime, player.body, false)
        items.update(player.body.position, deltaTime)
        
        if(items.checkWin()) {
            isGameWon = true
            const winScreen = document.getElementById('win-screen')

            bgMusic.pause()
            if(enemy) enemy.setChaseMode(false)

            gameOverMusic.play()

            if(winScreen) winScreen.style.display = 'flex'
            document.exitPointerLock()
        }

        if (enemy.body) {
            const distance = player.body.position.distanceTo(enemy.body.position)
            if (distance < 1) {
                endGame()
            }
        }
    }

    renderer.render(scene, camera)
    window.requestAnimationFrame(tick)
}

const endGame = () => {
    isGameOver = true

    bgMusic.pause()
    bgMusic.currentTime = 0

    enemy.setChaseMode(false)

    gameOverMusic.currentTime = 0
    gameOverMusic.play()
    
    if(enemy.body) {
        camera.lookAt(
            enemy.body.position.x, 
            enemy.body.position.y + 1.5, 
            enemy.body.position.z
        )
    }

    const screen = document.getElementById('game-over')
    if(screen) {
        screen.style.display = 'flex'
        
        screen.style.backgroundColor = 'red'
        setTimeout(() => {
            screen.style.backgroundColor = 'rgba(50, 0, 0, 0.9)' 
        }, 100)
    }
    
    document.exitPointerLock()
}

window.addEventListener('keydown', (e) => {
    if ((isGameOver || isGameWon) && (e.key === 'r' || e.key === 'R')) {
        location.reload()
    }
})

tick()

// Debug Helper
window.addEventListener('keydown', (e) => {
    if(e.key === 'p') console.log(`Player:`, player.body.position)
    if(e.key === 'e' && enemy.body) console.log(`Enemy:`, enemy.body.position)
})