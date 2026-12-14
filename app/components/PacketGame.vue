<script setup lang="ts">
import { ArrowUpRight, Check, X } from 'lucide-vue-next'
import { useElementSize } from '@vueuse/core'

const { t } = useI18n()
const { $portfolioAnalytics } = useNuxtApp()
const emit = defineEmits<{ viewCaseStudy: [] }>()

type Point = { x: number; y: number }
type Round = 'ready' | 'flying' | 'delivered' | 'expired'

const flightTime = 20
const launchPoint = { x: 12, y: 72 }
const checkpoints = [
  { key: 'client', x: 26, y: 29 },
  { key: 'api', x: 55, y: 68 },
  { key: 'database', x: 80, y: 25 },
] as const
const route = [launchPoint, ...checkpoints].map(({ x, y }) => `${x},${y}`).join(' ')
const directions = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
}
type Arrow = keyof typeof directions

const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const board = useTemplateRef<HTMLDivElement>('board')
const resultHeading = useTemplateRef<HTMLHeadingElement>('resultHeading')
const { width, height } = useElementSize(board)

const round = ref<Round>('ready')
const plane = ref<Point>(launchPoint)
const remaining = ref(flightTime)
const visited = ref(0)
const nextCheckpoint = computed(() => checkpoints[visited.value])
const heldKeys = new Set<Arrow>()
let destination: Point | undefined
let pointerId: number | undefined
let frame = 0
let startedAt = 0
let lastFrame = 0

function stopFlight() {
  cancelAnimationFrame(frame)
  heldKeys.clear()
  destination = undefined
  if (pointerId !== undefined && board.value?.hasPointerCapture(pointerId)) {
    board.value.releasePointerCapture(pointerId)
  }
  pointerId = undefined
}

async function open() {
  if (!dialog.value || dialog.value.open) return
  round.value = 'ready'
  plane.value = launchPoint
  remaining.value = flightTime
  visited.value = 0
  await nextTick()
  if (dialog.value && !dialog.value.open) dialog.value.showModal()
}

function close() {
  stopFlight()
  dialog.value?.close()
}

function start() {
  $portfolioAnalytics?.track('game-play')
  stopFlight()
  round.value = 'flying'
  plane.value = launchPoint
  visited.value = 0
  remaining.value = flightTime
  startedAt = performance.now()
  lastFrame = startedAt
  board.value?.focus({ preventScroll: true })
  frame = requestAnimationFrame(tick)
}

function finish(result: 'delivered' | 'expired') {
  stopFlight()
  round.value = result
  nextTick(() => resultHeading.value?.focus({ preventScroll: true }))
}

function tick(now: number) {
  const secondsLeft = flightTime - (now - startedAt) / 1000
  remaining.value = Math.max(0, Math.ceil(secondsLeft))
  if (secondsLeft <= 0) {
    finish('expired')
    return
  }

  // Cap the movement step so a stalled frame cannot jump over a checkpoint.
  const step = Math.max(0, Math.min(now - lastFrame, 40)) * 0.045
  lastFrame = now
  movePlane(step)

  const target = nextCheckpoint.value
  if (target && width.value && height.value) {
    const dx = (plane.value.x - target.x) * width.value / 100
    const dy = (plane.value.y - target.y) * height.value / 100
    if (Math.hypot(dx, dy) <= 22) visited.value++
  }

  if (visited.value === checkpoints.length) finish('delivered')
  else frame = requestAnimationFrame(tick)
}

function movePlane(step: number) {
  const { x, y } = plane.value
  let dx = 0
  let dy = 0
  for (const key of heldKeys) {
    dx += directions[key].x
    dy += directions[key].y
  }

  if (heldKeys.size === 0 && destination) {
    dx = destination.x - x
    dy = destination.y - y
    if (Math.hypot(dx, dy) <= step) {
      plane.value = destination
      destination = undefined
      return
    }
  }

  const distance = Math.hypot(dx, dy)
  if (!distance) return
  plane.value = {
    x: Math.min(94, Math.max(6, x + step * dx / distance)),
    y: Math.min(90, Math.max(10, y + step * dy / distance)),
  }
}

function steerWithKey(event: KeyboardEvent) {
  if (round.value !== 'flying' || !Object.hasOwn(directions, event.key)) return
  event.preventDefault()
  destination = undefined
  heldKeys.add(event.key as Arrow)
}

function aimAtPointer(event: PointerEvent) {
  if (!board.value || event.pointerId !== pointerId) return
  const rect = board.value.getBoundingClientRect()
  destination = {
    x: Math.min(94, Math.max(6, (event.clientX - rect.left) / rect.width * 100)),
    y: Math.min(90, Math.max(10, (event.clientY - rect.top) / rect.height * 100)),
  }
}

function takePointer(event: PointerEvent) {
  if (round.value !== 'flying' || !board.value || !event.isPrimary || event.button !== 0) return
  board.value.focus({ preventScroll: true })
  board.value.setPointerCapture(event.pointerId)
  pointerId = event.pointerId
  heldKeys.clear()
  aimAtPointer(event)
}

function releasePointer(event: PointerEvent) {
  if (event.pointerId === pointerId) pointerId = undefined
}

