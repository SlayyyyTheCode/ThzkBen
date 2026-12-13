const { supa, verifyReq, readBody, send } = require('../lib/supa');

const CATS = ['eat', 'stay', 'see', 'shop', 'other'];

module.exports = async (req, res) => {
  const user = verifyReq(req);
  if (!user) return send(res, 401, { error: 'Not authenticated.' });
  try {
    const db = supa();

    if (req.method === 'GET') {
      const { data, error } = await db.from('places')
        .select('id, cat, name, lat, lng, created_by').order('created_at', { ascending: true });
      if (error) return send(res, 500, { error: 'Could not load places.' });
      return send(res, 200, { places: data || [] });
    }

    if (req.method === 'POST') {
      const { cat, name, lat, lng } = await readBody(req);
      if (!CATS.includes(cat)) return send(res, 400, { error: 'Invalid category.' });
      if (!(name || '').trim()) return send(res, 400, { error: 'Name required.' });
      if (typeof lat !== 'number' || typeof lng !== 'number') return send(res, 400, { error: 'Invalid coordinates.' });
      const { data, error } = await db.from('places')
        .insert({ cat, name: String(name).trim().slice(0, 80), lat, lng, created_by: user.name })
        .select('id, cat, name, lat, lng, created_by').single();
      if (error) return send(res, 500, { error: 'Could not save place.' });
      return send(res, 200, { place: data });
    }

    if (req.method === 'DELETE') {
      const url = new URL(req.url, 'http://x');
      const id = url.searchParams.get('id');
      if (!id) return send(res, 400, { error: 'Missing id.' });
      const { error } = await db.from('places').delete().eq('id', id);
      if (error) return send(res, 500, { error: 'Could not delete place.' });
      return send(res, 200, { ok: true });
    }

    return send(res, 405, { error: 'Method not allowed' });
  } catch (e) {
    return send(res, 500, { error: 'Server error.', detail: String(e.message || e) });
  }
};
