'use strict';

function sendCapacityExhausted(res, req, error) {
  if (!error || error.code !== 'CAPACITY_EXHAUSTED') return false;

  res.status(503).json({
    code: 'CAPACITY_EXHAUSTED',
    canUsePersonalKey: error.canUsePersonalKey === true,
    requiresLogin: !req || !req.user
  });
  return true;
}

module.exports = { sendCapacityExhausted };
