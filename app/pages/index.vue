<script setup lang="ts">
import type { ExperienceRole } from '~/utils/experienceRoles'

const selectedRole = ref<ExperienceRole>('all')
const { $portfolioAnalytics } = useNuxtApp()

async function viewAccessCaseStudy() {
  $portfolioAnalytics?.track('engaged-visit')
  if (selectedRole.value === 'frontend') selectedRole.value = 'all'
  await nextTick()

  const story = document.getElementById('case-access')
  if (window.location.hash === '#case-access') {
    story?.scrollIntoView()
  } else {
    window.location.hash = 'case-access'
  }
  story?.focus({ preventScroll: true })
}
</script>

<template>
  <div>
    <HeroSection @view-case-study="viewAccessCaseStudy" />
    <ExperienceSection v-model:role="selectedRole" />
    <AboutSection />
    <StatsSection />
    <ChallengesSection :role="selectedRole" />
    <SkillsSection />
    <ProjectsSection :role="selectedRole" />
    <ContactSection />
  </div>
</template>
