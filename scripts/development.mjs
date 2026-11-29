import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const cloud = process.env.CODESPACES === 'true'
const domain = process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN || 'app.github.dev'
const host = cloud ? process.env.CODESPACE_NAME + '-5173.' + domain : 'localhost'
const origin = (cloud ? 'https://' : 'http://') + host
const env = { ...process.env, APP_ORIGIN: origin, COOKIE_SECURE: String(cloud),
  SPRING_PROFILES_ACTIVE: 'demo', SERVER_PORT: '8080', SERVER_ADDRESS: '127.0.0.1',
  BACKUP_ENABLED: 'false', DEV_WEB_HOST: host, DB_URL: 'jdbc:h2:file:./data/development' }
if ([env.TOSS_CLIENT_KEY, env.TOSS_SECRET_KEY].some(key => key && !key.startsWith('test_'))) {
  throw new Error('개발 환경에는 토스 테스트 키만 설정하세요.')
}
const children = []
let closing = false
function stop(code) {
  if (closing) return
  closing = true
  process.exitCode = code
  for (const child of children) {
    if (!child.pid || child.exitCode !== null) continue
    if (process.platform === 'win32') {
      spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' })
    } else {
      try { process.kill(-child.pid, 'SIGTERM') } catch (error) { if (error.code !== 'ESRCH') throw error }
    }
  }
}
function run(command, args, folder, windowsShell = false) {
  const child = spawn(command, args, { cwd: fileURLToPath(new URL(folder, root)), env,
    stdio: 'inherit', detached: process.platform !== 'win32', shell: windowsShell && process.platform === 'win32' })
  children.push(child)
  child.on('error', error => { console.error(error.message); stop(1) })
  child.on('exit', code => stop(code ?? 1))
}
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
console.log('설매 웹:', origin)
run('mvn', ['spring-boot:run'], 'backend', true)
run(process.execPath, ['node_modules/vite/bin/vite.js', '--port', '5173', '--strictPort', '--host', cloud ? '0.0.0.0' : 'localhost'], 'frontend')
