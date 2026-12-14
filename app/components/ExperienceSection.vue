<script setup lang="ts">
import { Plus } from 'lucide-vue-next'
import { useEventListener, useIntersectionObserver, useIntervalFn } from '@vueuse/core'
import { experienceRoles, matchesRole, type ExperienceRole } from '~/utils/experienceRoles'

const { t } = useI18n()
const { experiences } = useCv()
const role = defineModel<ExperienceRole>('role', { required: true })
const { $portfolioAnalytics } = useNuxtApp()
const experienceSection = useTemplateRef<HTMLElement>('experienceSection')

const visibleExperiences = computed(() => experiences.value.filter((exp) => matchesRole(exp.roles, role.value)))
const expanded = ref<Record<string, boolean>>({})

function toggleExperience(company: string) {
  expanded.value[company] = !expanded.value[company]
  if (expanded.value[company]) $portfolioAnalytics?.track('engaged-visit')
}

if ($portfolioAnalytics) {
  const analytics = $portfolioAnalytics
  const requiredTime = 30_000
  let foregroundTime = 0
  let lastSample = performance.now()
  let previouslyActive = false
  let reachedExperience = false

  function recordReading() {
    if (reachedExperience && foregroundTime >= requiredTime) analytics.track('engaged-visit')
  }

  function sampleTime() {
    const now = performance.now()
    const active = document.visibilityState === 'visible' && document.hasFocus()
      && !document.querySelector('dialog[open], [aria-modal="true"]')

    if (active && previouslyActive) foregroundTime += Math.min(now - lastSample, 1000)
    lastSample = now
    previouslyActive = active

    if (foregroundTime >= requiredTime) {
      pause()
      recordReading()
    }
  }

  const { pause } = useIntervalFn(sampleTime, 1000)
  const stopVisibility = useEventListener(document, 'visibilitychange', sampleTime)
  const stopFocus = useEventListener(window, ['focus', 'blur'], sampleTime)
  const observer = useIntersectionObserver(experienceSection, ([entry]) => {
    if (!entry?.isIntersecting) return
    reachedExperience = true
    observer.stop()
    recordReading()
  })

  watch(analytics.engaged, (engaged) => {
    if (!engaged) return
    pause()
    observer.stop()
    stopVisibility()
    stopFocus()
  })
}
</script>

<template>
  <section id="experience" ref="experienceSection" class="section">
    <div class="container-xl">
      <Reveal class="section-head">
        <h2 class="section-title">{{ t('experience.title') }}</h2>
      </Reveal>

      <fieldset class="min-w-0">
        <legend class="font-display text-2xl leading-tight">{{ t('roleFilter.prompt') }}</legend>
        <div class="mt-4 flex flex-wrap gap-2">
          <label v-for="option in experienceRoles" :key="option" class="cursor-pointer">
            <input v-model="role" type="radio" name="experience-role" :value="option" class="peer sr-only" />
            <span class="flex min-h-11 items-center border border-line px-4 py-2 text-sm font-medium leading-tight text-ink transition-colors hover:border-ink peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-paper">
              {{ t(`roleFilter.options.${option}.label`) }}
            </span>
          </label>
        </div>
      </fieldset>
      <p role="status" class="card-body mb-8 mt-4">{{ t(`roleFilter.options.${role}.description`) }}</p>

      <ol class="border-b border-line">
        <Reveal v-for="(exp, i) in visibleExperiences" :key="exp.company" :delay="i * 60" as="li" class="border-t border-line">
          <button
            type="button"
            class="group w-full grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[10rem_minmax(0,1fr)_14rem_auto] items-baseline gap-x-6 gap-y-1 py-7 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
            :aria-expanded="expanded[exp.company] ?? false"
            @click="toggleExperience(exp.company)"
          >
            <span class="meta order-3 md:order-none col-span-2 md:col-span-1">{{ exp.period }}</span>
            <span class="min-w-0">
              <span class="block font-display text-2xl md:text-3xl text-ink leading-tight group-hover:text-brand-ink transition-colors duration-200 ease-out">{{ exp.role }}</span>
              <span class="block text-sm text-ink-2 mt-1">{{ exp.company }}</span>
            </span>
            <span class="hidden md:block text-sm text-ink-3 truncate">{{ exp.location }}</span>
            <Plus class="w-4 h-4 text-ink-3 transition-transform duration-200 ease-out" :class="expanded[exp.company] && 'rotate-45 text-accent-ink'" />
          </button>

          <Transition
            enter-active-class="transition-opacity duration-200 ease-out"
            enter-from-class="opacity-0"
            leave-active-class="transition-opacity duration-150 ease-in"
            leave-to-class="opacity-0"
          >
            <div v-if="expanded[exp.company]" class="pb-8 md:pl-[calc(10rem+1.5rem)]">
              <ul class="space-y-2.5 card-body prose-measure list-disc pl-5 marker:text-ink-3">
                <li v-for="(h, hi) in exp.highlights" :key="hi">{{ h }}</li>
              </ul>
              <p class="flex flex-wrap gap-x-4 gap-y-1 mt-5">
                <span v-for="tech in exp.tech" :key="tech" class="chip">{{ tech }}</span>
              </p>
            </div>
          </Transition>
        </Reveal>
      </ol>
    </div>
  </section>
</template>
