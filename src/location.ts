export async function getLocation() {
    try {
        // ip-api.com - Node.js se freely kaam karta hai
        const res = await fetch('http://ip-api.com/json/')
        const data = await res.json()

        if (data.status === 'fail') {
            throw new Error('Location detection failed')
        }

        return {
            city: data.city,
            country: data.country,
            lat: data.lat,
            lon: data.lon,
            timezone: data.timezone
        }
    } catch (err) {
        console.error('Location detect nahi ho sakee. Default Karachi use ho rahi hai.')
        // Fallback - Karachi
        return {
            city: 'Karachi',
            country: 'Pakistan',
            lat: 24.8607,
            lon: 67.0011,
            timezone: 'Asia/Karachi'
        }
    }
}