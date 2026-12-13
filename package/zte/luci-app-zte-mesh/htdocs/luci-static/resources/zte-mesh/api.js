'use strict';
'require baseclass';
'require rpc';
'require uci';

var SVG_NS = 'http://www.w3.org/2000/svg';
var XLINK_NS = 'http://www.w3.org/1999/xlink';
var CSS_ID = 'zmesh-css-v4';
var ouiPromise = null;

function ensureOUI() {
	if (typeof window === 'undefined' || typeof document === 'undefined')
		return Promise.resolve(null);
	if (window.luciOUI && typeof window.luciOUI.resolve === 'function')
		return Promise.resolve(window.luciOUI);
	if (!ouiPromise) {
		ouiPromise = Promise.all([
			L.resolveDefault(uci.load('oui'), null),
			new Promise(function(resolve) {
				if (window.luciOUI) {
					resolve(window.luciOUI);
					return;
				}
				var script = document.createElement('script');
				script.src = L.resource('oui/oui.js') + '?v=11';
				script.onload = function() { resolve(window.luciOUI || null); };
				script.onerror = function() { resolve(null); };
				document.head.appendChild(script);
			})
		]).then(function(res) {
			var oui = res[1];
			if (oui && typeof oui.setDevices === 'function') {
				try {
					oui.setDevices(uci.sections('oui', 'device'));
				} catch (e) {}
			}
			return oui;
		});
	}
	return ouiPromise;
}

function setSvgImageHref(imgEl, src) {
	if (!imgEl || !src)
		return;
	imgEl.setAttribute('href', src);
	try {
		imgEl.setAttributeNS(XLINK_NS, 'xlink:href', src);
	} catch (e) {}
}

function decorateOUI(el, mac, opts) {
	if (!el)
		return;
	ensureOUI().then(function(oui) {
		if (oui && typeof oui.decorate === 'function')
			oui.decorate(el, mac, opts || false);
	});
}

var callGetDashboard = rpc.declare({
	object: 'luci.zte_mesh',
	method: 'get_dashboard',
	expect: { '': {} }
});

var callGetConfig = rpc.declare({
	object: 'luci.zte_mesh',
	method: 'get_config',
	expect: { '': {} }
});

var callGetDiag = rpc.declare({
	object: 'luci.zte_mesh',
	method: 'get_diag',
	expect: { '': {} }
});

var callSaveQuick = rpc.declare({
	object: 'luci.zte_mesh',
	method: 'save_quick',
	params: [ 'payload' ],
	expect: { '': {} }
});

var callSaveNodeOverride = rpc.declare({
	object: 'luci.zte_mesh',
	method: 'save_node_override',
	params: [ 'payload' ],
	expect: { '': {} }
});

var callSaveAdvanced = rpc.declare({
	object: 'luci.zte_mesh',
	method: 'save_advanced',
	params: [ 'payload' ],
	expect: { '': {} }
});

var callMeshAction = rpc.declare({
	object: 'luci.zte_mesh',
	method: 'mesh_action',
	params: [ 'payload' ],
	expect: { '': {} }
});

function ensureCss() {
	if (typeof document === 'undefined' || document.getElementById(CSS_ID))
		return;
	var link = document.createElement('link');
	link.id = CSS_ID;
	link.rel = 'stylesheet';
	link.href = L.resource('zte-mesh/zte-mesh.css') + '?v=2.2.0';
	document.head.appendChild(link);
}

function svgEl(tag, attrs, children) {
	var el = document.createElementNS(SVG_NS, tag);
	Object.keys(attrs || {}).forEach(function(k) {
		if (attrs[k] !== null && attrs[k] !== undefined)
			el.setAttribute(k, String(attrs[k]));
	});
	(children || []).forEach(function(c) {
		if (typeof c === 'string')
			el.appendChild(document.createTextNode(c));
		else if (c)
			el.appendChild(c);
	});
	return el;
}

function pill(tone, text) {
	return E('span', { 'class': 'zmesh-pill zmesh-pill-' + tone }, text);
}

