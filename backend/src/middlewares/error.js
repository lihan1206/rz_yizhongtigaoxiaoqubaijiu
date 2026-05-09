const logger = require('../utils/logger');

function errorMiddleware(error, req, res, next) {
  logger.error({
    message: error.message,
    stack: error.stack,
    path: req.path,
    method: req.method
  });

  if (res.headersSent) {
    return next(error);
  }

  return res.status(error.status || 500).json({
    message: error.expose ? error.message : '服务器内部错误，请稍后重试。'
  });
}

module.exports = errorMiddleware;
