type PortfolioEvent = 'engaged-visit' | 'cv-download' | 'game-play'

declare global {
  interface Window {
    umami?: { track: (event: PortfolioEvent) => Promise<unknown> | undefined }
  }
}

export default defineNuxtPlugin(() => {
  const { umamiWebsiteId, umamiScriptUrl } = useRuntimeConfig().public
  const productionHost = 'donovan-website.vercel.app'
  if (!umamiWebsiteId || window.location.hostname !== productionHost) {
    return { provide: { portfolioAnalytics: undefined } }
  }

  const engaged = ref(false)
  const pending: PortfolioEvent[] = []
  const script = document.createElement('script')
  let loading = true

  function send(event: PortfolioEvent) {
    void window.umami?.track(event)?.catch(() => {})
  }

  function track(event: PortfolioEvent) {
    if (event === 'engaged-visit') {
      if (engaged.value) return
      engaged.value = true
    }

    if (loading) {
      if (pending.length < 20) pending.push(event)
    } else {
      send(event)
    }
  }

  script.src = umamiScriptUrl
  script.async = true
  script.dataset.websiteId = umamiWebsiteId
  script.dataset.domains = productionHost
  script.dataset.excludeSearch = 'true'
  script.dataset.excludeHash = 'true'
  script.dataset.doNotTrack = 'true'
  script.addEventListener('load', () => {
    loading = false
    pending.splice(0).forEach(send)
  }, { once: true })
  script.addEventListener('error', () => {
    loading = false
    pending.length = 0
  }, { once: true })
  document.head.append(script)

  return { provide: { portfolioAnalytics: { engaged: readonly(engaged), track } } }
})