function formatHostUrl(ip, path) {
	var s = String(ip || '').trim();
	if (!s || s === '0.0.0.0' || s === '::' || s === 'DHCP' || s.indexOf('L2-') === 0)
		return '';
	var proto = (typeof window !== 'undefined' && window.location && window.location.protocol === 'https:') ? 'https://' : 'http://';
	var suffix = path || '/cgi-bin/luci/admin/network/zte-mesh';
	if (/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(s)) {
		var parts = s.split('.');
		for (var i = 0; i < 4; i++) {
			if (Number(parts[i]) > 255)
				return '';
		}
		return proto + s + suffix;
	}
	if (/^[0-9a-fA-F:]+$/.test(s) && s.indexOf(':') >= 0)
		return proto + '[' + s + ']' + suffix;
	return '';
}

function formatControllerUrl(ip) {
	return formatHostUrl(ip, '/cgi-bin/luci/admin/network/zte-mesh');
}

function roleLabel(role) {
	if (role === 'master')
		return '纯有线主控 AC (Master)';
	if (role === 'controller' || role === 'main')
		return '主控路由 (Main)';
	if (role === 'agent' || role === 'slave')
		return '子路由 (Agent)';
	if (role === 'unconfigured')
		return '待配对新机';
	return role || 'Controller';
}

function archLabel(arch) {
	var map = {
		'zwrt_hybrid': 'ZWRT 全融合 (ZWRT+中兴+易展+FTTR+通用L2)',
		'zte_oem_1905': 'ZTE 原厂 1905 专有兼容',
		'easymesh_std': 'EasyMesh R2 跨品牌标准',
		'openwrt_batman': 'OpenWrt 802.11s + batman-adv',
		'openwrt_roam': 'OpenWrt usteer / DAWN 协同'
	};
	return map[arch] || 'ZWRT 全融合';
}

function isOemStockProto(proto) {
	return (proto === 'zte-1905' || proto === 'tplink-easymesh' ||
		proto === 'ext-ap' || proto === 'easymesh');
}

function protoTag(node) {
	if (node.is_fttr_onu || node.proto === 'fttr-omci')
		return 'FTTR-OMCI';
	if (node.proto === 'tplink-easymesh')
		return 'TP-Link 易展直连';
	if (node.proto === 'ext-ap')
		return '通用 L2 (接口已预留)';
	if (node.proto === 'zte-1905')
		return 'ZTE-1905 原厂';
	if (node.proto === 'easymesh')
		return 'EasyMesh R2';
	return 'ZWRT · ' + String(node.driver || 'mt76').toUpperCase();
}

function backhaulLabel(bh) {
	if (bh === 'fttr')
		return 'FTTR 光回程';
	if (bh === 'wired')
		return '有线回程';
	if (bh === 'mwds')
		return 'MWDS 无线回程';
	if (bh === 'wds')
		return '4-Addr WDS 回程';
	return '802.11s 无线回程';
}

function backhaulStyle(node, online) {
	var bh = node.backhaul_type;
	if (online === false || node.blocked) {
		return {
			color: 'var(--zmesh-err)',
			dash: '4,4',
			label: node.blocked ? '光路已隔离' : '节点离线'
		};
	}
	if (node.need_re_pair) {
		return {
			color: 'var(--zmesh-warn)',
			dash: '5,3',
			label: '待重同步新密码'
		};
	}
	if (bh === 'fttr') {
		var weak = (node.optical_health && node.optical_health.level === 'warn') ||
			   (node.onu_rx_dbm !== null && node.onu_rx_dbm !== undefined && Number(node.onu_rx_dbm) < -25.0);
		return {
			color: weak ? 'var(--zmesh-warn)' : 'var(--zmesh-cyan)',
			dash: null,
			label: weak ? 'FTTR 弱光预警' : 'FTTR 光回程'
		};
	}
	if (bh === 'wired') {
		return {
			color: 'var(--zmesh-ok)',
			dash: null,
			label: '有线回程'
		};
	}
	return {
		color: 'var(--zmesh-purple)',
		dash: '6,4',
		label: backhaulLabel(bh)
	};
}

function formatSpeedShort(mbps) {
	var v = Number(mbps || 0);
	if (!isFinite(v) || v <= 0)
		return '';
	if (v >= 9500) return '10G';
	if (v >= 4500) return '5G';
	if (v >= 2300) return '2.5G';
	if (v >= 950 && v <= 1050) return '1G';
	return Math.round(v) + 'M';
}

