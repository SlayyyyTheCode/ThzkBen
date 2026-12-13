const { send } = require('../lib/supa');

// Exposes only the public, referrer-restricted Google Maps browser key.
module.exports = async (req, res) => {
  return send(res, 200, { mapsKey: process.env.GOOGLE_MAPS_API_KEY || '' });
};
