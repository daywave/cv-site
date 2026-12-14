<script setup lang="ts">
const { t } = useI18n()
const { $portfolioAnalytics } = useNuxtApp()
const emit = defineEmits<{ viewCaseStudy: [] }>()
const packetGame = useTemplateRef('packetGame')
</script>

<template>
  <section id="top" class="relative min-h-[100svh] flex items-end pt-24 sm:pt-36 pb-16 md:pb-24">
    <div class="container-xl w-full">
      <Reveal :delay="300" class="pointer-events-none relative z-10 mb-7 flex justify-end sm:mb-0 sm:absolute sm:right-10 lg:right-[8vw] sm:top-[22vh]">
        <button
          type="button"
          aria-haspopup="dialog"
          :aria-label="`${t('packetGame.play')} · ${t('packetGame.title')}`"
          class="group pointer-events-auto inline-flex cursor-pointer select-none items-center gap-3 py-2 pl-10 pr-2 text-ink sm:flex-col sm:gap-1 sm:pl-12 md:pl-16 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          @click="packetGame?.open()"
        >
          <PaperPlane class="hero-plane pointer-events-none w-[4.5rem] sm:w-24 md:w-36 group-hover:text-accent-ink group-focus-visible:text-accent-ink" trail />
          <span class="link pointer-events-none text-sm font-medium">{{ t('packetGame.play') }} ↗</span>
        </button>
      </Reveal>

      <Reveal>
        <h1 class="text-[clamp(3.5rem,13vw,10.5rem)] leading-[0.88] tracking-[-0.035em] overflow-wrap-anywhere min-w-0">
          Donovan<br>Jerez
        </h1>
      </Reveal>

      <div class="mt-10 md:mt-14 grid md:grid-cols-12 gap-8 md:gap-10 border-t border-line pt-8">
        <Reveal :delay="120" class="md:col-span-4">
          <p class="font-display text-2xl md:text-3xl leading-tight text-ink">{{ t('hero.role') }}</p>
          <p class="meta mt-3">Ciudad de México</p>
        </Reveal>

        <Reveal :delay="200" class="md:col-span-5">
          <p class="text-base md:text-lg text-ink-2 leading-relaxed max-w-[42ch]">{{ t('hero.tagline') }}</p>
        </Reveal>

        <Reveal :delay="280" class="md:col-span-3 md:justify-self-end">
          <p class="flex flex-wrap md:flex-col gap-x-8 gap-y-3 text-sm font-medium md:text-right">
            <a href="#experience" class="link whitespace-nowrap">{{ t('hero.ctaExperience') }}</a>
            <a href="#contact" class="link whitespace-nowrap">{{ t('hero.ctaContact') }}</a>
            <a href="/dev_en_djjc.pdf" download class="link whitespace-nowrap" @click="$portfolioAnalytics?.track('cv-download')">{{ t('hero.ctaResume') }}</a>
          </p>
        </Reveal>
      </div>
    </div>
    <PacketGame ref="packetGame" @view-case-study="emit('viewCaseStudy')" />
  </section>
</template>

<style scoped>
/* slow drift — the one signature motion on the page */
.hero-plane { animation: drift 7s var(--ease-in-out) infinite alternate; }
@keyframes drift {
  from { transform: translate(0, 0) rotate(0deg); }
  to   { transform: translate(-10px, 8px) rotate(2deg); }
}
</style>
