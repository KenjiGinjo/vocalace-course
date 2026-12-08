const nodes = document.querySelectorAll<HTMLElement>('[data-vt]')
if (nodes.length) {
  const io = new IntersectionObserver(async (entries, obs) => {
    const hits = entries.filter(e => e.isIntersecting).map(e => e.target as HTMLElement)
    if (!hits.length) {
      return
    }
    hits.forEach(el => obs.unobserve(el))
    const { mount } = await import('./stage')
    hits.forEach(el => void mount(el))
  }, { rootMargin: '200px' })
  nodes.forEach(n => io.observe(n))
}
