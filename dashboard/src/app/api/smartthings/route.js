import { NextResponse } from 'next/server'

const BASE = 'https://api.smartthings.com/v1'
const PAT = process.env.SMARTTHINGS_PAT

const HEADERS = () => ({
  Authorization: `Bearer ${PAT}`,
  'Content-Type': 'application/json',
})

// Capabilities we care about
const SWITCH_CAPS = ['switch']
const LEVEL_CAP = 'switchLevel'
const SENSOR_CAPS = ['temperatureMeasurement', 'relativeHumidityMeasurement', 'motionSensor', 'contactSensor']

function extractStatus(components) {
  const main = components?.main ?? {}
  const sw = main.switch?.switch?.value ?? null
  const level = main[LEVEL_CAP]?.level?.value ?? null
  const temp = main.temperatureMeasurement?.temperature?.value ?? null
  const humidity = main.relativeHumidityMeasurement?.humidity?.value ?? null
  const motion = main.motionSensor?.motion?.value ?? null
  const contact = main.contactSensor?.contact?.value ?? null
  return { sw, level, temp, humidity, motion, contact }
}

function deviceType(capabilities) {
  const ids = capabilities.map(c => c.id)
  if (ids.includes('switch') && ids.includes('colorControl')) return 'light'
  if (ids.includes('switch') && ids.includes('switchLevel')) return 'dimmer'
  if (ids.includes('switch')) return 'switch'
  if (ids.includes('temperatureMeasurement') || ids.includes('relativeHumidityMeasurement')) return 'sensor'
  if (ids.includes('motionSensor')) return 'motion'
  if (ids.includes('contactSensor')) return 'contact'
  if (ids.includes('thermostat')) return 'thermostat'
  return 'other'
}

export async function GET() {
  try {
    const res = await fetch(`${BASE}/devices`, {
      headers: HEADERS(),
      next: { revalidate: 0 },
    })
    if (!res.ok) throw new Error(`SmartThings responded ${res.status}`)
    const { items: devices } = await res.json()

    // Filter to controllable/interesting devices
    const relevant = devices.filter(d => {
      const caps = d.components?.find(c => c.id === 'main')?.capabilities ?? []
      const ids = caps.map(c => c.id)
      return [...SWITCH_CAPS, ...SENSOR_CAPS, 'switchLevel'].some(cap => ids.includes(cap))
    })

    // Fetch status for each device in parallel
    const statuses = await Promise.all(
      relevant.map(d =>
        fetch(`${BASE}/devices/${d.deviceId}/status`, { headers: HEADERS(), next: { revalidate: 0 } })
          .then(r => r.json())
          .catch(() => ({}))
      )
    )

    const result = relevant.map((d, i) => {
      const caps = d.components?.find(c => c.id === 'main')?.capabilities ?? []
      return {
        id: d.deviceId,
        name: d.label || d.name,
        type: deviceType(caps),
        room: d.roomId ?? null,
        status: extractStatus(statuses[i]?.components),
      }
    })

    return NextResponse.json(result)
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 502 })
  }
}
