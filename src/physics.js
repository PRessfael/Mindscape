import * as CANNON from 'cannon-es'

export const world = new CANNON.World()
world.gravity.set(0, -9.82, 0)
world.broadphase = new CANNON.SAPBroadphase(world)
world.allowSleep = false

// Materials
const worldDefaultMaterial = new CANNON.Material('default')
export const playerMaterial = new CANNON.Material('player')

const playerContact = new CANNON.ContactMaterial(
    playerMaterial,
    worldDefaultMaterial,
    { friction: 0.0, restitution: 0.0 }
)
const standardContact = new CANNON.ContactMaterial(
    worldDefaultMaterial,
    worldDefaultMaterial,
    { friction: 0.1, restitution: 0.7 }
)

world.addContactMaterial(playerContact)
world.addContactMaterial(standardContact)

export const defaultMaterial = worldDefaultMaterial