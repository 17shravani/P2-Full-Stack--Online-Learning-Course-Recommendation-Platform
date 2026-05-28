const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  // Check authorization header
  const authHeader = req.header('Authorization');
  if (!authHeader) {
    return res.status(401).json({ message: 'No authorization token. Access denied.' });
  }

  // Expect "Bearer <token>" format
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ message: 'Token format invalid. Use Bearer <token>.' });
  }

  const token = parts[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'auralearn_quantum_secret_key_2026_super_secure');
    req.user = decoded; // Bind payload (id, role)
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token is expired or invalid. Re-authenticate.' });
  }
};
