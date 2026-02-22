#!/usr/bin/env node
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// src/index.ts
var import_commander = require("commander");

// src/location.ts
async function getLocation() {
  try {
    const res = await fetch("http://ip-api.com/json/");
    const data = await res.json();
    if (data.status === "fail") {
      throw new Error("Location detection failed");
    }
    return {
      city: data.city,
      country: data.country,
      lat: data.lat,
      lon: data.lon,
      timezone: data.timezone
    };
  } catch (err) {
    console.error("Location detect nahi ho sakee. Default Karachi use ho rahi hai.");
    return {
      city: "Karachi",
      country: "Pakistan",
      lat: 24.8607,
      lon: 67.0011,
      timezone: "Asia/Karachi"
    };
  }
}

// src/api.ts
async function getPrayerTimes(lat, lon, method, school) {
  const url = `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lon}&method=${method}&school=${school}`;
  const res = await fetch(url);
  const data = await res.json();
  return data.data.timings;
}

// src/display.ts
var import_chalk = __toESM(require("chalk"));
function to12Hour(time) {
  const [hourStr, minute] = time.split(":");
  let hour = parseInt(hourStr);
  const ampm = hour >= 12 ? "PM" : "AM";
  hour = hour % 12 || 12;
  return `${hour}:${minute} ${ampm}`;
}
function showTimes(timings, method) {
  console.log(import_chalk.default.green(`
\u{1F54C} Namaz Times (${method})
`));
  console.log(`Fajr:    ${to12Hour(timings.Fajr)}`);
  console.log(`Sunrise: ${to12Hour(timings.Sunrise)}`);
  console.log(`Dhuhr:   ${to12Hour(timings.Dhuhr)}`);
  console.log(`Asr:     ${to12Hour(timings.Asr)}`);
  console.log(`Maghrib: ${to12Hour(timings.Maghrib)}`);
  console.log(`Isha:    ${to12Hour(timings.Isha)}`);
}

// src/index.ts
var program = new import_commander.Command();
program.command("hanafi").description("Hanafi method prayer times").action(async () => {
  const loc = await getLocation();
  const times = await getPrayerTimes(loc.lat, loc.lon, 1, 1);
  showTimes(times, "Hanafi");
});
program.command("shafi").description("Shafi method prayer times").action(async () => {
  const loc = await getLocation();
  const times = await getPrayerTimes(loc.lat, loc.lon, 2, 0);
  showTimes(times, "Shafi");
});
program.parse();
