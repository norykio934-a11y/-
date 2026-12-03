import { defineConfig } from 'vite';
import https from 'node:https';

function localTtsProxyPlugin() {
  const handleTts = (req, res, next) => {
    if (!req.url || !req.url.startsWith('/api/tts')) return next();
    try {
      const urlObj = new URL(req.url, 'http://localhost');
      const rawText = urlObj.searchParams.get('text') || '';
      const text = rawText.replace(/\s+/g, ' ').trim().slice(0, 190);
      if (!text) {
        res.statusCode = 400;
        res.end('Missing text');
        return;
      }
      const target =
        'https://translate.google.com/translate_tts?ie=UTF-8&tl=ar&client=tw-ob&q=' +
        encodeURIComponent(text);

      https
        .get(
          target,
          {
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
              Referer: 'https://translate.google.com/'
            }
          },
          (upstream) => {
            if (upstream.statusCode !== 200) {
              res.statusCode = 502;
              res.end('TTS upstream error');
              upstream.resume();
              return;
            }
            const chunks = [];
            upstream.on('data', (c) => chunks.push(c));
            upstream.on('end', () => {
              const buf = Buffer.concat(chunks);
              res.statusCode = 200;
              res.setHeader('Content-Type', 'audio/mpeg');
              res.setHeader('Cache-Control', 'public, max-age=86400');
              res.end(buf);
            });
          }
        )
        .on('error', () => {
          res.statusCode = 502;
          res.end('TTS network error');
        });
    } catch (_) {
      res.statusCode = 500;
      res.end('TTS proxy error');
    }
  };

  return {
    name: 'local-arabic-tts-proxy',
    configureServer(server) {
      server.middlewares.use(handleTts);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handleTts);
    }
  };
}

export default defineConfig({
  base: '/',
  plugins: [localTtsProxyPlugin()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three']
        }
      }
    }
  }
});
