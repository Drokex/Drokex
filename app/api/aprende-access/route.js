export async function POST(request) {
  const { code } = await request.json().catch(() => ({}));
  const expected = process.env.APRENDE_CODE?.trim();

  if (!expected || typeof code !== "string" || code.trim() !== expected) {
    return Response.json({ error: "Código incorrecto. Inténtalo de nuevo." }, { status: 403 });
  }

  return Response.json({ ok: true });
}
