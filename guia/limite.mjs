const day = 24 * 60 * 60 * 1000;

export async function fingerprint(email) {
  const data = new TextEncoder().encode('triplexsolutio:guia:v1:' + email);
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return Array.from(bytes, b=>b.toString(16).padStart(2,'0')).join('');
}

// D1 executes a batch as a transaction. Two concurrent requests cannot both
// own the same recipient, and retries never extend an existing deadline.
export async function reserve(db, email, now) {
  const recipient = await fingerprint(email);
  const attempt = crypto.randomUUID();
  const time = now();
  const [, , current] = await db.batch([
    db.prepare('DELETE FROM guide_delivery WHERE expires_at <= ?').bind(time),
    db.prepare(`INSERT INTO guide_delivery (recipient, attempt, state, expires_at)
                VALUES (?, ?, 'preparing', ?) ON CONFLICT(recipient) DO NOTHING`)
      .bind(recipient, attempt, time + 90000),
    db.prepare('SELECT attempt, state FROM guide_delivery WHERE recipient = ?').bind(recipient)
  ]);
  const row = current.results[0];
  if (row.attempt !== attempt) return {state:row.state};

  async function update(state, previous) {
    const result = await db.prepare(`UPDATE guide_delivery SET state = ?, expires_at = ?
      WHERE recipient = ? AND attempt = ? AND state = ?`)
      .bind(state, now()+day, recipient, attempt, previous).run();
    if (result.meta.changes !== 1) throw Error('Delivery reservation expired');
  }
  return {
    state:'reserved',
    // Reserve the entire window before the external call. A lost response
    // must not allow a second delivery of an already accepted message.
    dispatch:()=>update('sending','preparing'),
    confirm:()=>update('sent','sending'),
    release:()=>db.prepare('DELETE FROM guide_delivery WHERE recipient = ? AND attempt = ?')
      .bind(recipient, attempt).run()
  };
}
