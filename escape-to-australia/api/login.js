const bcrypt = require('bcryptjs');
const { supa, signToken, readBody, send } = require('../lib/supa');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  try {
    const { name, pin } = await readBody(req);
    const nm = (name || '').trim();
    if (!nm || !/^\d{6}$/.test(pin || '')) return send(res, 400, { error: 'Enter your name and 6-digit password.' });

    const db = supa();
    const { data: user } = await db.from('users')
      .select('id, name, pin_hash').eq('name_key', nm.toLowerCase()).maybeSingle();
    if (!user) return send(res, 404, { error: 'No account with that name. Register first.' });

    const ok = await bcrypt.compare(pin, user.pin_hash);
    if (!ok) return send(res, 401, { error: 'Wrong 6-digit password. Try again.' }); // no retry limit

    const token = signToken({ uid: user.id, name: user.name });
    return send(res, 200, { token, name: user.name });
  } catch (e) {
    return send(res, 500, { error: 'Server error.', detail: String(e.message || e) });
  }
};
