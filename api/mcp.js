/* Rayyap public-information MCP endpoint (read-only), ported from the Hostinger PHP implementation. */
const serverInfo = { name: 'com.rayyap/public-information', title: 'Rayyap Public Information MCP', version: '1.0.0' };
const serverMeta = () => ({ 'io.modelcontextprotocol/serverInfo': serverInfo });
const publicTools = () => ([
  { name: 'get_public_site_overview', title: 'Get public site overview', description: 'Returns public information about Rayyap and the languages and services described on its website. Does not execute transactions.', inputSchema: { type: 'object', properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false } },
  { name: 'get_service_details', title: 'Get service details', description: 'Returns a public service description and its information URL. This tool does not create reservations or money transfers.', inputSchema: { type: 'object', properties: { service: { type: 'string', enum: ['traveler_dollar_reservation', 'western_union', 'branches', 'tracking'] } }, required: ['service'], additionalProperties: false }, annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false } },
  { name: 'get_contact_details', title: 'Get contact details', description: 'Returns the public telephone, email, WhatsApp and contact page displayed by Rayyap.', inputSchema: { type: 'object', properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false } }
]);
function callPublicTool(name, args = {}) {
  if (name === 'get_public_site_overview') return 'شركة الريان للصرافة عبر rayyap.com تنشر معلومات عن حجز الدولار للمسافرين وتحويل الأموال عبر Western Union وتتبع الطلبات والفروع. اللغات المتاحة: العربية والإنجليزية والكردية السورانية والفارسية. الصفحة الرئيسية: https://rayyap.com/ . لا تنفذ هذه الأداة حجوزات أو تحويلات أو مدفوعات.';
  if (name === 'get_service_details') {
    const map = {
      traveler_dollar_reservation: ['حجز الدولار للمسافرين', 'https://rayyap.com/services/traveler-dollar-reservation/', 'معلومات عن متطلبات السفر وخطوات طلب حجز الدولار ومواقع الاستلام. يجب مراجعة تفاصيل الصفحة وانتظار تأكيد الشركة؛ هذه الأداة لا تنشئ حجزاً.'],
      western_union: ['تحويل الأموال عبر Western Union', 'https://rayyap.com/services/western-union.html', 'معلومات عن خدمة Western Union وطرق الدفع والمستندات وتتبع الطلب والحوالة. هذه الأداة لا ترسل حوالة أو تنشئ طلب تحويل.'],
      branches: ['الفروع وأماكن الاستلام', 'https://rayyap.com/branches-locations.html', 'المعلومات المنشورة عن الفروع وأماكن الاستلام. يرجى مراجعة الصفحة للحصول على التفاصيل الحالية.'],
      tracking: ['تتبع الطلبات', 'https://rayyap.com/track.html', 'صفحة معلومات تتبع الطلبات؛ لا تطلب من هذه الأداة إدخال بيانات شخصية أو مستندات.']
    };
    const item = map[String(args.service || '')];
    return item ? `${item[0]}\n${item[2]}\n${item[1]}` : null;
  }
  if (name === 'get_contact_details') return 'الهاتف: +9647839803126\nالبريد: info@rayyap.com\nWhatsApp: https://wa.me/9647839803126\nصفحة التواصل: https://rayyap.com/contact.html';
  return null;
}
function send(res, id, result, status = 200) {
  res.status(status).json({ jsonrpc: '2.0', id, result });
}
function fail(res, id, code, message, status = 200) {
  res.status(status).json({ jsonrpc: '2.0', id, error: { code, message } });
}
module.exports = async (req, res) => {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept, MCP-Protocol-Version, Mcp-Method, Mcp-Name');
  res.setHeader('Access-Control-Max-Age', '86400');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST, OPTIONS'); return res.status(405).json({ error: 'Method Not Allowed', allowed: ['POST', 'OPTIONS'] }); }
  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || typeof body !== 'object' || Array.isArray(body) || body.jsonrpc !== '2.0' || !body.method) return fail(res, body?.id ?? null, -32700, 'Parse error or invalid JSON-RPC request', 400);
  const method = String(body.method);
  const params = body.params && typeof body.params === 'object' && !Array.isArray(body.params) ? body.params : {};
  const id = body.id ?? null;
  if (!Object.prototype.hasOwnProperty.call(body, 'id')) return res.status(202).end();
  const meta = params._meta && typeof params._meta === 'object' ? params._meta : {};
  const protocolFromMeta = meta['io.modelcontextprotocol/protocolVersion'];
  const clientCapabilities = meta['io.modelcontextprotocol/clientCapabilities'];
  const protocolHeader = req.headers['mcp-protocol-version'] || '';
  const modern = protocolFromMeta === '2026-07-28' || protocolHeader === '2026-07-28' || method === 'server/discover';
  if (modern) {
    if (protocolHeader !== '2026-07-28' || protocolFromMeta !== '2026-07-28') return fail(res, id, -32022, 'Unsupported or mismatched MCP protocol version.', 400);
    if (!clientCapabilities || typeof clientCapabilities !== 'object') return fail(res, id, -32021, 'Modern MCP requests must include client capabilities in params._meta.', 400);
    if (!req.headers['mcp-method'] || req.headers['mcp-method'] !== method) return fail(res, id, -32020, 'Mcp-Method header is required and must match the JSON-RPC method.', 400);
    if (method === 'tools/call' && (!req.headers['mcp-name'] || req.headers['mcp-name'] !== String(params.name || ''))) return fail(res, id, -32020, 'Mcp-Name header is required and must match params.name.', 400);
  }
  if (method === 'server/discover') {
    return send(res, id, { resultType: 'complete', supportedVersions: ['2026-07-28', '2025-11-25', '2025-06-18'], capabilities: { tools: { listChanged: false }, extensions: {} }, ttlMs: 300000, cacheScope: 'public', _meta: serverMeta(), instructions: 'Read-only public information about the website. No reservation, money-transfer, payment, document-upload or account-changing tools are provided.' });
  }
  if (method === 'initialize') {
    if (modern) return fail(res, id, -32601, 'initialize is not available in the stateless 2026-07-28 protocol.');
    const requested = String(params.protocolVersion || '2025-06-18');
    const negotiated = ['2025-11-25', '2025-06-18', '2025-03-26'].includes(requested) ? requested : '2025-06-18';
    return send(res, id, { protocolVersion: negotiated, capabilities: { tools: { listChanged: false } }, serverInfo, instructions: 'Read-only public information. No bookings, transfers, payments, uploads or account changes.' });
  }
  if (method === 'ping') return send(res, id, modern ? { _meta: serverMeta() } : {});
  if (method === 'tools/list') return send(res, id, modern ? { tools: publicTools(), ttlMs: 300000, cacheScope: 'public', _meta: serverMeta() } : { tools: publicTools() });
  if (method === 'tools/call') {
    const text = callPublicTool(String(params.name || ''), params.arguments || {});
    const result = text === null ? { content: [{ type: 'text', text: 'Unknown tool or unsupported argument.' }], isError: true } : { content: [{ type: 'text', text }], isError: false };
    if (modern) result._meta = serverMeta();
    return send(res, id, result);
  }
  return fail(res, id, -32601, 'Method not found.');
};
