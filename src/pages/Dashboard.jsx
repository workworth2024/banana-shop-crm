import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend,
  LineChart, Line, PieChart, Pie, Cell
} from 'recharts';
import {
  Users, Wifi, Wallet, ArrowUpRight, ArrowDownRight, ShoppingCart, Briefcase, Clock, Ticket, TrendingUp, Loader2, Globe, Cloud, HardDrive, KeyRound, ExternalLink, RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import dashboardApi from '../api/dashboard';
import { resolveMediaUrl } from '../utils/mediaUrl';
import styles from './Dashboard.module.css';

const PRESETS = [
  { id: 'today', label: 'Сегодня' },
  { id: 'yesterday', label: 'Вчера' },
  { id: '7d', label: '7 дней' },
  { id: 'month', label: 'Текущий месяц' },
  { id: 'prevMonth', label: 'Предыдущий месяц' },
  { id: 'custom', label: 'Свой период' }
];

const fmtMoney = (n) => `$${(Number(n) || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
const fmtInt = (n) => (Number(n) || 0).toLocaleString('ru-RU');

const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const endOfDay = (d) => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; };

const computeRange = (preset, customFrom, customTo) => {
  const now = new Date();
  if (preset === 'today') return { from: startOfDay(now), to: endOfDay(now) };
  if (preset === 'yesterday') {
    const y = new Date(now); y.setDate(y.getDate() - 1);
    return { from: startOfDay(y), to: endOfDay(y) };
  }
  if (preset === '7d') {
    const from = new Date(now); from.setDate(from.getDate() - 6);
    return { from: startOfDay(from), to: endOfDay(now) };
  }
  if (preset === 'month') {
    return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: endOfDay(now) };
  }
  if (preset === 'prevMonth') {
    const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const to = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    return { from, to };
  }
  if (preset === 'custom' && customFrom && customTo) {
    return { from: startOfDay(new Date(customFrom)), to: endOfDay(new Date(customTo)) };
  }
  return { from: new Date(now.getFullYear(), now.getMonth(), 1), to: endOfDay(now) };
};

const toInput = (d) => d.toISOString().slice(0, 10);

const calcDelta = (cur, prev) => {
  if (!prev) return cur ? 100 : 0;
  return ((cur - prev) / prev) * 100;
};

const Delta = ({ cur, prev }) => {
  const d = calcDelta(Number(cur) || 0, Number(prev) || 0);
  if (!Number.isFinite(d) || Math.abs(d) < 0.05) {
    return <span className={`${styles.kpiDelta} ${styles.deltaFlat}`}>— vs пред.</span>;
  }
  const up = d > 0;
  return (
    <span className={`${styles.kpiDelta} ${up ? styles.deltaUp : styles.deltaDown}`}>
      {up ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
      {Math.abs(d).toFixed(1)}% vs пред.
    </span>
  );
};

const KpiCard = ({ icon: Icon, label, value, delta, suffix, onClick }) => (
  <div
    className={styles.card}
    onClick={onClick}
    style={onClick ? { cursor: 'pointer' } : undefined}
    title={onClick ? 'Открыть подробнее' : undefined}
  >
    <div className={styles.kpiHead}>
      <span className={styles.kpiLabel}>{label}</span>
      <span className={styles.kpiIcon}><Icon size={16} /></span>
    </div>
    <div className={styles.kpiValue}>{value}{suffix || ''}</div>
    {delta}
  </div>
);

const fmtAxisTick = (iso, bucket) => {
  const d = new Date(iso);
  if (bucket === 'hour') return `${String(d.getHours()).padStart(2, '0')}:00`;
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#8b5cf6'];

const Dashboard = () => {
  const navigate = useNavigate();
  const [preset, setPreset] = useState('month');
  const [customFrom, setCustomFrom] = useState(toInput(new Date()));
  const [customTo, setCustomTo] = useState(toInput(new Date()));
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bunnyModalOpen, setBunnyModalOpen] = useState(false);
  const [bunnyKeyInput, setBunnyKeyInput] = useState('');
  const [bunnySaving, setBunnySaving] = useState(false);

  const [tops, setTops] = useState({
    products: { items: [], hasMore: false, page: 1, loading: false },
    customers: { items: [], hasMore: false, page: 1, loading: false },
    services: { items: [], hasMore: false, page: 1, loading: false },
    whitePages: { items: [] }
  });

  const range = useMemo(() => computeRange(preset, customFrom, customTo), [preset, customFrom, customTo]);

  const load = async (r) => {
    setLoading(true);
    try {
      const json = await dashboardApi.get({ from: r.from.toISOString(), to: r.to.toISOString() });
      setData(json);
      setTops({
        products: { items: json.topProducts?.items || [], hasMore: !!json.topProducts?.hasMore, page: 1, loading: false },
        customers: { items: json.topCustomers?.items || [], hasMore: !!json.topCustomers?.hasMore, page: 1, loading: false },
        services: { items: json.topServices?.items || [], hasMore: !!json.topServices?.hasMore, page: 1, loading: false },
        whitePages: { items: json.topWhitePages?.items || [] }
      });
    } catch (e) {
      console.error('dashboard load', e);
    } finally {
      setLoading(false);
    }
  };

  const loadMoreTop = async (kind) => {
    const cur = tops[kind];
    if (!cur || cur.loading || !cur.hasMore) return;
    setTops((prev) => ({ ...prev, [kind]: { ...prev[kind], loading: true } }));
    try {
      const nextPage = cur.page + 1;
      const res = await dashboardApi.top(kind, {
        from: range.from.toISOString(),
        to: range.to.toISOString(),
        page: nextPage
      });
      setTops((prev) => ({
        ...prev,
        [kind]: {
          items: [...prev[kind].items, ...(res.items || [])],
          hasMore: !!res.hasMore,
          page: nextPage,
          loading: false
        }
      }));
    } catch (e) {
      console.error('top load', e);
      setTops((prev) => ({ ...prev, [kind]: { ...prev[kind], loading: false } }));
    }
  };

  useEffect(() => {
    if (preset !== 'custom') load(range);
  }, [preset]);

  useEffect(() => {
    const id = setInterval(() => load(range), 60_000);
    return () => clearInterval(id);
  }, [range.from?.getTime(), range.to?.getTime()]);

  const handleApplyCustom = () => load(range);

  const handleSaveBunnyKey = async (e) => {
    e.preventDefault();
    if (!bunnyKeyInput.trim()) return;
    setBunnySaving(true);
    try {
      const res = await dashboardApi.saveBunnyKey(bunnyKeyInput.trim(), {
        from: range.from.toISOString(),
        to: range.to.toISOString()
      });
      setData((prev) => (prev ? { ...prev, bunny: res.bunny } : prev));
      setBunnyKeyInput('');
      setBunnyModalOpen(false);
      toast.success('Ключ Bunny.net успешно подключён');
    } catch (err) {
      toast.error(err.message || 'Ошибка подключения ключа Bunny.net');
    } finally {
      setBunnySaving(false);
    }
  };

  const handleRefreshBunny = async () => {
    try {
      const json = await dashboardApi.get({
        from: range.from.toISOString(),
        to: range.to.toISOString(),
        refreshBunny: '1'
      });
      setData(json);
      toast.success('Данные Bunny.net обновлены');
    } catch {
      toast.error('Не удалось обновить Bunny.net');
    }
  };

  const goToProduct = (p) => {
    const tab = p.productType === 'GoogleAdsProduct' ? 'google-ads' : p.productType === 'YoutubeProduct' ? 'youtube' : '';
    const qs = new URLSearchParams();
    qs.set('search', p.uid || p.title || '');
    if (tab) qs.set('tab', tab);
    navigate(`/products?${qs.toString()}`);
  };
  const goToCustomer = (c) => navigate(`/clients?search=${encodeURIComponent(c.uid || c.username || '')}`);
  const goToService = (s) => navigate(`/services?search=${encodeURIComponent(s.uid || s.title || '')}`);

  const revenueData = data?.revenueSeries?.points || [];
  const usersData = data?.usersSeries || [];
  const bucket = data?.range?.bucket || 'day';
  const split = data?.revenueSplit || { orders: 0, services: 0, preorders: 0, whitePages: 0 };
  const splitData = [
    { name: 'Товары', value: split.orders },
    { name: 'Услуги', value: split.services },
    { name: 'Предзаказы', value: split.preorders },
    { name: 'White Pages', value: split.whitePages || 0 }
  ].filter((s) => s.value > 0);

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <h1 className={styles.title}>Главная</h1>
        <div className={styles.filter}>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`${styles.pill} ${preset === p.id ? styles.pillActive : ''}`}
              onClick={() => setPreset(p.id)}
            >{p.label}</button>
          ))}
          {preset === 'custom' && (
            <>
              <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className={styles.dateInput} />
              <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className={styles.dateInput} />
              <button className={styles.apply} onClick={handleApplyCustom}>Применить</button>
            </>
          )}
        </div>
      </div>

      {loading && !data && <div className={styles.loading}>Загрузка статистики...</div>}

      {data && (
        <>
          <div className={styles.kpiGrid}>
            <KpiCard icon={Users} label="Новых пользователей" value={fmtInt(data.kpi.newUsers.value)}
              delta={<Delta cur={data.kpi.newUsers.value} prev={data.kpi.newUsers.prev} />}
              onClick={() => navigate('/clients')} />
            <KpiCard icon={Wifi} label="Сейчас онлайн"
              value={<><span className={styles.dot} />{fmtInt(data.kpi.online.value)}</>} delta={null}
              onClick={() => navigate('/clients')} />
            <KpiCard icon={Wallet} label="Пополнили баланс"
              value={fmtInt(data.kpi.depositors.value)}
              delta={<Delta cur={data.kpi.depositors.value} prev={data.kpi.depositors.prev} />}
              onClick={() => navigate('/transactions')} />
            <KpiCard icon={TrendingUp} label="Сумма пополнений"
              value={fmtMoney(data.kpi.depositSum.value)}
              delta={<Delta cur={data.kpi.depositSum.value} prev={data.kpi.depositSum.prev} />}
              onClick={() => navigate('/transactions')} />

            <KpiCard icon={ShoppingCart} label={`Заказы: ${fmtInt(data.kpi.orders.count)}`}
              value={fmtMoney(data.kpi.orders.sum)}
              delta={<Delta cur={data.kpi.orders.sum} prev={data.kpi.orders.prevSum} />}
              onClick={() => navigate('/orders')} />
            <KpiCard icon={Briefcase} label={`Услуги: ${fmtInt(data.kpi.services.count)}`}
              value={fmtMoney(data.kpi.services.sum)}
              delta={<Delta cur={data.kpi.services.sum} prev={data.kpi.services.prevSum} />}
              onClick={() => navigate('/service-orders')} />
            <KpiCard icon={Clock} label={`Предзаказы: ${fmtInt(data.kpi.preorders.count)}`}
              value={fmtMoney(data.kpi.preorders.sum)}
              delta={<Delta cur={data.kpi.preorders.sum} prev={data.kpi.preorders.prevSum} />}
              onClick={() => navigate('/preorders')} />
            <KpiCard icon={Globe} label={`White Pages: ${fmtInt(data.kpi.whitePages?.count || 0)}`}
              value={fmtMoney(data.kpi.whitePages?.sum || 0)}
              delta={<Delta cur={data.kpi.whitePages?.sum || 0} prev={data.kpi.whitePages?.prevSum || 0} />}
              onClick={() => navigate('/orders?type=white_page')} />
            <KpiCard icon={Ticket} label="Открытые тикеты"
              value={fmtInt(data.kpi.openTickets.value)} delta={null}
              onClick={() => navigate('/support')} />
          </div>

          {data.bunny && (
            <div className={styles.bunnyWrap}>
              <div className={styles.bunnyHead}>
                <div className={styles.bunnyTitleRow}>
                  <span className={styles.bunnyBadgeIcon}><Cloud size={18} /></span>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-main)' }}>Инфраструктура Bunny.net (CDN & Storage)</span>
                      {data.bunny.accountApiConfigured ? (
                        <span className={`${styles.bunnyStatusBadge} ${styles.bunnyOk}`}>
                          Live API ({data.bunny.keyHint})
                        </span>
                      ) : (
                        <span className={`${styles.bunnyStatusBadge} ${styles.bunnyWarn}`}>
                          Storage Live · Для баланса и CDN нужен Account API Key
                        </span>
                      )}
                    </div>
                    {!data.bunny.accountApiConfigured && (
                      <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 2 }}>
                        {data.bunny.setupHint}
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className={styles.bunnyBtn} onClick={handleRefreshBunny} title="Обновить данные Bunny.net">
                    <RefreshCw size={13} /> Обновить
                  </button>
                  <button type="button" className={styles.bunnyBtn} onClick={() => setBunnyModalOpen(true)}>
                    <KeyRound size={13} /> {data.bunny.accountApiConfigured ? 'Сменить ключ Bunny' : 'Подключить ключ Bunny'}
                  </button>
                </div>
              </div>

              <div className={styles.bunnyKpiRow}>
                <div className={styles.bunnyMiniCard}>
                  <div className={styles.bunnyMiniLabel}>Баланс аккаунта Bunny</div>
                  <div className={styles.bunnyMiniValue}>
                    {data.bunny.account?.balanceUsd != null ? fmtMoney(data.bunny.account.balanceUsd) : '—'}
                  </div>
                  <div className={styles.bunnyMiniSub}>
                    {data.bunny.account?.thisMonthChargesUsd != null
                      ? `Списано за тек. месяц: $${data.bunny.account.thisMonthChargesUsd.toFixed(2)}`
                      : 'Подключите Account API Key'}
                  </div>
                </div>

                <div className={styles.bunnyMiniCard}>
                  <div className={styles.bunnyMiniLabel}>Расход CDN (за период)</div>
                  <div className={styles.bunnyMiniValue}>
                    {data.bunny.cdn?.periodCostUsd != null ? `$${data.bunny.cdn.periodCostUsd.toFixed(2)}` : '—'}
                  </div>
                  <div className={styles.bunnyMiniSub}>
                    {data.bunny.cdn?.periodBandwidthGB != null
                      ? `Трафик: ${data.bunny.cdn.periodBandwidthGB} GB · Запросов: ${fmtInt(data.bunny.cdn.periodRequests || 0)}`
                      : '2 Pull Zones (Standard)'}
                  </div>
                </div>

                <div className={styles.bunnyMiniCard}>
                  <div className={styles.bunnyMiniLabel}>Storage хранилище</div>
                  <div className={styles.bunnyMiniValue}>
                    ${(data.bunny.storage?.monthlyCostExactUsd ?? 0).toFixed(3)} <span style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-dim)' }}>/ мес</span>
                  </div>
                  <div className={styles.bunnyMiniSub}>
                    {fmtInt(data.bunny.storage?.totalFiles || 0)} файлов · {data.bunny.storage?.totalMB || 0} MB
                  </div>
                </div>

                <div className={styles.bunnyMiniCard}>
                  <div className={styles.bunnyMiniLabel}>Итого расход за период</div>
                  <div className={styles.bunnyMiniValue}>
                    ${(data.bunny.totals?.periodCostUsd ?? 0).toFixed(2)}
                  </div>
                  <div className={styles.bunnyMiniSub}>
                    {data.bunny.shield?.enabled
                      ? `CDN+Storage: $${(data.bunny.totals?.cdnAndStoragePeriodCostUsd ?? 0).toFixed(2)} · Shield WAF: $${(data.bunny.shield.periodCostUsd ?? 0).toFixed(2)}`
                      : `Списано с аккаунта: $${(data.bunny.totals?.accountPeriodSpentUsd ?? 0).toFixed(2)}`}
                  </div>
                </div>
              </div>

              <div className={styles.bunnyTablesGrid}>
                <div className={styles.bunnySubCard}>
                  <div className={styles.bunnySubHead}>
                    <span>CDN Pull Zones</span>
                    <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                      {data.bunny.cdn?.monthlyCostUsd != null ? `Месяц: $${data.bunny.cdn.monthlyCostUsd.toFixed(2)}` : 'dash.bunny.net'}
                    </span>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table className={styles.bunnyTable}>
                      <thead>
                        <tr>
                          <th>Pull Zone</th>
                          <th>Tier</th>
                          <th>Трафик</th>
                          <th style={{ textAlign: 'right' }}>Расход</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(data.bunny.cdn?.zones || []).map((z) => (
                          <tr key={z.id}>
                            <td>
                              <a href={z.dashboardUrl} target="_blank" rel="noopener noreferrer" className={styles.bunnyZoneLink}>
                                {z.name} <ExternalLink size={11} />
                              </a>
                              {z.domain && z.domain !== z.name && (
                                <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>{z.domain}</div>
                              )}
                            </td>
                            <td><span className={styles.bunnyTierTag}>{z.tier}</span></td>
                            <td>
                              {z.periodBandwidthGB != null ? `${z.periodBandwidthGB} GB` : '—'}
                              {z.cacheHitRate != null && (
                                <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>HIT {z.cacheHitRate}%</div>
                              )}
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 600 }}>
                              {z.periodCostUsd != null ? `$${z.periodCostUsd.toFixed(2)}` : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className={styles.bunnySubCard}>
                  <div className={styles.bunnySubHead}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <HardDrive size={14} /> Storage Zones
                    </span>
                    <span style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                      {data.bunny.storage?.totalMB || 0} MB всего
                    </span>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table className={styles.bunnyTable}>
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Tier / Repl.</th>
                          <th>Files / Size</th>
                          <th style={{ textAlign: 'right' }}>Расход / мес</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(data.bunny.storage?.zones || []).map((sz) => (
                          <tr key={sz.id}>
                            <td>
                              <a href={sz.dashboardUrl} target="_blank" rel="noopener noreferrer" className={styles.bunnyZoneLink}>
                                {sz.name} <ExternalLink size={11} />
                              </a>
                            </td>
                            <td>
                              <span className={styles.bunnyTierTag}>{sz.tier} · {sz.replication}</span>
                            </td>
                            <td>
                              <span style={{ fontWeight: 600 }}>{fmtInt(sz.filesCount)}</span> / {sz.sizeMB} MB
                            </td>
                            <td style={{ textAlign: 'right', fontWeight: 600 }}>
                              ${(sz.monthlyCostExactUsd ?? 0).toFixed(3)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className={styles.chartGrid}>
            <div className={styles.card}>
              <h3 className={styles.chartTitle}>Выручка по {bucket === 'hour' ? 'часам' : bucket === 'week' ? 'неделям' : 'дням'}</h3>
              <div className={styles.chartBox}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={revenueData}>
                    <defs>
                      <linearGradient id="gOrd" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.6}/>
                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="gSrv" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.6}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="gPre" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.6}/>
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
                      </linearGradient>
                      <linearGradient id="gWp" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.6}/>
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="t" tickFormatter={(v) => fmtAxisTick(v, bucket)} stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(v) => `$${v}`} />
                    <Tooltip formatter={(v) => fmtMoney(v)} labelFormatter={(v) => new Date(v).toLocaleString('ru-RU')} />
                    <Legend />
                    <Area type="monotone" dataKey="orders" name="Товары" stroke="#0ea5e9" fill="url(#gOrd)" />
                    <Area type="monotone" dataKey="services" name="Услуги" stroke="#10b981" fill="url(#gSrv)" />
                    <Area type="monotone" dataKey="preorders" name="Предзаказы" stroke="#f59e0b" fill="url(#gPre)" />
                    <Area type="monotone" dataKey="whitePages" name="White Pages" stroke="#8b5cf6" fill="url(#gWp)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className={styles.card}>
              <h3 className={styles.chartTitle}>Структура выручки</h3>
              <div className={styles.chartBox}>
                {splitData.length === 0 ? (
                  <div className={styles.empty}>Нет данных за период</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={splitData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={100} paddingAngle={2}>
                        {splitData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                      </Pie>
                      <Tooltip formatter={(v) => fmtMoney(v)} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          <div className={styles.card}>
            <h3 className={styles.chartTitle}>Регистрации и пополнения</h3>
            <div className={styles.chartBox}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={usersData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="t" tickFormatter={(v) => fmtAxisTick(v, bucket)} stroke="#94a3b8" fontSize={11} />
                  <YAxis yAxisId="L" stroke="#6366f1" fontSize={11} />
                  <YAxis yAxisId="R" orientation="right" stroke="#10b981" fontSize={11} tickFormatter={(v) => `$${v}`} />
                  <Tooltip labelFormatter={(v) => new Date(v).toLocaleString('ru-RU')} />
                  <Legend />
                  <Line yAxisId="L" type="monotone" dataKey="newUsers" name="Новые юзеры" stroke="#6366f1" strokeWidth={2} dot={false} />
                  <Line yAxisId="R" type="monotone" dataKey="deposits" name="Пополнения, $" stroke="#10b981" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className={styles.topsGrid}>
            <div className={styles.card}>
              <h3 className={styles.chartTitle}>Топ-товары</h3>
              {tops.products.items.length === 0 ? <div className={styles.empty}>Нет продаж</div> :
                tops.products.items.map((p) => (
                  <div
                    key={p.id}
                    className={`${styles.topRow} ${styles.topRowClickable}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => goToProduct(p)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goToProduct(p); } }}
                  >
                    {p.image ? <img src={resolveMediaUrl(p.image)} className={styles.topThumb} alt="" /> : <div className={styles.topThumb} />}
                    <div className={styles.topName}>{p.title}</div>
                    <div className={styles.topMeta}>
                      <div className={styles.topRevenue}>{fmtMoney(p.revenue)}</div>
                      <div>×{p.qty}</div>
                    </div>
                  </div>
                ))
              }
              {tops.products.hasMore && (
                <button className={styles.loadMore} onClick={() => loadMoreTop('products')} disabled={tops.products.loading}>
                  {tops.products.loading ? <Loader2 size={14} className={styles.spin} /> : null}
                  Показать ещё
                </button>
              )}
            </div>

            <div className={styles.card}>
              <h3 className={styles.chartTitle}>Топ-клиенты</h3>
              {tops.customers.items.length === 0 ? <div className={styles.empty}>Нет покупок</div> :
                tops.customers.items.map((c) => (
                  <div
                    key={c.id}
                    className={`${styles.topRow} ${styles.topRowClickable}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => goToCustomer(c)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goToCustomer(c); } }}
                  >
                    <div className={styles.topThumb} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 600, color: '#475569' }}>
                      {(c.username || '?').slice(0, 2).toUpperCase()}
                    </div>
                    <div className={styles.topName}>
                      {c.username}
                      <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>{c.uid}</div>
                    </div>
                    <div className={styles.topMeta}>
                      <div className={styles.topRevenue}>{fmtMoney(c.spent)}</div>
                      <div>{c.orders} зак.</div>
                    </div>
                  </div>
                ))
              }
              {tops.customers.hasMore && (
                <button className={styles.loadMore} onClick={() => loadMoreTop('customers')} disabled={tops.customers.loading}>
                  {tops.customers.loading ? <Loader2 size={14} className={styles.spin} /> : null}
                  Показать ещё
                </button>
              )}
            </div>

            <div className={styles.card}>
              <h3 className={styles.chartTitle}>Топ-услуги</h3>
              {tops.services.items.length === 0 ? <div className={styles.empty}>Нет заказов услуг</div> :
                tops.services.items.map((s) => (
                  <div
                    key={s.id}
                    className={`${styles.topRow} ${styles.topRowClickable}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => goToService(s)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goToService(s); } }}
                  >
                    {s.image ? <img src={resolveMediaUrl(s.image)} className={styles.topThumb} alt="" /> : <div className={styles.topThumb} />}
                    <div className={styles.topName}>{s.title}</div>
                    <div className={styles.topMeta}>
                      <div className={styles.topRevenue}>{fmtMoney(s.revenue)}</div>
                      <div>×{s.qty}</div>
                    </div>
                  </div>
                ))
              }
              {tops.services.hasMore && (
                <button className={styles.loadMore} onClick={() => loadMoreTop('services')} disabled={tops.services.loading}>
                  {tops.services.loading ? <Loader2 size={14} className={styles.spin} /> : null}
                  Показать ещё
                </button>
              )}
            </div>

            <div className={styles.card}>
              <h3 className={styles.chartTitle}>White Pages (по типам)</h3>
              {(tops.whitePages?.items || []).length === 0 ? <div className={styles.empty}>Нет заказов White Pages</div> :
                tops.whitePages.items.map((w) => (
                  <div
                    key={w.id}
                    className={`${styles.topRow} ${styles.topRowClickable}`}
                    role="button"
                    tabIndex={0}
                    onClick={() => navigate('/orders?type=white_page')}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); navigate('/orders?type=white_page'); } }}
                  >
                    <div className={styles.topThumb} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#8b5cf6', background: '#f5f3ff' }}>
                      <Globe size={17} />
                    </div>
                    <div className={styles.topName}>{w.title}</div>
                    <div className={styles.topMeta}>
                      <div className={styles.topRevenue}>{fmtMoney(w.revenue)}</div>
                      <div>×{w.qty}</div>
                    </div>
                  </div>
                ))
              }
            </div>
          </div>
        </>
      )}

      {bunnyModalOpen && (
        <div className={styles.modalBackdrop} onClick={() => !bunnySaving && setBunnyModalOpen(false)}>
          <form className={styles.modalBox} onClick={(e) => e.stopPropagation()} onSubmit={handleSaveBunnyKey}>
            <h3 className={styles.modalTitle}>Подключить Bunny.net Account API Key</h3>
            <p className={styles.modalHint}>
              Откройте <b>dash.bunny.net → Account Settings → API</b> и скопируйте главный <b>Account API Key</b>.
              Он нужен для отображения баланса аккаунта и точных расходов CDN Pull Zones (ключ хранится на сервере в зашифрованном виде AES-256-GCM).
            </p>
            <input
              type="password"
              className={styles.modalInput}
              placeholder="Вставьте Bunny Account API Key..."
              value={bunnyKeyInput}
              onChange={(e) => setBunnyKeyInput(e.target.value)}
              autoFocus
            />
            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.bunnyBtn}
                onClick={() => setBunnyModalOpen(false)}
                disabled={bunnySaving}
              >
                Отмена
              </button>
              <button type="submit" className={styles.apply} disabled={bunnySaving || !bunnyKeyInput.trim()}>
                {bunnySaving ? 'Проверка...' : 'Сохранить и проверить'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
