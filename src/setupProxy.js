const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function (app) {
  app.use(
    '/api',
    createProxyMiddleware({
      target: 'https://kisandailyfresh.in',
      changeOrigin: true,
      secure: true,
      onProxyReq: (proxyReq, req) => {
        // Forward Authorization header explicitly
        if (req.headers['authorization']) {
          proxyReq.setHeader('Authorization', req.headers['authorization']);
        }
      },
    })
  );
};
