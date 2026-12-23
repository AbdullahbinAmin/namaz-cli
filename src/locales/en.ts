export const en = {
  // Prayer output
  'app.tagline': 'Islamic Prayer Times',
  'prayer.fajr': 'Fajr',
  'prayer.sunrise': 'Sunrise',
  'prayer.dhuhr': 'Dhuhr',
  'prayer.asr': 'Asr',
  'prayer.maghrib': 'Maghrib',
  'prayer.isha': 'Isha',
  'madhab.hanafi': 'Hanafi',
  'madhab.shafi': 'Shafi',
  'label.location': 'Location',
  'label.date': 'Date',
  'label.hijri': 'Hijri',
  'label.timezone': 'Timezone',
  'label.madhab': 'Madhab',
  'label.method': 'Method',
  'label.next': 'Next prayer',
  'label.time': 'Time',
  'label.remaining': 'Remaining',
  'value.next': 'next',
  'value.tomorrow': 'tomorrow',
  'value.unavailable': 'unavailable',
  'value.ipLocation': '{place} (approximate, from IP address)',
  'value.duration': '{hours}h {minutes}m',
  'value.durationShort': '{minutes}m',
  'note.unavailable':
    'Some times cannot be calculated here on this date because the sun does not rise or set. Follow your local authority.',
  'note.disclaimer': 'Calculated times. Your local mosque timetable takes precedence.',
  'note.ambiguousCity':
    'Several places are called "{city}". Using {place}. Add --country to choose another.',

  // Quran output
  'quran.heading': 'Surah {surah} • Ayah {ayah}',
  'quran.arabic': 'Arabic',
  'quran.translation': 'Urdu Translation',
  'quran.footnotes': 'Footnotes',
  'quran.noFootnotes': 'This translation has no footnotes for this verse.',
  'quran.footnotesHint': 'This verse has footnotes. Add --footnotes to show them.',
  'quran.translators': 'Available Urdu translations (from QuranEnc.com)',
  'quran.default': 'default',
  'quran.versionUnverified':
    'The current translation version could not be verified with QuranEnc.com, so none is shown.',

  // Config output
  'config.saved': 'Saved {key} = {value}',
  'config.unset': 'Removed {key}',
  'config.reset': 'All saved settings were removed.',
  'config.empty': 'No saved settings.',
  'config.cleared': 'Also removed {keys}, which belonged to the previous location.',
  'config.corrupt': 'The configuration file is not valid and was ignored: {path}',
  'config.backup': 'The unreadable configuration file was kept as {path}',
  'config.ignoredValue': 'Ignored an invalid saved value for "{key}".',

  // Errors
  'error.label': 'Error',
  'error.warning': 'Warning',
  'error.unexpected': 'Something went wrong: {message}',
  'error.debugHint': 'Run again with --debug for details.',
  'error.aborted': 'Cancelled.',
  'error.command': 'Unknown command "{command}". See: namaz-cli --help',
  'error.choice': 'Invalid {key} "{value}". Choose one of: {choices}.',
  'error.empty': 'The value for {key} must not be empty.',
  'error.latitude': 'Invalid latitude "{value}". Use a number from -90 to 90.',
  'error.longitude': 'Invalid longitude "{value}". Use a number from -180 to 180.',
  'error.timezone': 'Invalid timezone "{value}". Use an IANA name such as Asia/Karachi.',
  'error.date': 'Invalid date "{value}". Use YYYY-MM-DD between 1900 and 2100.',
  'error.dateConflict': '--date cannot be combined with "{command}".',
  'error.madhabConflict': '"{command}" cannot be combined with --madhab {madhab}.',
  'error.coordinatePair': 'Latitude and longitude must be given together.',
  'error.cityRequired': 'A country alone is not enough. Add a city, for example: --city Lahore',
  'error.country':
    'Unknown country "{value}". Use an English name or a two-letter code such as PK.',
  'error.cityNotFound':
    'Could not find "{city}". Check the spelling, or use --latitude and --longitude.',
  'error.ipLocation':
    'Your location could not be detected ({reason}). Set it with --city, or save it: namaz-cli config set city Lahore',
  'error.geocoder':
    '"{city}" is not in the offline city list and could not be looked up ({reason}). Use --latitude and --longitude to work offline.',
  'error.noPrayerTimes': 'Prayer times cannot be calculated for this location and date.',
  'error.configKey': 'Unknown setting "{key}". Choose one of: {choices}.',
  'error.configNotSet': '"{key}" is not set.',
  'error.configWrite': 'Could not write the configuration file {path} ({reason}).',
  'error.quranReference':
    'Invalid verse reference "{value}". Examples: namaz-cli quran 2:255, namaz-cli quran 2 255',
  'error.quranMissing':
    'Give a surah and ayah. Examples: namaz-cli quran 2:255, namaz-cli quran 1:1',
  'error.surah': 'Invalid surah {surah}. Use a number from 1 to 114.',
  'error.ayah': 'Surah {surah} has {count} verses, so ayah {ayah} does not exist.',
  'error.verseNotFound': 'QuranEnc.com has no entry for {surah}:{ayah} in this translation.',
  'error.unsafeText':
    'QuranEnc.com returned text with unexpected control characters. It was not displayed.',
  'error.quranFetch':
    'The verse could not be fetched from QuranEnc.com ({reason}). This command needs internet access.',

  // Reasons, inserted into the errors above
  'reason.offline': 'no connection',
  'reason.timeout': 'the request timed out',
  'reason.rateLimited': 'too many requests, try again later',
  'reason.server': 'the server reported an error, HTTP {status}',
  'reason.status': 'unexpected response, HTTP {status}',
  'reason.malformed': 'the response was not in the expected format',
} as const;

export type MessageKey = keyof typeof en;