function truncStr(str, maxChars) {
	var s = String(str || '');
	if (s.length <= maxChars)
		return s;
	return s.slice(0, Math.max(1, maxChars - 1)) + '…';
}

function approxTextPx(str, fontSize) {
	var s = String(str || '');
	var w = 0;
	for (var i = 0; i < s.length; i++)
		w += (s.charCodeAt(i) > 127) ? fontSize * 0.96 : fontSize * 0.58;
	return Math.ceil(w);
}

function truncPx(str, maxPx, fontSize) {
	var s = String(str || '');
	if (approxTextPx(s, fontSize) <= maxPx)
		return s;
	var ellPx = fontSize * 0.85;
	var w = 0;
	var out = '';
	for (var i = 0; i < s.length; i++) {
		var cw = (s.charCodeAt(i) > 127) ? fontSize * 0.96 : fontSize * 0.58;
		if (w + cw + ellPx > maxPx)
			break;
		w += cw;
		out += s.charAt(i);
	}
	return (out || s.slice(0, 1)) + '…';
}

function renderMeshTopologySvg(nodes, onSelectNode) {
	var list = Array.isArray(nodes) ? nodes : [];
	if (!list.length)
		return svgEl('svg', { 'class': 'zmesh-topo-svg', 'viewBox': '0 0 720 180', 'preserveAspectRatio': 'xMidYMid meet' });

	var NODE_W = 268, NODE_H = 100;
	var CLI_W = 214, CLI_H = 46;
	var ROUTER_GAP_X = 196;
	var CLI_GAP_X = 132;
	var ROW_GAP_ROUTER = 22;
	var ROW_GAP_CLI = 10;
	var PAD_X = 28, PAD_Y = 24;
	var MAX_VISIBLE_CLI = 6;

	var root = list.find(function(n) { return n.role === 'controller' || n.role === 'master'; }) || list[0];
	var byId = {};
	list.forEach(function(n) { byId[n.node_id] = n; });

	var childrenMap = {};
	list.forEach(function(n) { childrenMap[n.node_id] = []; });
	var attached = {};
	attached[root.node_id] = true;

	list.forEach(function(n) {
		if (n.node_id === root.node_id)
			return;
		var pid = n.parent_node_id;
		var p = (pid && byId[pid] && pid !== n.node_id) ? byId[pid] : root;
		childrenMap[p.node_id].push(n);
		attached[n.node_id] = true;
	});

	function buildTree(node, depth, seen) {
		seen[node.node_id] = true;
		var item = {
			kind: 'router',
			node: node,
			depth: depth,
			w: NODE_W,
			h: NODE_H,
			children: []
		};
		(childrenMap[node.node_id] || []).forEach(function(ch) {
			if (!seen[ch.node_id])
				item.children.push(buildTree(ch, depth + 1, seen));
		});
		var clis = Array.isArray(node.clients) ? node.clients : [];
		if (clis.length > 0 && (node.online !== false || node.node_id === root.node_id)) {
			var showList = (clis.length > MAX_VISIBLE_CLI) ? clis.slice(0, MAX_VISIBLE_CLI - 1) : clis;
			showList.forEach(function(c) {
				item.children.push({
					kind: 'client',
					client: c,
					parentNode: node,
					depth: depth + 1,
					w: CLI_W,
					h: CLI_H,
					children: []
				});
			});
			if (clis.length > MAX_VISIBLE_CLI) {
				item.children.push({
					kind: 'client_more',
					moreCount: clis.length - (MAX_VISIBLE_CLI - 1),
					totalCount: clis.length,
					parentNode: node,
					depth: depth + 1,
					w: CLI_W,
					h: 36,
					children: []
				});
			}
		}
		return item;
	}

	var treeRoot = buildTree(root, 0, {});

	function computeSubtreeH(item) {
		if (!item.children.length) {
			item.subH = item.h;
			return item.subH;
		}
		var sum = 0;
		item.children.forEach(function(ch, idx) {
			var h = computeSubtreeH(ch);
			sum += h;
			if (idx > 0) {
				var prevKind = item.children[idx - 1].kind;
				sum += (prevKind === 'router' || ch.kind === 'router') ? ROW_GAP_ROUTER : ROW_GAP_CLI;
			}
		});
		item.subH = Math.max(item.h, sum);
		return item.subH;
	}

	computeSubtreeH(treeRoot);

	var allItems = [];
	var edges = [];
	var maxRight = 0;

	function placeTree(item, xLeft, yTop, parentItem) {
		item.x = xLeft;
		item.cy = Math.round(yTop + item.subH / 2);
		item.y = Math.round(item.cy - item.h / 2);
		if (item.x + item.w > maxRight)
			maxRight = item.x + item.w;
		allItems.push(item);
		if (parentItem)
			edges.push({ parent: parentItem, child: item });

		if (!item.children.length)
			return;
		var totalChildrenH = 0;
		item.children.forEach(function(ch, idx) {
			totalChildrenH += ch.subH;
			if (idx > 0) {
				var prevKind = item.children[idx - 1].kind;
				totalChildrenH += (prevKind === 'router' || ch.kind === 'router') ? ROW_GAP_ROUTER : ROW_GAP_CLI;
			}
		});
		var curY = yTop + Math.round((item.subH - totalChildrenH) / 2);
		item.children.forEach(function(ch, idx) {
			if (idx > 0) {
				var prevKind = item.children[idx - 1].kind;
				curY += (prevKind === 'router' || ch.kind === 'router') ? ROW_GAP_ROUTER : ROW_GAP_CLI;
			}
			var gapX = (ch.kind === 'router') ? ROUTER_GAP_X : CLI_GAP_X;
			placeTree(ch, item.x + item.w + gapX, curY, item);
			curY += ch.subH;
		});
	}

	placeTree(treeRoot, PAD_X, PAD_Y, null);

	var width = Math.max(660, maxRight + PAD_X);
	var height = Math.max(196, treeRoot.subH + PAD_Y * 2);
	var svg = svgEl('svg', {
		'class': 'zmesh-topo-svg',
		'viewBox': '0 0 ' + width + ' ' + height,
		'preserveAspectRatio': 'xMidYMid meet',
		'data-natural-w': String(width),
		'data-natural-h': String(height)
	});

	edges.forEach(function(edge) {
		var p = edge.parent, c = edge.child;
		var x1 = p.x + p.w, y1 = p.cy;
		var x2 = c.x, y2 = c.cy;
		var mx = Math.round((x1 + x2) / 2);
		var my = Math.round((y1 + y2) / 2);

		if (c.kind === 'router') {
			var n = c.node;
			var isOnline = (n.online !== false) && !n.blocked;
			var st = backhaulStyle(n, isOnline);
			svg.appendChild(svgEl('path', {
				d: 'M ' + x1 + ' ' + y1 + ' C ' + mx + ' ' + y1 + ', ' + mx + ' ' + y2 + ', ' + x2 + ' ' + y2,
				fill: 'none',
				stroke: st.color,
				'stroke-width': (isOnline && n.backhaul_type === 'fttr') ? 3.0 : 2.2,
				'stroke-dasharray': st.dash
			}));

			var linkMeta = st.label;
			if (isOnline && !n.need_re_pair) {
				if (n.backhaul_type === 'fttr' && n.is_fttr_onu) {
					linkMeta = 'FTTR · 2.5G/1.25G';
					if (n.onu_rx_dbm !== null && n.onu_rx_dbm !== undefined && isFinite(Number(n.onu_rx_dbm)))
						linkMeta += ' · ' + Number(n.onu_rx_dbm).toFixed(1) + 'dBm';
				} else {
					var spd = formatSpeedShort(n.link_tx_mbps || n.link_rx_mbps);
					if (n.backhaul_type === 'wired') {
						linkMeta = (n.backhaul_port ? (n.backhaul_port + ' 有线') : '有线回程') + (spd ? (' · ' + spd) : '');
					} else {
						linkMeta = st.label + (spd ? (' · ' + spd) : '');
						if (n.link_rssi_dbm !== null && n.link_rssi_dbm !== undefined && isFinite(Number(n.link_rssi_dbm)))
							linkMeta += ' ' + Number(n.link_rssi_dbm).toFixed(0) + 'dBm';
					}
				}
			}

			var gapAvail = Math.max(80, x2 - x1 - 18);
			var pillW = Math.min(gapAvail, Math.max(76, approxTextPx(linkMeta, 11) + 20));
			svg.appendChild(svgEl('rect', {
				x: Math.round(mx - pillW / 2),
				y: my - 11,
				width: Math.round(pillW),
				height: 22,
				rx: 11,
				fill: 'var(--zmesh-surface)',
				stroke: st.color,
				'stroke-opacity': isOnline ? '0.45' : '0.3',
				'stroke-width': 1.2
			}));
			svg.appendChild(svgEl('text', {
				x: mx,
				y: my + 3.8,
				'text-anchor': 'middle',
				fill: isOnline ? 'var(--zmesh-text)' : 'var(--zmesh-muted)',
				'font-size': 11,
				'font-weight': 600
			}, [ linkMeta ]));
		} else {
			var isWiredCli = (c.kind === 'client' && c.client.conn_type === 'wired');
			var cliColor = isWiredCli ? 'var(--zmesh-ok)' : 'var(--zmesh-accent)';
			svg.appendChild(svgEl('path', {
				d: 'M ' + x1 + ' ' + y1 + ' C ' + mx + ' ' + y1 + ', ' + mx + ' ' + y2 + ', ' + x2 + ' ' + y2,
				fill: 'none',
				stroke: cliColor,
				'stroke-opacity': '0.55',
				'stroke-width': 1.5,
				'stroke-dasharray': isWiredCli ? null : '4,3'
			}));
			if (c.kind === 'client') {
				var cliSpd = formatSpeedShort(c.client.tx_mbps || c.client.rx_mbps);
				var cliLbl = isWiredCli ?
					((c.client.ifname || '有线') + (cliSpd ? (' · ' + cliSpd) : '')) :
					((c.client.band ? (c.client.band + ' ') : 'Wi-Fi') + (c.client.signal !== null && c.client.signal !== undefined ? (' ' + c.client.signal + 'dBm') : (cliSpd ? (' · ' + cliSpd) : '')));
				var cpW = Math.min(Math.max(60, x2 - x1 - 14), Math.max(54, approxTextPx(cliLbl, 10) + 14));
				svg.appendChild(svgEl('rect', {
					x: Math.round(mx - cpW / 2),
					y: my - 9,
					width: Math.round(cpW),
					height: 18,
					rx: 9,
					fill: 'var(--zmesh-surface)',
					stroke: 'var(--zmesh-border-strong)',
					'stroke-width': 1
				}));
				svg.appendChild(svgEl('text', {
					x: mx,
					y: my + 3.2,
					'text-anchor': 'middle',
					fill: 'var(--zmesh-muted)',
					'font-size': 10,
					'font-weight': 500
				}, [ cliLbl ]));
			}
		}
	});

	var ouiBase = L.resource('oui/');
	var pendingIcons = [];

	allItems.forEach(function(item) {
		if (item.kind === 'router') {
			var n = item.node;
			var isRoot = n.node_id === root.node_id;
			var isOnline = isRoot || ((n.online !== false) && !n.blocked);
			var stroke = isRoot ? 'var(--zmesh-accent)' : backhaulStyle(n, isOnline).color;
			var cliList = Array.isArray(n.clients) ? n.clients : [];
			var wifiCnt = cliList.filter(function(c) { return c.conn_type !== 'wired'; }).length;
			var wiredCnt = cliList.length - wifiCnt;
			var titlePrefix = isRoot ? (n.role === 'master' ? '[主控AC] ' : '[主路由] ') : (isOnline ? '' : '[离线] ');
			var titleStr = truncPx(titlePrefix + (n.alias || n.hostname || n.node_id), 182, 13);
			var oemRealName = (n.proto && isOemStockProto(n.proto)) ?
				(protoTag(n) + (n.oem_name && n.oem_name !== protoTag(n) ? (' · ' + n.oem_name) : '')) :
				(n.oem_name || n.model || protoTag(n));
			var oemStr = truncPx(oemRealName, 198, 10.8);
			var ipStr = n.is_fttr_onu ? ('SN: ' + (n.fttr_sn || 'OMCI')) : (n.ip || '-');
			var bottomText = '等待节点重连...';
			var bottomFill = isOnline ? 'var(--zmesh-accent)' : 'var(--zmesh-muted)';

			if (n.need_re_pair) {
				bottomText = '主Wi-Fi已改密 · 请按Mesh键重同步';
				bottomFill = 'var(--zmesh-warn)';
			} else if (isOnline) {
				if (n.is_fttr_onu) {
					var upUnis = (n.fttr_unis || []).filter(function(u) { return !!u.link; }).length;
					bottomText = (n.optical_health ? n.optical_health.label : '光路在线') + ' · UNI在线: ' + upUnis;
				} else if (n.role === 'master') {
					bottomText = cliList.length ? ('纯主控AC · 下挂终端 ' + cliList.length + ' 台') : '纯主控下发模式 (本机无线独立)';
				} else if (wifiCnt > 0 && wiredCnt > 0) {
					bottomText = '无线 ' + wifiCnt + ' 台 · 有线 ' + wiredCnt + ' 台';
				} else {
					bottomText = '关联终端: ' + cliList.length + ' 台';
				}
			}

			var iconImg = svgEl('image', {
				x: item.x + 17,
				y: item.cy - 13,
				width: 26,
				height: 26,
				preserveAspectRatio: 'xMidYMid meet'
			});
			var isZteNode = (n.proto === 'zte-1905' || (n.vendor && /zte/i.test(n.vendor)) || (n.model && /zte|sr1010|sr7015|g7615|f7615|g7715/i.test(n.model)));
			var initRouterSrc = ouiBase + (isZteNode ? 'zte.svg' : 'router.svg');
			setSvgImageHref(iconImg, initRouterSrc);
			pendingIcons.push({ el: iconImg, mac: n.al_mac || n.br_mac || '', opts: { isRouter: true }, isZte: isZteNode });

			var txLeft = item.x + 58;
			var children = [
				svgEl('rect', {
					x: item.x,
					y: item.y,
					width: item.w,
					height: item.h,
					rx: 12,
					fill: 'var(--zmesh-surface)',
					stroke: stroke,
					'stroke-width': isRoot ? 2.4 : 1.9,
					'stroke-dasharray': isOnline ? null : '5,4'
				}),
				svgEl('rect', {
					x: item.x + 11,
					y: item.cy - 19,
					width: 38,
					height: 38,
					rx: 9,
					fill: '#ffffff',
					stroke: 'var(--zmesh-border)',
					'stroke-width': 1
				}),
				iconImg,
				svgEl('text', {
					x: txLeft,
					y: item.y + 24,
					fill: 'var(--zmesh-text)',
					'font-size': 13,
					'font-weight': 700
				}, [ titleStr ]),
				svgEl('text', {
					x: txLeft,
					y: item.y + 43,
					fill: 'var(--zmesh-muted)',
					'font-size': 10.8
				}, [ oemStr ]),
				svgEl('text', {
					x: txLeft,
					y: item.y + 62,
					fill: 'var(--zmesh-muted)',
					'font-size': 10.8,
					'font-family': 'var(--zmesh-mono)'
				}, [ truncPx(ipStr, 198, 10.8) ]),
				svgEl('text', {
					x: txLeft,
					y: item.y + 82,
					fill: bottomFill,
					'font-size': 10.8,
					'font-weight': 600
				}, [ truncPx(bottomText, 198, 10.8) ])
			];

			if (!n.is_fttr_onu && (n.light_state === 1 || n.light_state === 0)) {
				children.push(svgEl('circle', {
					cx: item.x + item.w - 14,
					cy: item.y + 15,
					r: 4.5,
					fill: n.light_state === 1 ? 'var(--zmesh-ok)' : 'var(--zmesh-muted)'
				}));
			}

			var g = svgEl('g', { 'style': 'cursor:pointer;' + (isOnline ? '' : 'opacity:0.68;') }, children);
			if (typeof onSelectNode === 'function')
				g.addEventListener('click', function() { onSelectNode(n); });
			svg.appendChild(g);
		} else if (item.kind === 'client') {
			var cli = item.client;
			var pNode = item.parentNode;
			var cName = truncStr(cli.hostname || cli.ip || cli.mac || '终端设备', 18);
			var cSub = truncStr((cli.ip && cli.hostname ? cli.ip : (cli.mac || '')).toUpperCase(), 21);

			var cliImg = svgEl('image', {
				x: item.x + 11,
				y: item.cy - 10,
				width: 20,
				height: 20,
				preserveAspectRatio: 'xMidYMid meet'
			});
			setSvgImageHref(cliImg, ouiBase + 'computer.svg');
			pendingIcons.push({ el: cliImg, mac: cli.mac || '', opts: { isRouter: false } });

			var cg = svgEl('g', { 'style': 'cursor:pointer;' }, [
				svgEl('rect', {
					x: item.x,
					y: item.y,
					width: item.w,
					height: item.h,
					rx: 9,
					fill: 'var(--zmesh-surface)',
					stroke: 'var(--zmesh-border-strong)',
					'stroke-width': 1.2
				}),
				svgEl('rect', {
					x: item.x + 7,
					y: item.cy - 14,
					width: 28,
					height: 28,
					rx: 7,
					fill: '#ffffff',
					stroke: 'var(--zmesh-border)',
					'stroke-width': 1
				}),
				cliImg,
				svgEl('text', {
					x: item.x + 42,
					y: item.y + 19,
					fill: 'var(--zmesh-text)',
					'font-size': 11.5,
					'font-weight': 600
				}, [ cName ]),
				svgEl('text', {
					x: item.x + 42,
					y: item.y + 35,
					fill: 'var(--zmesh-muted)',
					'font-size': 10,
					'font-family': 'var(--zmesh-mono)'
				}, [ cSub ])
			]);
			if (typeof onSelectNode === 'function')
				cg.addEventListener('click', function() { onSelectNode(pNode); });
			svg.appendChild(cg);
		} else if (item.kind === 'client_more') {
			var mpNode = item.parentNode;
			var mg = svgEl('g', { 'style': 'cursor:pointer;' }, [
				svgEl('rect', {
					x: item.x,
					y: item.y,
					width: item.w,
					height: item.h,
					rx: 9,
					fill: 'var(--zmesh-accent-soft)',
					stroke: 'var(--zmesh-accent)',
					'stroke-opacity': '0.4',
					'stroke-width': 1.2,
					'stroke-dasharray': '4,3'
				}),
				svgEl('text', {
					x: Math.round(item.x + item.w / 2),
					y: item.cy + 4,
					'text-anchor': 'middle',
					fill: 'var(--zmesh-accent)',
					'font-size': 11.5,
					'font-weight': 600
				}, [ '+ 还有 ' + item.moreCount + ' 台终端 (点击查看全部)' ])
			]);
			if (typeof onSelectNode === 'function')
				mg.addEventListener('click', function() { onSelectNode(mpNode); });
			svg.appendChild(mg);
		}
	});

	if (pendingIcons.length) {
		ensureOUI().then(function(oui) {
			if (!oui || typeof oui.resolve !== 'function')
				return;
			pendingIcons.forEach(function(entry) {
				oui.resolve(entry.mac, entry.opts).then(function(res) {
					if (res && res.src) {
						if (entry.isZte && /\/router\.svg$/.test(res.src) && !res.override)
							return;
						setSvgImageHref(entry.el, res.src);
					}
				});
			});
		});
	}

	return svg;
}

return baseclass.extend({
	ensureCss: ensureCss,
	ensureOUI: ensureOUI,
	decorateOUI: decorateOUI,
	formatSpeedShort: formatSpeedShort,
	getDashboard: callGetDashboard,
	getConfig: callGetConfig,
	getDiag: callGetDiag,
	saveQuick: callSaveQuick,
	saveNodeOverride: callSaveNodeOverride,
	saveAdvanced: callSaveAdvanced,
	meshAction: callMeshAction,
	pill: pill,
	roleLabel: roleLabel,
	archLabel: archLabel,
	isOemStockProto: isOemStockProto,
	protoTag: protoTag,
	backhaulLabel: backhaulLabel,
	formatHostUrl: formatHostUrl,
	formatControllerUrl: formatControllerUrl,
	renderMeshTopologySvg: renderMeshTopologySvg
});
