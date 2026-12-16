// Anti-spam: máximo de POST por IP en cada ventana. Ajusta los números aquí.
const MIN = 60_000;
const HORA = 60 * MIN;

const LIMITES = [
  // [ruta, máximo por IP, ventana, máximo sumando todas las IP (opcional)]
  [/^\/api\/auth\/register$/, 5, HORA, 100],
  [/^\/api\/auth\/login$/, 10, 15 * MIN],
  [/^\/api\/auth\/forgot-password$/, 5, HORA, 60],
  [/^\/api\/auth\/reset-password$/, 10, HORA],
  [/^\/api\/upgrade$/, 5, HORA],
  [/^\/api\/aprende-access$/, 10, 15 * MIN],
  [/^\/api\/contact$/, 5, HORA, 60],
  [/^\/api\/pqr$/, 5, HORA, 60],
  [/^\/api\/products$/, 30, HORA],
  [/^\/api\/quotes$/, 15, HORA],
  [/^\/api\/conversations$/, 30, HORA],
  [/^\/api\/conversations\/[^/]+\/messages$/, 30, MIN],
  [/^\/api\/game-scores$/, 20, 10 * MIN],
  [/^\/api\/generate-image$/, 30, HORA, 150],
  [/^\/api\/proveedor-pro\/upload$/, 100, HORA],
];

// ponytail: contador en memoria, por instancia y se borra en cada deploy. Frena bots
// simples; si hay abuso distribuido, pasar a Upstash o a las reglas del Firewall de Vercel.
const hits = new Map();

function contar(key, ventana, ahora) {
  let h = hits.get(key);
  if (!h || h.hasta <= ahora) hits.set(key, (h = { n: 0, hasta: ahora + ventana }));
  h.n++;
  return h;
}

export function proxy(request) {
  if (request.method !== "POST") return;

  const path = request.nextUrl.pathname.replace(/\/+$/, "");
  const regla = LIMITES.find(([re]) => re.test(path));
  if (!regla) return;

  const [re, max, ventana, maxGlobal] = regla;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const ahora = Date.now();

  if (hits.size > 10_000) {
    for (const [k, v] of hits) if (v.hasta <= ahora) hits.delete(k);
  }

  let h = contar(`${re.source}|${ip}`, ventana, ahora);
  if (h.n <= max) {
    if (!maxGlobal) return;
    // Solo suma al global quien pasó su límite por IP: una sola IP no puede agotarlo.
    h = contar(`${re.source}|*`, ventana, ahora);
    if (h.n <= maxGlobal) return;
  }

  const seg = Math.ceil((h.hasta - ahora) / 1000);
  return Response.json(
    { error: `Demasiados intentos. Espera ${Math.ceil(seg / 60)} min e inténtalo de nuevo.` },
    { status: 429, headers: { "Retry-After": String(seg) } },
  );
}

export const config = { matcher: "/api/:path*" };
