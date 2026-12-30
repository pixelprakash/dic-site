/* The lie of the land: heights at the crossings of a grid, whose lines run a metre apart
   round the temple and ever farther apart towards the hills. The middle is the app's
   scan, the rest is made up. */
export async function loadLand(url, signal) {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  return readLand(await res.arrayBuffer())
}

export function readLand(buf) {
  const head = new DataView(buf)
  const [nx, nz] = [0, 2].map((o) => head.getUint16(o, true))
  const unit = head.getFloat32(4, true)
  const xs = new Float32Array(buf, 8, nx)
  const zs = new Float32Array(buf, 8 + nx * 4, nz)
  const heights = Float32Array.from(new Int16Array(buf, 8 + (nx + nz) * 4, nx * nz), (h) => h * unit)
  // the line before v, and how far on from it, 0…1
  const find = (lines, v) => {
    let [a, b] = [0, lines.length - 1]
    if (v <= lines[a]) return [0, 0]
    if (v >= lines[b]) return [b - 1, 1]
    while (b - a > 1) {
      const m = (a + b) >> 1
      if (lines[m] <= v) a = m
      else b = m
    }
    return [a, (v - lines[a]) / (lines[b] - lines[a])]
  }
  return {
    xs,
    zs,
    heights,
    heightAt: (x, z) => {
      const [i, u] = find(xs, x)
      const [j, v] = find(zs, z)
      const k = j * nx + i
      return (heights[k] * (1 - u) + heights[k + 1] * u) * (1 - v) + (heights[k + nx] * (1 - u) + heights[k + nx + 1] * u) * v
    },
  }
}
