const bcrypt = require('bcryptjs');
const { supa, signToken, readBody, send } = require('../lib/supa');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  try {
    const { name, pin } = await readBody(req);
    const nm = (name || '').trim();
    if (nm.length < 2) return send(res, 400, { error: 'Enter your name.' });
    if (!/^\d{6}$/.test(pin || '')) return send(res, 400, { error: 'Password must be exactly 6 digits.' });

    const db = supa();
    const nameKey = nm.toLowerCase();
    const { data: existing } = await db.from('users').select('id').eq('name_key', nameKey).maybeSingle();
    if (existing) return send(res, 409, { error: 'That name is already registered — log in instead.' });

    const pinHash = await bcrypt.hash(pin, 10);
    const { data, error } = await db.from('users')
      .insert({ name: nm, name_key: nameKey, pin_hash: pinHash })
      .select('id, name').single();
    if (error) return send(res, 500, { error: 'Could not create account.' });

    const token = signToken({ uid: data.id, name: data.name });
    return send(res, 200, { token, name: data.name });
  } catch (e) {
    return send(res, 500, { error: 'Server error.', detail: String(e.message || e) });
  }
};
