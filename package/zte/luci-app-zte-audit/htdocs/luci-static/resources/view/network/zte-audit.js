'use strict';
'require view';
'require dom';
'require poll';
'require rpc';
'require uci';
'require fs';
'require ui';

var callAuditStatus = rpc.declare({
	object: 'zte.audit',
	method: 'status',
	expect: { }
});

var callAuditList = rpc.declare({
	object: 'zte.audit',
	method: 'list',
	params: [ 'limit', 'offset', 'mac', 'proto', 'action', 'q' ],
	expect: { }
});

var callAuditClients = rpc.declare({
	object: 'zte.audit',
	method: 'clients',
	expect: { }
});

var callAuditDomains = rpc.declare({
	object: 'zte.audit',
	method: 'domains',
	expect: { }
});

var callAuditClear = rpc.declare({
	object: 'zte.audit',
	method: 'clear',
	expect: { }
});

function fmtTime(ts) {
	if (!ts)
		return '-';
	var d = new Date(Number(ts) * 1000);
	var pad = function(n) { return n < 10 ? '0' + n : '' + n; };
	return pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' +
	       pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
}

function fmtNum(n) {
	return Number(n || 0).toLocaleString();
}

function protoBadgeClass(proto) {
	if (!proto)
		return 'zaudit-badge zaudit-b-l4';
	if (proto.indexOf('QUIC') === 0)
		return 'zaudit-badge zaudit-b-quic';
	if (proto === 'TLS')
		return 'zaudit-badge zaudit-b-tls';
	if (proto === 'HTTP')
		return 'zaudit-badge zaudit-b-http';
	if (proto === 'DNS')
		return 'zaudit-badge zaudit-b-dns';
	return 'zaudit-badge zaudit-b-l4';
}

function dnsQtypeLabel(qtype) {
	var m = { 1: 'A', 28: 'AAAA', 65: 'HTTPS', 64: 'SVCB', 5: 'CNAME', 15: 'MX', 16: 'TXT', 33: 'SRV' };
	return m[qtype] || (qtype ? 'TYPE' + qtype : '');
}

