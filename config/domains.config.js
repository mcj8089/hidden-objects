/**
 * ============================================================================
 * domains.config.js —— 域名锁配置
 * ----------------------------------------------------------------------------
 * 只允许 localhost 与 pipygames.com 正常运行；其它域名加载完成 3 秒后跳转。
 * 安全说明：
 *  - 只做「精确 + 合法子域」匹配，禁止端口绕过、禁止调试后门；
 *  - 配置对象 Object.freeze，运行时被改也立即失效；
 *  - file:// 放行是为了 single.html 双击即玩（离线交付硬要求）。
 * ============================================================================
 */
export const DOMAIN_CONFIG = Object.freeze({
  enabled: true,
  /** 精确白名单（hostname，小写，不含端口） */
  allowExact: Object.freeze(['localhost', '127.0.0.1', '::1', 'pipygames.com', 'www.pipygames.com']),
  /** 合法子域后缀，必须以点开头，防止 evilpipygames.com 之类的伪装 */
  allowSuffix: Object.freeze(['.pipygames.com']),
  /** 跳转目标与等待时间 */
  redirectUrl: 'https://pipygames.com',
  redirectDelay: 3000,
  /** 本地双击 single.html 放行 */
  allowFileProtocol: true,
});

/** 规范化并判断 host 是否被授权。没有任何旁路开关。 */
export function isAllowedHost(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/\.$/, '').replace(/^\[|\]$/g, '');
  if (!h) return false;
  if (DOMAIN_CONFIG.allowExact.indexOf(h) >= 0) return true;
  for (const s of DOMAIN_CONFIG.allowSuffix) {
    if (h.length > s.length && h.endsWith(s)) return true;
  }
  return false;
}

export default DOMAIN_CONFIG;
