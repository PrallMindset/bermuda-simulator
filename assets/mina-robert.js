// Local coordinates are relative to MinaShop_Innen. The shop owns its cashier,
// so he is never selected by the street population or the multiplayer lobby.
export function cashier(room, register, fetchModel) {
  const pos = room.position.clone()
  let loading, actor, chest, head, time = 0, sale = 2, turn = 0
  function load() {
    if (loading) return loading
    loading = fetchModel().then(({scene}) => {
      actor = scene
      actor.name = 'Robert'
      actor.position.set(-2.023, .008, register + .21)
      actor.rotation.y = Math.PI / 2 + .06
      const bone = name => actor.getObjectByName(name)
      chest = bone('Chest')
      head = bone('Head')
      // The GLB keeps the arms relaxed at his sides, including during payment.
      actor.traverse(obj => {
        if (obj.isSkinnedMesh) obj.frustumCulled = false
      })
      update(0)
      room.add(actor)
      return actor
    }).catch(err => {
      actor = loading = null
      console.warn('Mina Shop – Robert konnte nicht geladen werden',err)
    })
    return loading
  }
  function update(dt, player) {
    if (!actor) return
    time += dt
    sale += dt
    if (player) {
      room.worldToLocal(pos.copy(player))
      const target = Math.atan2(pos.x - actor.position.x, pos.z - actor.position.z) - actor.rotation.y
      turn += (Math.max(-.51, Math.min(.60, target)) - turn) * (1 - Math.exp(-dt * 5))
    }
    const nod = sale < .82 ? Math.sin(Math.PI * sale / .82) ** 2 : 0
    const breath = Math.sin(time*1.95)
    chest.rotation.x = .015 + .009 * breath + .015 * nod
    head.rotation.set(.095 + .023 * Math.sin(time*1.6) + .25*nod, turn + .033 * Math.sin(time*1.13), .024*Math.sin(time*.91),'YXZ')
  }
  return {load, update, paid() { sale = 0 }}
}
