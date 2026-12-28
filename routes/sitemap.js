const express = require('express')
const router = express.Router()

let cacheSitemap = null
let cacheTime = 0

module.exports = (mobinime) => {
    router.get('/robots.txt', (req, res) => {
        const base = process.env.BASE_URL || `https://${req.get('host')}`
        res.type('text/plain')
        res.send(`User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml`)
    })

    router.get('/sitemap.xml', async (req, res) => {
        try {
            const now = Date.now()
            if (cacheSitemap && now - cacheTime < 3600000) {
                res.header('Content-Type', 'application/xml')
                return res.send(cacheSitemap)
            }

            const base = process.env.BASE_URL || `https://${req.get('host')}`
            const data = await mobinime.fetchHomeData()

            const all = [
                ...(data.recommend || []),
                ...(data.ongoing || []),
                ...(data.schedule || []).flatMap(s => s.list || [])
            ]

            const unique = [...new Map(all.map(a => [a.slug, a])).values()]

            const urls = [
                `${base}/`,
                `${base}/schedule`,
                `${base}/about`,
                `${base}/search`,
                ...unique.map(a => `${base}/anime/${a.slug}`)
            ]

            cacheSitemap = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${u}</loc></url>`).join('')}</urlset>`
            cacheTime = now

            res.header('Content-Type', 'application/xml')
            res.send(cacheSitemap)
        } catch (e) {
            const base = process.env.BASE_URL || `https://${req.get('host')}`
            res.header('Content-Type', 'application/xml')
            res.send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${base}/</loc></url></urlset>`)
        }
    })

    return router
}
