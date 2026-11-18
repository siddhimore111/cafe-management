const os = require('os');
const fs = require('fs');
const path = require('path');

function getActiveWifiIp() {
  const interfaces = os.networkInterfaces();
  
  // 1. Prefer Wi-Fi / WLAN adapter
  for (const [name, addrs] of Object.entries(interfaces)) {
    if (/wi-?fi|wlan/i.test(name) && !/virtual|vet|vEthernet/i.test(name)) {
      const match = addrs.find(a => a.family === 'IPv4' && !a.internal);
      if (match) return match.address;
    }
  }

  // 2. Prefer Ethernet
  for (const [name, addrs] of Object.entries(interfaces)) {
    if (/ethernet/i.test(name) && !/virtual|vet|vEthernet/i.test(name)) {
      const match = addrs.find(a => a.family === 'IPv4' && !a.internal);
      if (match) return match.address;
    }
  }

  // 3. Fallback to any non-internal IPv4 that isn't Windows Hotspot (192.168.137.x)
  for (const [name, addrs] of Object.entries(interfaces)) {
    for (const a of addrs) {
      if (a.family === 'IPv4' && !a.internal && !a.address.startsWith('192.168.137.')) {
        return a.address;
      }
    }
  }

  // 4. Fallback to any active non-internal IPv4
  for (const [name, addrs] of Object.entries(interfaces)) {
    for (const a of addrs) {
      if (a.family === 'IPv4' && !a.internal) {
        return a.address;
      }
    }
  }

  return 'localhost';
}

const activeIp = getActiveWifiIp();
console.log(`[sync-ip] Active Network IP detected: ${activeIp}`);

// Update .env.local
const envLocalPath = path.join(__dirname, '..', '.env.local');
const envContent = `# Local developer environment overrides (auto-synced)
REACT_NATIVE_PACKAGER_HOSTNAME=${activeIp}
`;
fs.writeFileSync(envLocalPath, envContent, 'utf8');
console.log(`[sync-ip] Updated .env.local with REACT_NATIVE_PACKAGER_HOSTNAME=${activeIp}`);

// Update src/config/api.ts DEFAULT_SERVER_IP if needed
const apiTsPath = path.join(__dirname, '..', 'src', 'config', 'api.ts');
if (fs.existsSync(apiTsPath)) {
  let apiContent = fs.readFileSync(apiTsPath, 'utf8');
  const ipRegex = /export const DEFAULT_SERVER_IP = ['"][^'"]+['"];/;
  if (ipRegex.test(apiContent)) {
    apiContent = apiContent.replace(ipRegex, `export const DEFAULT_SERVER_IP = '${activeIp}';`);
    fs.writeFileSync(apiTsPath, apiContent, 'utf8');
    console.log(`[sync-ip] Updated src/config/api.ts with DEFAULT_SERVER_IP='${activeIp}'`);
  }
}
