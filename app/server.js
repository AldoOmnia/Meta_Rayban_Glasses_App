var http = require('http');
var fs = require('fs');
var path = require('path');

/* Local default 8765 avoids collision with other projects on 3000. Vercel sets PORT. */
var PORT = process.env.PORT || 8765;

var mimeTypes = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

function sendFile(res, filePath) {
  var ext = path.extname(filePath);
  var contentType = mimeTypes[ext] || 'application/octet-stream';

  fs.readFile(filePath, function(err, content) {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<h1>404 Not Found</h1>');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
}

var server = http.createServer(function(req, res) {
  var raw = decodeURIComponent(req.url.split('?')[0]);
  var rel = raw === '/' ? 'index.html' : raw.replace(/^\//, '');
  if (!rel || rel.indexOf('..') !== -1) {
    res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h1>Forbidden</h1>');
    return;
  }
  var filePath = path.join(__dirname, path.normalize(rel));
  if (!filePath.startsWith(__dirname)) {
    res.writeHead(403, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h1>Forbidden</h1>');
    return;
  }

  fs.stat(filePath, function(err, st) {
    if (!err && st.isDirectory()) {
      sendFile(res, path.join(filePath, 'index.html'));
      return;
    }
    sendFile(res, filePath);
  });
});

server.listen(PORT, function() {
  console.log('Hub running at http://localhost:' + PORT);
});