function viewCaseStudy() {
  close()
  emit('viewCaseStudy')
}

defineExpose({ open })
onBeforeUnmount(stopFlight)
</script>

<template>
  <dialog
    ref="dialog"
    aria-labelledby="packet-title"
    class="packet-dialog w-[calc(100%-1rem)] max-w-[42rem] overflow-auto border border-line bg-paper p-4 text-ink shadow-2xl sm:p-6"
    @cancel.prevent="close"
    @close="stopFlight"
  >
    <header class="mb-4 flex items-start justify-between gap-3">
      <h2 id="packet-title" class="pt-2 text-3xl leading-none tracking-tight sm:text-4xl">{{ t('packetGame.title') }}</h2>
      <button type="button" :aria-label="t('packetGame.close')" class="btn-icon flex size-11 shrink-0 items-center justify-center border border-line" @click="close">
        <X class="size-5" aria-hidden="true" />
      </button>
    </header>

    <div class="mb-2 flex items-baseline justify-between gap-2 text-sm tabular">
      <span>{{ t('packetGame.progress', { visited, total: checkpoints.length }) }}</span>
      <span :class="remaining <= 5 && 'font-semibold text-accent-ink'">{{ t('packetGame.time', { seconds: remaining }) }}</span>
    </div>

    <div
      ref="board"
      class="flight-board relative overflow-hidden border border-line bg-sunk outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
      :class="round === 'flying' && 'touch-none select-none cursor-crosshair'"
      role="group"
      aria-labelledby="packet-title"
      aria-describedby="packet-controls"
      tabindex="-1"
      @keydown="steerWithKey"
      @keyup="heldKeys.delete($event.key as Arrow)"
      @blur="heldKeys.clear()"
      @pointerdown="takePointer"
      @pointermove="aimAtPointer"
      @lostpointercapture="releasePointer"
    >
      <div class="absolute inset-0 pointer-events-none" :class="round === 'ready' && 'opacity-35'" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" class="absolute inset-0 size-full text-ink-3/60">
          <polyline :points="route" fill="none" stroke="currentColor" stroke-width="1" stroke-dasharray="3 5" vector-effect="non-scaling-stroke" />
        </svg>
        <div
          v-for="(checkpoint, index) in checkpoints"
          :key="checkpoint.key"
          class="absolute grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-line bg-paper text-ink"
          :class="{ 'border-accent-ink text-accent-ink ring-2 ring-accent/35': index === visited, 'border-brand-ink text-brand-ink': index < visited }"
          :style="{ left: `${checkpoint.x}%`, top: `${checkpoint.y}%` }"
        >
          <Check v-if="index < visited" class="size-5" />
          <span v-else class="tabular text-sm font-semibold">{{ index + 1 }}</span>
          <span class="absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap bg-sunk px-1 text-xs font-medium">
            {{ t(`packetGame.checkpoints.${checkpoint.key}`) }}
          </span>
        </div>
        <PaperPlane
          v-if="round !== 'delivered'"
          trail
          class="absolute z-10 w-10 -translate-x-1/2 -translate-y-1/2 text-ink sm:w-12"
          :style="{ left: `${plane.x}%`, top: `${plane.y}%` }"
        />
      </div>

      <div v-if="round !== 'flying'" class="absolute inset-0 z-20 grid place-items-center p-3">
        <div class="w-full max-w-[19rem] border border-line bg-paper p-4 text-center shadow-sm sm:p-6">
          <p v-if="round === 'ready'" class="text-sm leading-relaxed text-ink-2">{{ t('packetGame.brief', { seconds: flightTime }) }}</p>
          <h3 v-else ref="resultHeading" tabindex="-1" class="text-2xl leading-tight sm:text-3xl">
            {{ t(`packetGame.${round}`) }}
          </h3>
          <button type="button" autofocus class="mt-4 min-h-11 bg-cta px-4 py-2 text-sm font-semibold text-cta-on hover:bg-cta-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper" @click="start">
            {{ t(round === 'ready' ? 'packetGame.start' : 'packetGame.replay') }}
          </button>
          <a v-if="round === 'delivered'" href="#case-access" class="link mt-3 flex min-h-11 items-center justify-center gap-1 text-sm" @click.prevent="viewCaseStudy">
            {{ t('packetGame.caseStudy') }} <ArrowUpRight class="size-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>

    <p id="packet-controls" class="mt-3 text-sm text-ink-2">{{ t('packetGame.controls') }}</p>
    <p role="status" class="sr-only">
      {{ round === 'flying' && nextCheckpoint ? t('packetGame.next', { checkpoint: t(`packetGame.checkpoints.${nextCheckpoint.key}`) }) : '' }}
    </p>
  </dialog>
</template>

<style scoped>
.packet-dialog {
  max-height: calc(100dvh - 1rem);
}

.packet-dialog::backdrop {
  background: oklch(16% 0.022 160 / 0.68);
}

.flight-board {
  height: clamp(14rem, 44dvh, 23rem);
  background-image:
    linear-gradient(90deg, oklch(var(--line) / 0.55) 1px, transparent 1px),
    linear-gradient(oklch(var(--line) / 0.55) 1px, transparent 1px);
  background-size: 1.25rem 1.25rem;
}
</style>
