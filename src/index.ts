#!/usr/bin/env node
import { Command } from 'commander'
import { getLocation } from './location'
import { getPrayerTimes } from './api'
import { showTimes } from './display'

const program = new Command()

program
    .command('hanafi')
    .description('Hanafi method prayer times')
    .action(async () => {
        const loc = await getLocation()
        const times = await getPrayerTimes(loc.lat, loc.lon, 1, 1) // school=1 Hanafi
        showTimes(times, 'Hanafi')
    })

program
    .command('shafi')
    .description('Shafi method prayer times')
    .action(async () => {
        const loc = await getLocation()
        const times = await getPrayerTimes(loc.lat, loc.lon, 2, 0) // school=0 Shafi
        showTimes(times, 'Shafi')
    })

program.parse()