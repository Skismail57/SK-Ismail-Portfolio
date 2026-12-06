// ---- 404 handler (put AFTER every route and express.static, right before app.listen) ----
const path = require('path');
app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
  if (req.method === 'GET' && (req.accepts(['html', 'json']) === 'html')) {
    return res.status(404).sendFile(path.join(__dirname, 'unplugged', 'index.html'));
  }
  res.status(404).type('text').send('Not found');
});
