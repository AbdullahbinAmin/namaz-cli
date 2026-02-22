export async function getPrayerTimes(lat: number, lon: number, method: number, school: number) {
    const url = `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lon}&method=${method}&school=${school}`
    const res = await fetch(url)
    const data = await res.json()
    return data.data.timings
}