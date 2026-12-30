/* A place's floor map: for every 25 cm, how high the ground is there, or nothing where
   nobody can stand. Worked out ahead of time from the models. `low` is the lowest it
   goes, in metres. */
export async function loadFloor(url, signal, low = 0) {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  const buf = await res.arrayBuffer()
  const head = new DataView(buf)
  const [nx, nz] = [4, 6].map((o) => head.getUint16(o, true))
  const [x0, z0, cell, unit] = [8, 12, 16, 20].map((o) => head.getFloat32(o, true))
  const runs = new Uint8Array(buf, 24)
  const cells = new Uint8Array(nx * nz)
  for (let i = 0, at = 0; i < runs.length; i += 2) {
    cells.fill(runs[i], at, at + runs[i + 1])
    at += runs[i + 1]
  }
  const at = (x, z) => {
    const i = Math.floor((x - x0) / cell)
    const j = Math.floor((z - z0) / cell)
    return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i
  }
  // of everything that is there to walk on, whatever stands on it
  const groundAt = (x, z) => {
    const v = cells[at(x, z)]
    return v ? low + (v - 1) * unit : null
  }
  const open = cells.slice()
  return {
    groundAt,
    floorAt: (x, z) => (open[at(x, z)] ? groundAt(x, z) : null),
    /* Nobody walks through a shrub or a sign: a box that reaches so far to either side
       of x, z, or a round thing. */
    shut: (x, z, halfX, halfZ, round) => {
      for (let a = -halfX; a <= halfX; a += cell / 2)
        for (let b = -halfZ; b <= halfZ; b += cell / 2) if (!round || Math.hypot(a, b) <= halfX) open[at(x + a, z + b)] = 0
    },
  }
}
