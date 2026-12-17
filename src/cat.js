import {
  AnimationMixer, DirectionalLight, Euler, HemisphereLight, LoopOnce, MathUtils, PerspectiveCamera,
  PMREMGenerator, Quaternion, Scene, WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { LOOKS, Toon } from './toon.js'

const { damp, clamp } = MathUtils
const still = matchMedia('(prefers-reduced-motion: reduce)')

/* The face is a thin layer over the head: pull it forward so it doesn't flicker. */
function prepare(gltf) {
  gltf.scene.traverse(o => {
    if (!o.isMesh) return
    o.frustumCulled = false
    if (o.material.transparent) {
      Object.assign(o.material, { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40, depthWrite: false })
    }
  })
  return gltf
}

/* One WebGL renderer draws every cat; each result is copied to its own 2D canvas. */
export async function start() {
  const gl = new WebGLRenderer({ antialias: true, alpha: true })
  gl.setClearColor(0, 0)
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const gltf = prepare(await loader.loadAsync('/gatsi.glb'))
  const env = new PMREMGenerator(gl).fromScene(new RoomEnvironment(), 0.04).texture
  let lookName = document.documentElement.dataset.look

  function makeCat(box, source = gltf, fixedLook, width = 1.75) {
    const canvas = box.querySelector('canvas'), ctx = canvas.getContext('2d')
    const scene = new Scene(), toon = new Toon()
    let model, mixer, meshes, actions, head, rest
    scene.environment = env
    const light = (x, y, z) => { const l = new DirectionalLight(); l.position.set(x, y, z); scene.add(l); return l }
    const hemi = new HemisphereLight(0xffffff, 0x333333), key = light(2, 3, 4), rimL = light(-4, 2.5, -3), rimR = light(4, 2.5, -3)
    scene.add(hemi)
    const camera = new PerspectiveCamera(26, 1, 1, 14)
    const turn = new Quaternion(), euler = new Euler()
    let current = null, visible = false, w = 0, h = 0, dpr = 1, wait = 0, seed = 0

    function lights() {
      const night = !fixedLook && lookName === 'noche'
      scene.environmentIntensity = night ? 0.04 : 0.35
      hemi.intensity = night ? 0.25 : 0.7
      hemi.color.set(night ? 0x7fa6ff : 0xffffff)
      // At night the key light is the campfire: low, warm, from the left
      key.position.set(...(night ? [-3, 0.7, 2.4] : [2, 3, 4]))
      key.color.set(night ? 0xff9a45 : 0xffffff)
      key.intensity = night ? 5 : 2.6
      const ink = LOOKS[fixedLook || lookName]
      for (const r of [rimL, rimR]) { r.intensity = night ? 0.6 : ink ? 1.5 : 5; r.color.set(night ? 0x9db4ff : 0xffffff) }
    }
    lights()

    function setModel(src) {
      if (model) { mixer.stopAllAction(); scene.remove(model) }
      model = clone(src.scene)
      mixer = new AnimationMixer(model)
      meshes = []
      model.traverse(o => { if (o.isMesh) meshes.push(o) })
      actions = Object.fromEntries(src.animations.map(a => [a.name, mixer.clipAction(a)]))
      head = model.getObjectByName('bone_cabeza')
      rest = head.quaternion.clone()
      current = null
      scene.add(model)
    }
    setModel(source)

    const cat = {
      get model() { return model },
      setModel, lights, look: { x: 0, y: 0 },
      get visible() { return visible },
      play(name, once) {
        const next = actions[name]
        if (next === current) return
        next.reset().setEffectiveWeight(1)
        next.clampWhenFinished = !!once
        if (once) next.setLoop(LoopOnce)
        next.play()
        if (current) next.crossFadeFrom(current, 0.25)
        current = next
      },
      draw(dt) {
        if (!w || !h) return
        const look = LOOKS[fixedLook || lookName]
        // "On twos": the pose holds between drawings
        wait += dt
        if (look?.step && dt && wait < 1 / look.step) return
        // Undo last frame's head turn: the mixer skips values that did not change.
        head.quaternion.copy(rest)
        mixer.update(wait)
        wait = 0
        rest.copy(head.quaternion)
        head.quaternion.multiply(turn.setFromEuler(euler.set(cat.look.y, cat.look.x, 0)))

        const out = gl.domElement
        if (out.width < w || out.height < h) gl.setSize(Math.max(out.width, w), Math.max(out.height, h), false)
        const toCanvas = () => { gl.setViewport(0, 0, w, h); gl.setScissor(0, 0, w, h); gl.setScissorTest(true) }
        if (look) toon.render(gl, scene, camera, meshes, look, w, h, dpr, seed++ % 97, toCanvas)
        else { toCanvas(); gl.render(scene, camera) }
        ctx.clearRect(0, 0, w, h)
        ctx.drawImage(out, 0, out.height - h, w, h, 0, 0, w, h)
        box.classList.add('live')
      },
    }

    new ResizeObserver(() => {
      dpr = Math.min(devicePixelRatio, 2)
      w = canvas.width = Math.round(box.clientWidth * dpr)
      h = canvas.height = Math.round(box.clientHeight * dpr)
      if (!w || !h) return
      camera.aspect = w / h
      // Keep the whole character (1.75 wide for the cat with open arms, 2 tall) inside the box.
      const fit = Math.max(2, width / camera.aspect)
      const up = fixedLook ? 0.18 : 0 // the characters stand on their base
      camera.position.set(0, 1.05 + up, fit / 2 / Math.tan(MathUtils.degToRad(13)) + 0.4)
      camera.lookAt(0, 0.86 + up, 0)
      camera.updateProjectionMatrix()
      cat.draw(0)
    }).observe(box)
    new IntersectionObserver(([e]) => { visible = e.isIntersecting }).observe(box)
    return cat
  }

  const heroBox = document.querySelector('#cat'), hero = makeCat(heroBox)
  const walker = makeCat(document.querySelector('.stage'))
  const FRONT = 0.45, SIDE = 1.05
  let cheer = () => {}
  walker.model.rotation.y = FRONT
  walker.play('Idle')

  /* main.js changes data-look; every cat follows */
  addEventListener('lookchange', e => {
    lookName = e.detail
    for (const c of [hero, walker]) { c.lights(); c.draw(0) }
    cheer()
  })

  startRoster()
  if (still.matches) { hero.play('Idle'); return }

  /* Hero: says hello, looks at the pointer, does a trick on click */
  const target = { x: 0, y: 0 }
  const tricks = ['Bailar', 'Saltar', 'Celebrar', 'Correr']
  let trick = 0, timer
  const doFor = (name, ms) => {
    clearTimeout(timer)
    hero.play(name, name === 'Saltar')
    timer = setTimeout(() => hero.play('Idle'), ms)
  }
  cheer = () => doFor('Saltar', 1300)
  addEventListener('pointermove', e => {
    if (!hero.visible) return
    const r = heroBox.getBoundingClientRect()
    target.x = clamp((e.clientX - r.left - r.width / 2) / innerWidth, -0.7, 0.7)
    target.y = clamp((e.clientY - r.top - r.height * 0.35) / innerHeight * 0.6, -0.25, 0.3)
  }, { passive: true })
  heroBox.addEventListener('click', () => {
    const name = tricks[trick++ % tricks.length]
    doFor(name, name === 'Saltar' ? 1300 : 3200)
  })
  doFor('Saludar', 3200)

  /* Path: walks with the scroll, runs if you scroll fast, turns around if you go back */
  let lastY = scrollY, speed = 0, dir = 1, last = performance.now()
  gl.setAnimationLoop(() => {
    const now = performance.now(), dt = Math.min((now - last) / 1000, 0.05)
    last = now
    if (dt <= 0) return
    const dy = scrollY - lastY
    lastY = scrollY
    speed = damp(speed, Math.abs(dy) / dt, 7, dt)
    if (Math.abs(dy) > 1) dir = Math.sign(dy)

    if (hero.visible) {
      hero.look.x = damp(hero.look.x, target.x, 6, dt)
      hero.look.y = damp(hero.look.y, target.y, 6, dt)
      hero.model.rotation.y = hero.look.x * 0.5
      hero.draw(dt)
    }
    if (walker.visible) {
      const moving = speed > 40
      walker.play(speed > 1800 ? 'Correr' : moving ? 'Caminar' : 'Idle')
      walker.model.rotation.y = damp(walker.model.rotation.y, dir * (moving ? SIDE : FRONT), 8, dt)
      walker.draw(dt)
    }
  })

  /* Character select: base color, no outline, no animation. The models rest in T-pose, so it draws
     only when something changes. Each model downloads the first time it is chosen. */
  function startRoster() {
    const box = document.querySelector('.arena'), who = box.querySelector('.who')
    const buttons = [...document.querySelectorAll('[data-char]')], models = { gatsi: gltf }
    let stage, wanted, angle = 0, drag = null

    async function choose(id) {
      wanted = id
      buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.char === id))
      box.classList.add('loading')
      try {
        models[id] ??= prepare(await loader.loadAsync(`/characters/${id}.glb`))
        if (wanted !== id) return // another one was chosen while this one was loading
        who.textContent = buttons.find(b => b.dataset.char === id).textContent
        box.dataset.who = id
        if (stage) stage.setModel(models[id])
        else stage = makeCat(box, models[id], 'base', 2.1)
        angle = 0
        stage.draw(0)
      } catch (err) { console.warn('Character not available:', err) }
      if (wanted === id) box.classList.remove('loading')
    }
    buttons.forEach(b => b.addEventListener('click', () => choose(b.dataset.char)))

    box.addEventListener('pointerdown', e => { drag = e.clientX; box.setPointerCapture(e.pointerId) })
    box.addEventListener('pointermove', e => {
      if (drag === null || !stage) return
      angle += (e.clientX - drag) * 0.012
      drag = e.clientX
      stage.model.rotation.y = angle
      stage.draw(0)
    })
    for (const end of ['pointerup', 'pointercancel']) box.addEventListener(end, () => { drag = null })

    const near = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { near.disconnect(); if (!wanted) choose('bloki') }
    }, { rootMargin: '500px' })
    near.observe(box)
  }
}
