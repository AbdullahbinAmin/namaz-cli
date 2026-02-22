import chalk from 'chalk'

function to12Hour(time: string): string {
    const [hourStr, minute] = time.split(':')
    let hour = parseInt(hourStr)
    const ampm = hour >= 12 ? 'PM' : 'AM'
    hour = hour % 12 || 12
    return `${hour}:${minute} ${ampm}`
}

export function showTimes(timings: any, method: string) {
    console.log(chalk.green(`\n🕌 Namaz Times (${method})\n`))
    console.log(`Fajr:    ${to12Hour(timings.Fajr)}`)
    console.log(`Sunrise: ${to12Hour(timings.Sunrise)}`)
    console.log(`Dhuhr:   ${to12Hour(timings.Dhuhr)}`)
    console.log(`Asr:     ${to12Hour(timings.Asr)}`)
    console.log(`Maghrib: ${to12Hour(timings.Maghrib)}`)
    console.log(`Isha:    ${to12Hour(timings.Isha)}`)
}