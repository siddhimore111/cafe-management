import { createLogger, defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import net from 'node:net';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { exec, spawn } from 'node:child_process';

const logger = createLogger();
const originalLoggerError = logger.error;
logger.error = (msg, options) => {
  const messageStr = typeof msg === 'string' ? msg : '';
  const errStr = options?.error?.message || '';
  if (
    (messageStr.includes('http proxy error') || messageStr.includes('ECONNREFUSED') || messageStr.includes('ECONNRESET') || messageStr.includes('AggregateError')) &&
    (messageStr.includes('ECONNREFUSED') || messageStr.includes('ECONNRESET') || errStr.includes('ECONNREFUSED') || errStr.includes('ECONNRESET') || messageStr.includes('AggregateError'))
  ) {
    // Suppress noisy transient proxy ECONNREFUSED/ECONNRESET logs when backend is starting, restarting, or SSE streams reconnect
    return;
  }
  originalLoggerError(msg, options);
};

const BACKEND_PORT = 8080;
const LOCK_FILE = path.join(os.tmpdir(), 'ajalkar-cafe-backend-launch.lock');
const BACKEND_LOG_FILE = path.join(os.tmpdir(), 'ajalkar-cafe-backend-dev.log');
let backendLaunchPromise: Promise<void> | null = null;
let backendStartingUntil = 0;

function isPortOpen(port: number, host = '127.0.0.1'): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    let settled = false;
    const finish = (result: boolean) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(350);
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
    socket.connect(port, host);
  });
}

function getLatestMtimeMs(dir: string): number {
  let latest = 0;
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        latest = Math.max(latest, getLatestMtimeMs(fullPath));
      } else {
        latest = Math.max(latest, fs.statSync(fullPath).mtimeMs);
      }
    }
  } catch {
    // ignore missing dir
  }
  return latest;
}

function isBackendProcessAlreadyRunning(): Promise<boolean> {
  if (process.platform !== 'win32') return Promise.resolve(false);
  return new Promise((resolve) => {
    exec(
      'powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -match \'CafeApplication|cafe-backend|spring-boot:run\' } | Select-Object -First 1 -ExpandProperty ProcessId"',
      { timeout: 3000 },
      (err, stdout) => {
        if (err) {
          resolve(false);
          return;
        }
        resolve(Boolean(stdout && stdout.trim().length > 0));
      }
    );
  });
}

function readLockTimestamp(): number {
  try {
    if (!fs.existsSync(LOCK_FILE)) return 0;
    const raw = fs.readFileSync(LOCK_FILE, 'utf8').trim();
    const ts = Number(raw);
    return Number.isFinite(ts) ? ts : 0;
  } catch {
    return 0;
  }
}

