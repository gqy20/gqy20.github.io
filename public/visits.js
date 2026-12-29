// Keep fragments and filter/search values out of analytics. SPA routes and
// direct links should count towards the same page.
;(() => {
  if (location.hostname !== 'home.gqy20.top' || navigator.doNotTrack === '1') return
  let lastPage
  window.homePageview = (type, payload) => {
    if (type !== 'event' || payload.name) return
    const route = /^\/(?:en\/)?$/.test(location.pathname) && location.hash.startsWith('#/')
      ? location.pathname.slice(0, -1) + location.hash.slice(1) : location.pathname
    const page = route.split(/[?#]/)[0].replace(/\/+$/, '').toLowerCase() + '/'
    if (page === lastPage || page.startsWith('/home-insights/')) return
    const referrer = lastPage || document.referrer.split(/[?#]/)[0]
    lastPage = page
    return { ...payload, title: document.title, url: page, referrer }
  }
  // Native hash changes (including Back) can bypass history.pushState.
  addEventListener('hashchange', () => window.umami?.track())
})()
