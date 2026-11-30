const crypto = require('crypto');

function verifyHmacSignature(secret, headerName) {
  return (req, res, next) => {
    const provided = Buffer.from(req.headers[headerName] || '');
    const expected = Buffer.from(
      crypto.createHmac('sha256', secret).update(req.rawBody || Buffer.alloc(0)).digest('hex')
    );
    if (provided.length !== expected.length || !crypto.timingSafeEqual(provided, expected)) {
      return res.status(401).json({ error: 'invalid_signature' });
    }
    return next();
  };
}

module.exports = { verifyHmacSignature };