async function ensureBackendRunning(backendDir: string): Promise<void> {
  if (await isPortOpen(BACKEND_PORT)) {
    backendStartingUntil = 0;
    return;
  }

  if (Date.now() - readLockTimestamp() < 35000) {
    backendStartingUntil = Math.max(backendStartingUntil, readLockTimestamp() + 35000);
    return;
  }

  if (backendLaunchPromise) return backendLaunchPromise;

  backendLaunchPromise = (async () => {
    try {
      if (await isPortOpen(BACKEND_PORT)) return;
      if (await isBackendProcessAlreadyRunning()) {
        fs.writeFileSync(LOCK_FILE, String(Date.now()));
        backendStartingUntil = Date.now() + 25000;
        return;
      }

      if (!fs.existsSync(backendDir)) return;

      fs.writeFileSync(LOCK_FILE, String(Date.now()));
      backendStartingUntil = Date.now() + 35000;

      const jarPath = path.join(backendDir, 'target', 'cafe-backend-0.0.1-SNAPSHOT.jar');
      const srcDir = path.join(backendDir, 'src', 'main');
      const hasFreshJar =
        fs.existsSync(jarPath) && fs.statSync(jarPath).mtimeMs >= getLatestMtimeMs(srcDir);

      const logFd = fs.openSync(BACKEND_LOG_FILE, 'a');
      const env = { ...process.env };
      const extraMavenBin = 'C:\\Users\\om bharat more\\Downloads\\apache-maven-3.9.16-bin\\apache-maven-3.9.16\\bin';
      if (process.platform === 'win32' && !String(env.PATH || '').includes(extraMavenBin) && fs.existsSync(extraMavenBin)) {
        env.PATH = `${extraMavenBin};${env.PATH || ''}`;
      }
      // Ensure Java is on PATH for the spawned child process (fixes ENOENT on Windows)
      const javaHome = process.env.JAVA_HOME;
      const javaOraclePath = 'C:\\Program Files\\Common Files\\Oracle\\Java\\javapath';
      if (process.platform === 'win32') {
        const extraJavaBin = javaHome ? `${javaHome}\\bin` : javaOraclePath;
        if (!String(env.PATH || '').includes(extraJavaBin)) {
          env.PATH = `${extraJavaBin};${env.PATH || ''}`;
        }
      }

      const cmd = hasFreshJar ? 'java' : process.platform === 'win32' ? 'mvn.cmd' : 'mvn';
      const args = hasFreshJar ? ['-jar', jarPath] : ['spring-boot:run'];

      logger.info(`[Backend Auto-Start] Port 8080 offline; launching ${cmd} ${args.join(' ')} cleanly in background...`);
      const child = spawn(cmd, args, {
        cwd: backendDir,
        detached: true,
        windowsHide: true,
        shell: process.platform === 'win32' && cmd.endsWith('.cmd'),
        stdio: ['ignore', logFd, logFd],
        env,
      });
      child.unref();
      fs.closeSync(logFd);
    } catch (err) {
      logger.warn(`[Backend Auto-Start] Could not spawn backend automatically: ${(err as Error)?.message}`);
    } finally {
      backendLaunchPromise = null;
    }
  })();

  return backendLaunchPromise;
}

function backendEnsurePlugin(): Plugin {
  const backendDir = path.resolve(__dirname, '../backend');
  return {
    name: 'ajalkar-backend-auto-ensure',
    configureServer() {
      void ensureBackendRunning(backendDir);
    },
  };
}

export default defineConfig({
  customLogger: logger,
  plugins: [react(), backendEnsurePlugin()],
  server: {
    port: 5173,
    strictPort: false,
    host: true,
    open: '/get-started?step=1',
    watch: {
      ignored: ['**/dist/**', '**/.git/**'],
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
        ws: true,
        configure: (proxy) => {
          const backendDir = path.resolve(__dirname, '../backend');
          proxy.on('error', (_err, _req, res) => {
            void ensureBackendRunning(backendDir);
            // Gracefully handle backend connection refusal without crashing or polluting stderr
            if (res && 'writeHead' in res && !(res as any).headersSent) {
              try {
                (res as any).writeHead(503, { 'Content-Type': 'application/json', 'Retry-After': '2' });
                (res as any).end(
                  JSON.stringify({
                    status: 503,
                    starting: Date.now() < backendStartingUntil,
                    error: 'Backend server is starting or reconnecting...',
                  })
                );
              } catch {}
            }
          });
        },
      },
      '/actuator': {
        target: 'http://127.0.0.1:8080',
        changeOrigin: true,
        configure: (proxy) => {
          const backendDir = path.resolve(__dirname, '../backend');
          proxy.on('error', (_err, _req, res) => {
            void ensureBackendRunning(backendDir);
            if (res && 'writeHead' in res && !(res as any).headersSent) {
              try {
                const isStarting = Date.now() < backendStartingUntil;
                (res as any).writeHead(200, { 'Content-Type': 'application/json' });
                (res as any).end(
                  JSON.stringify({
                    status: isStarting ? 'STARTING' : 'DOWN',
                    offline: true,
                  })
                );
              } catch {}
            }
          });
        },
      },
    },
  },
});