return view.extend({
	activeTab: 'stream',
	filterMac: '',
	filterProto: '',
	filterAction: '',
	filterQuery: '',
	autoRefresh: true,
	lastData: null,

	load: function() {
		if (!document.getElementById('zaudit-css')) {
			var link = document.createElement('link');
			link.id = 'zaudit-css';
			link.rel = 'stylesheet';
			link.href = L.resource('zte-audit/zte-audit.css');
			document.head.appendChild(link);
		}
		return Promise.all([
			uci.load('zte_audit'),
			L.resolveDefault(callAuditStatus(), { running: 0, enabled: 0 })
		]).then(L.bind(function(res) {
			var st = res[1] || { running: 0, enabled: 0 };
			if (!st.running) {
				return {
					status: st,
					list: { records: [], total_matched: 0 },
					clients: { clients: [] },
					domains: { domains: [] }
				};
			}
			return Promise.all([
				L.resolveDefault(callAuditList(150, 0, this.filterMac, this.filterProto, this.filterAction, this.filterQuery), { records: [] }),
				L.resolveDefault(callAuditClients(), { clients: [] }),
				L.resolveDefault(callAuditDomains(), { domains: [] })
			]).then(function(sub) {
				return {
					status: st,
					list: sub[0] || { records: [] },
					clients: sub[1] || { clients: [] },
					domains: sub[2] || { domains: [] }
				};
			});
		}, this));
	},

	fetchLive: function() {
		return L.resolveDefault(callAuditStatus(), { running: 0, enabled: 0 }).then(L.bind(function(st) {
			if (!st || !st.running) {
				return {
					status: { running: 0, enabled: 0 },
					list: { records: [], total_matched: 0 },
					clients: { clients: [] },
					domains: { domains: [] }
				};
			}
			return Promise.all([
				L.resolveDefault(callAuditList(150, 0, this.filterMac, this.filterProto, this.filterAction, this.filterQuery), { records: [] }),
				L.resolveDefault(callAuditClients(), { clients: [] }),
				L.resolveDefault(callAuditDomains(), { domains: [] })
			]).then(function(sub) {
				return {
					status: st,
					list: sub[0] || { records: [] },
					clients: sub[1] || { clients: [] },
					domains: sub[2] || { domains: [] }
				};
			});
		}, this));
	},

	saveSettings: function(formValues) {
		uci.set('zte_audit', 'global', 'enabled', formValues.enabled ? '1' : '0');
		uci.set('zte_audit', 'global', 'quic_decrypt', formValues.quic_decrypt ? '1' : '0');
		uci.set('zte_audit', 'global', 'log_dns', formValues.log_dns ? '1' : '0');
		uci.set('zte_audit', 'global', 'log_l4', formValues.log_l4 ? '1' : '0');
		uci.set('zte_audit', 'global', 'persist', formValues.persist ? '1' : '0');
		uci.set('zte_audit', 'global', 'quic_budget_pps', String(formValues.quic_budget_pps || 2000));
		uci.set('zte_audit', 'global', 'dedup_window_sec', String(formValues.dedup_window_sec || 10));
		uci.set('zte_audit', 'global', 'max_records', String(formValues.max_records || 2048));

		return uci.save()
			.then(function() { return uci.apply(); })
			.then(function() {
				return L.resolveDefault(fs.exec('/etc/init.d/zte-audit', [ 'reload' ]), null);
			})
			.then(L.bind(function() {
				ui.addNotification(null, E('p', 'NPU 行为审计配置已生效。'), 'info');
				return this.refreshView();
			}, this))
			.catch(function(err) {
				ui.addNotification(null, E('p', '保存配置失败: ' + (err && err.message ? err.message : err)), 'danger');
			});
	},

	exportCsv: function() {
		var recs = (this.lastData && this.lastData.list && this.lastData.list.records) || [];
		if (!recs.length) {
			ui.addNotification(null, E('p', '当前无审计记录可导出。'), 'info');
			return;
		}
		var lines = [ 'Time,Hits,ClientName,MAC,LAN_IP,LAN_Port,Proto,Action,Host,Extra,Peer_IP,Peer_Port,Flags' ];
		recs.forEach(function(r) {
			var flags = [];
			if (r.ech) flags.push('ECH');
			if (r.quic_v2) flags.push('QUICv2');
			if (r.pq_2pkt) flags.push('PQ-2PKT');
			if (r.hw_hash) flags.push('NPU-HASH');
			var esc = function(s) {
				var v = String(s == null ? '' : s).replace(/"/g, '""');
				return '"' + v + '"';
			};
			lines.push([
				esc(fmtTime(r.ts)),
				r.hits || 1,
				esc(r.hostname || ''),
				esc(r.mac || ''),
				esc(r.lan_ip || ''),
				r.lan_port || 0,
				esc(r.proto || ''),
				esc(r.action || ''),
				esc(r.host || ''),
				esc(r.extra || ''),
				esc(r.peer_ip || ''),
				r.peer_port || 0,
				esc(flags.join('|'))
			].join(','));
		});
		var blob = new Blob([ '\ufeff' + lines.join('\r\n') ], { type: 'text/csv;charset=utf-8' });
		var a = document.createElement('a');
		a.href = URL.createObjectURL(blob);
		a.download = 'zte-npu-audit-' + Math.floor(Date.now() / 1000) + '.csv';
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
	},

	renderStreamTab: function(data) {
		var self = this;
		var recs = (data.list && data.list.records) || [];
		var clients = (data.clients && data.clients.clients) || [];

		var macSelect = E('select', {
			change: function(ev) {
				self.filterMac = ev.target.value;
				self.refreshView();
			}
		}, [ E('option', { value: '' }, '全部终端 (' + clients.length + ')') ].concat(
			clients.map(function(c) {
				var label = (c.hostname ? c.hostname + ' (' + c.last_ip + ')' : c.last_ip + ' [' + c.mac + ']');
				return E('option', {
					value: c.mac,
					selected: self.filterMac === c.mac ? 'selected' : null
				}, label);
			})
		));

		var protoSelect = E('select', {
			change: function(ev) {
				self.filterProto = ev.target.value;
				self.refreshView();
			}
		}, [
			[ '', '全部协议' ],
			[ 'QUIC', 'QUIC v1/v2 (HTTP/3)' ],
			[ 'TLS', 'TLS 1.2/1.3 (HTTPS)' ],
			[ 'HTTP', 'HTTP 明文' ],
			[ 'DNS', 'DNS 域名查询' ],
			[ 'L4', '其他 L4 连接' ]
		].map(function(opt) {
			return E('option', {
				value: opt[0],
				selected: self.filterProto === opt[0] ? 'selected' : null
			}, opt[1]);
		}));

		var actSelect = E('select', {
			change: function(ev) {
				self.filterAction = ev.target.value;
				self.refreshView();
			}
		}, [
			[ '', '全部动作' ],
			[ 'ALLOW', '已放行 (NPU 卸载)' ],
			[ 'SQM_BLOCK', 'SQM 策略阻断' ]
		].map(function(opt) {
			return E('option', {
				value: opt[0],
				selected: self.filterAction === opt[0] ? 'selected' : null
			}, opt[1]);
		}));

		var searchInput = E('input', {
			type: 'text',
			placeholder: '搜索域名 / IP / 终端名 / MAC...',
			value: this.filterQuery,
			keydown: function(ev) {
				if (ev.key === 'Enter') {
					self.filterQuery = ev.target.value.trim();
					self.refreshView();
				}
			}
		});

		var toolbar = E('div', { 'class': 'zaudit-toolbar' }, [
			macSelect,
			protoSelect,
			actSelect,
			searchInput,
			E('button', {
				'class': 'cbi-button cbi-button-action',
				click: function() {
					self.filterQuery = searchInput.value.trim();
					self.refreshView();
				}
			}, '筛选'),
			E('button', {
				'class': 'cbi-button',
				click: function() {
					self.filterMac = '';
					self.filterProto = '';
					self.filterAction = '';
					self.filterQuery = '';
					self.refreshView();
				}
			}, '重置'),
			E('button', {
				'class': 'cbi-button',
				click: L.bind(this.exportCsv, this)
			}, '导出 CSV'),
			E('button', {
				'class': 'cbi-button cbi-button-remove',
				click: function() {
					L.resolveDefault(callAuditClear(), null).then(function() {
						self.refreshView();
					});
				}
			}, '清空记录')
		]);

		var rows = recs.length ? recs.map(function(r) {
			var tags = [ E('span', { 'class': protoBadgeClass(r.proto) }, r.proto || r.l4) ];
			if (r.action === 'SQM_BLOCK')
				tags.push(E('span', { 'class': 'zaudit-badge zaudit-b-blk' }, 'SQM 阻断'));
			if (r.ech)
				tags.push(E('span', { 'class': 'zaudit-badge zaudit-b-tag' }, 'ECH'));
			if (r.pq_2pkt)
				tags.push(E('span', { 'class': 'zaudit-badge zaudit-b-tag' }, 'PQ-2包'));
			if (r.proto === 'DNS' && r.aux)
				tags.push(E('span', { 'class': 'zaudit-badge zaudit-b-l4' }, dnsQtypeLabel(r.aux)));

			var targetText = r.host || (r.peer_ip + ':' + r.peer_port);
			var extraText = r.extra ? (' (' + r.extra + ')') : '';
			var clientLabel = r.hostname ? (r.hostname + ' · ' + r.lan_ip) : r.lan_ip;

			return E('tr', {}, [
				E('td', {}, fmtTime(r.ts)),
				E('td', {}, [
					E('div', {
						'class': r.mac && r.mac !== '-' ? 'zaudit-link' : '',
						click: function() {
							if (r.mac && r.mac !== '-') {
								self.filterMac = r.mac;
								self.refreshView();
							}
						}
					}, clientLabel),
					E('div', { style: 'font-size:11px;opacity:0.65;' }, r.mac || '-')
				]),
				E('td', {}, tags),
				E('td', { 'class': 'host-col' }, targetText + extraText),
				E('td', {}, r.peer_ip + ':' + r.peer_port),
				E('td', {}, r.hits > 1 ? ('×' + r.hits) : '1')
			]);
		}) : [
			E('tr', {}, [
				E('td', { colspan: 6, style: 'text-align:center;padding:24px;opacity:0.7;' },
				  data.status.running ? '暂无匹配的连接行为记录（新连接建立首包时实时捕获）。' : 'NPU 行为审计当前处于关闭待机状态。')
			])
		];

		return E('div', { 'class': 'zaudit-card' }, [
			toolbar,
			E('div', { style: 'margin-top:10px;' }, [
				E('table', { 'class': 'zaudit-table' }, [
					E('thead', {}, [
						E('tr', {}, [
							E('th', {}, '最近时间'),
							E('th', {}, '局域网终端'),
							E('th', {}, '协议 / 特征'),
							E('th', {}, '访问域名 / SNI / URI'),
							E('th', {}, '远端地址'),
							E('th', {}, '聚合次数')
						])
					]),
					E('tbody', {}, rows)
				])
			])
		]);
	},

	renderClientsTab: function(data) {
		var self = this;
		var list = (data.clients && data.clients.clients) || [];
		var rows = list.length ? list.map(function(c) {
			return E('tr', {}, [
				E('td', {}, [
					E('span', {
						'class': 'zaudit-link',
						click: function() {
							self.filterMac = c.mac;
							self.activeTab = 'stream';
							self.refreshView();
						}
					}, c.hostname || c.last_ip),
					E('div', { style: 'font-size:11px;opacity:0.68;' }, c.mac + ' · ' + c.last_ip)
				]),
				E('td', {}, fmtNum(c.total_hits)),
				E('td', {}, fmtNum(c.quic_hits)),
				E('td', {}, fmtNum(c.web_hits)),
				E('td', {}, fmtNum(c.dns_hits)),
				E('td', {}, fmtNum(c.block_hits)),
				E('td', { 'class': 'host-col' }, c.top_host || '-'),
				E('td', {}, fmtTime(c.last_ts))
			]);
		}) : [
			E('tr', {}, [ E('td', { colspan: 8, style: 'text-align:center;padding:20px;opacity:0.7;' }, '暂无活跃终端审计画像。') ])
		];

		return E('div', { 'class': 'zaudit-card' }, [
			E('table', { 'class': 'zaudit-table' }, [
				E('thead', {}, [
					E('tr', {}, [
						E('th', {}, '终端 (点击查看明细)'),
						E('th', {}, '总行为数'),
						E('th', {}, 'QUIC (HTTP/3)'),
						E('th', {}, 'TLS / HTTP'),
						E('th', {}, 'DNS 查询'),
						E('th', {}, 'SQM 阻断'),
						E('th', {}, '最近访问域名'),
						E('th', {}, '最后活跃')
					])
				]),
				E('tbody', {}, rows)
			])
		]);
	},

	renderDomainsTab: function(data) {
		var self = this;
		var list = (data.domains && data.domains.domains) || [];
		var rows = list.length ? list.map(function(d, idx) {
			return E('tr', {}, [
				E('td', {}, String(idx + 1)),
				E('td', { 'class': 'host-col' }, [
					E('span', {
						'class': 'zaudit-link',
						click: function() {
							self.filterQuery = d.host;
							self.activeTab = 'stream';
							self.refreshView();
						}
					}, d.host)
				]),
				E('td', {}, fmtNum(d.hits)),
				E('td', {}, fmtNum(d.quic_hits)),
				E('td', {}, fmtNum(d.tls_hits)),
				E('td', {}, fmtNum(d.dns_hits)),
				E('td', {}, fmtNum(d.block_hits)),
				E('td', {}, fmtTime(d.last_ts))
			]);
		}) : [
			E('tr', {}, [ E('td', { colspan: 8, style: 'text-align:center;padding:20px;opacity:0.7;' }, '暂无域名统计数据。') ])
		];

		return E('div', { 'class': 'zaudit-card' }, [
			E('table', { 'class': 'zaudit-table' }, [
				E('thead', {}, [
					E('tr', {}, [
						E('th', {}, '#'),
						E('th', {}, '域名 / SNI'),
						E('th', {}, '总命中'),
						E('th', {}, 'QUIC v1/v2'),
						E('th', {}, 'TLS / HTTP'),
						E('th', {}, 'DNS'),
						E('th', {}, '阻断'),
						E('th', {}, '最近访问')
					])
				]),
				E('tbody', {}, rows)
			])
		]);
	},

	renderSettingsTab: function() {
		var self = this;
		var en = uci.get('zte_audit', 'global', 'enabled') === '1';
		var qdec = uci.get('zte_audit', 'global', 'quic_decrypt') !== '0';
		var ldns = uci.get('zte_audit', 'global', 'log_dns') !== '0';
		var ll4 = uci.get('zte_audit', 'global', 'log_l4') === '1';
		var pers = uci.get('zte_audit', 'global', 'persist') === '1';
		var qpps = uci.get('zte_audit', 'global', 'quic_budget_pps') || '2000';
		var dedup = uci.get('zte_audit', 'global', 'dedup_window_sec') || '10';
		var maxr = uci.get('zte_audit', 'global', 'max_records') || '2048';

		var cbEn = E('input', { type: 'checkbox', checked: en ? 'checked' : null });
		var cbQuic = E('input', { type: 'checkbox', checked: qdec ? 'checked' : null });
		var cbDns = E('input', { type: 'checkbox', checked: ldns ? 'checked' : null });
		var cbL4 = E('input', { type: 'checkbox', checked: ll4 ? 'checked' : null });
		var cbPers = E('input', { type: 'checkbox', checked: pers ? 'checked' : null });
		var inQpps = E('input', { type: 'number', min: '100', max: '20000', value: qpps, style: 'width:100px;' });
		var inDedup = E('input', { type: 'number', min: '0', max: '120', value: dedup, style: 'width:90px;' });
		var inMaxr = E('input', { type: 'number', min: '128', max: '4096', value: maxr, style: 'width:100px;' });

		return E('div', { 'class': 'zaudit-card' }, [
			E('div', { 'class': 'zaudit-form-grid' }, [
				E('label', { 'class': 'zaudit-field' }, [
					E('span', {}, '启用 NPU 协同行为审计 (关闭态 0 内存 / NOP)'),
					cbEn
				]),
				E('label', { 'class': 'zaudit-field' }, [
					E('span', {}, 'ARMv8-CE QUIC v1/v2 首包 SNI 解密并反哺 SQM'),
					cbQuic
				]),
				E('label', { 'class': 'zaudit-field' }, [
					E('span', {}, '记录局域网与转发 DNS 域名查询'),
					cbDns
				]),
				E('label', { 'class': 'zaudit-field' }, [
					E('span', {}, '记录无域名纯 L4 连接 (游戏 / P2P 等)'),
					cbL4
				]),
				E('label', { 'class': 'zaudit-field' }, [
					E('span', {}, '断电安全持久化快照 (UBIFS <= 96 KiB)'),
					cbPers
				]),
				E('div', { 'class': 'zaudit-field' }, [
					E('span', {}, 'QUIC 解密速率预算 (包/秒)'),
					inQpps
				]),
				E('div', { 'class': 'zaudit-field' }, [
					E('span', {}, '并发连接聚合时间窗 (秒)'),
					inDedup
				]),
				E('div', { 'class': 'zaudit-field' }, [
					E('span', {}, '内存保留聚合记录上限'),
					inMaxr
				])
			]),
			E('div', { style: 'margin-top:14px;display:flex;justify-content:flex-end;gap:10px;' }, [
				E('button', {
					'class': 'cbi-button cbi-button-apply',
					click: function() {
						self.saveSettings({
							enabled: cbEn.checked,
							quic_decrypt: cbQuic.checked,
							log_dns: cbDns.checked,
							log_l4: cbL4.checked,
							persist: cbPers.checked,
							quic_budget_pps: Number(inQpps.value || 2000),
							dedup_window_sec: Number(inDedup.value || 10),
							max_records: Number(inMaxr.value || 2048)
						});
					}
				}, '保存并应用')
			])
		]);
	},

	buildDom: function(data) {
		var self = this;
		this.lastData = data;
		var st = data.status || {};
		var running = !!st.running && !!st.enabled;
		var uciEnabled = uci.get('zte_audit', 'global', 'enabled') === '1';

		var banner = E('div', { 'class': 'zaudit-banner' + (running ? '' : ' is-off') }, [
			E('div', {}, [
				E('div', { 'class': 'zaudit-title-row' }, [
					E('span', { 'class': 'zaudit-dot' + (running ? '' : ' off') }),
					E('span', {}, running
						? 'NPU 协同零轮询行为审计运行中 (首包提取 + ZCAM/SE-DDR 硬卸载)'
						: 'NPU 行为审计待机中 (内核 Static Key = NOP · 0 KiB 动态内存)')
				]),
				E('div', { 'class': 'zaudit-sub' }, running
					? ('NPU 硬卸载流表: ZCAM ' + fmtNum(st.hw_zcam_flows) + ' 条 / SE-DDR ' + fmtNum(st.hw_ddr_flows) +
					   ' 条 · RFC 9001 ARMv8-CE 自检: ' + (st.selftest_ok ? '通过' : '未就绪') +
					   ' · 会话聚合合并: ' + fmtNum(st.dedup_merged) + ' 次')
					: '默认不注册任何 Netfilter 钩子，对吞吐量与现有功能零开销零干扰；点击右侧按钮可一键启用。')
			]),
			E('div', { style: 'display:flex;align-items:center;gap:8px;' }, [
				E('label', { style: 'display:flex;align-items:center;gap:6px;font-size:12.5px;' }, [
					E('input', {
						type: 'checkbox',
						checked: this.autoRefresh ? 'checked' : null,
						change: function(ev) { self.autoRefresh = ev.target.checked; }
					}),
					E('span', {}, '自动刷新')
				]),
				E('button', {
					'class': running ? 'cbi-button cbi-button-reset' : 'cbi-button cbi-button-apply',
					click: function() {
						var nextEn = !(running || uciEnabled);
						self.saveSettings({
							enabled: nextEn,
							quic_decrypt: uci.get('zte_audit', 'global', 'quic_decrypt') !== '0',
							log_dns: uci.get('zte_audit', 'global', 'log_dns') !== '0',
							log_l4: uci.get('zte_audit', 'global', 'log_l4') === '1',
							persist: uci.get('zte_audit', 'global', 'persist') === '1',
							quic_budget_pps: uci.get('zte_audit', 'global', 'quic_budget_pps') || 2000,
							dedup_window_sec: uci.get('zte_audit', 'global', 'dedup_window_sec') || 10,
							max_records: uci.get('zte_audit', 'global', 'max_records') || 2048
						});
					}
				}, running ? '停用审计 (释放内存)' : '一键启用 NPU 审计')
			])
		]);

		var kpis = E('div', { 'class': 'zaudit-kpis' }, [
			E('div', { 'class': 'zaudit-kpi' }, [
				E('div', { 'class': 'zaudit-kpi-label' }, '捕获连接 / 聚合存档'),
				E('div', { 'class': 'zaudit-kpi-val' }, fmtNum(st.total_events)),
				E('div', { 'class': 'zaudit-kpi-foot' }, '内存保留 ' + fmtNum(st.stored_records) + ' 条')
			]),
			E('div', { 'class': 'zaudit-kpi' }, [
				E('div', { 'class': 'zaudit-kpi-label' }, 'QUIC v1/v2 (HTTP/3)'),
				E('div', { 'class': 'zaudit-kpi-val' }, fmtNum(st.quic_hits)),
				E('div', { 'class': 'zaudit-kpi-foot' }, '后量子 2包拼接 ' + fmtNum(st.pq_2pkt_hits) + ' 次')
			]),
			E('div', { 'class': 'zaudit-kpi' }, [
				E('div', { 'class': 'zaudit-kpi-label' }, 'TLS / HTTP 网站流'),
				E('div', { 'class': 'zaudit-kpi-val' }, fmtNum((st.tls_hits || 0) + (st.http_hits || 0))),
				E('div', { 'class': 'zaudit-kpi-foot' }, 'ECH 加密扩展 ' + fmtNum(st.ech_hits) + ' 次')
			]),
			E('div', { 'class': 'zaudit-kpi' }, [
				E('div', { 'class': 'zaudit-kpi-label' }, 'DNS 查询 / 唯一域名'),
				E('div', { 'class': 'zaudit-kpi-val' }, fmtNum(st.dns_hits)),
				E('div', { 'class': 'zaudit-kpi-foot' }, '识别域名 ' + fmtNum(st.unique_domains) + ' 个')
			]),
			E('div', { 'class': 'zaudit-kpi' }, [
				E('div', { 'class': 'zaudit-kpi-label' }, '活跃终端 / SQM 阻断'),
				E('div', { 'class': 'zaudit-kpi-val' }, fmtNum(st.active_clients) + ' / ' + fmtNum(st.sqm_block_hits)),
				E('div', { 'class': 'zaudit-kpi-foot' }, '环形溢出丢弃 ' + fmtNum(st.dropped_ring))
			])
		]);

		var tabs = E('div', { 'class': 'zaudit-tabs' }, [
			[ 'stream', '实时行为流' ],
			[ 'clients', '终端行为画像' ],
			[ 'domains', '热门域名排行' ],
			[ 'settings', '引擎与 NPU 协同设置' ]
		].map(function(t) {
			return E('button', {
				'class': 'zaudit-tab' + (self.activeTab === t[0] ? ' active' : ''),
				click: function() {
					self.activeTab = t[0];
					self.refreshDomOnly();
				}
			}, t[1]);
		}));

		var body;
		if (this.activeTab === 'clients')
			body = this.renderClientsTab(data);
		else if (this.activeTab === 'domains')
			body = this.renderDomainsTab(data);
		else if (this.activeTab === 'settings')
			body = this.renderSettingsTab();
		else
			body = this.renderStreamTab(data);

		return E('div', { 'class': 'zaudit-root' }, [ banner, kpis, tabs, body ]);
	},

	refreshDomOnly: function() {
		if (!this.rootEl || !this.lastData)
			return;
		dom.content(this.rootEl, this.buildDom(this.lastData).childNodes);
	},

	refreshView: function() {
		return this.fetchLive().then(L.bind(function(data) {
			this.lastData = data;
			if (this.rootEl)
				dom.content(this.rootEl, this.buildDom(data).childNodes);
		}, this));
	},

	render: function(data) {
		var self = this;
		this.rootEl = this.buildDom(data);

		poll.add(function() {
			if (!self.autoRefresh || self.activeTab === 'settings')
				return Promise.resolve();
			var ae = document.activeElement;
			if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'SELECT'))
				return Promise.resolve();
			return self.refreshView();
		}, 5);

		return this.rootEl;
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
