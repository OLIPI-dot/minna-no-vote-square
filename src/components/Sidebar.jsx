import React, { useState, useEffect, lazy, Suspense } from 'react';
import { supabase } from '../supabaseClient';
import AdSenseBox from './AdSenseBox';
import NinjaAdMaxBox from './NinjaAdMaxBox';
const SquareTimeline = lazy(() => import('./SquareTimeline'));
import RecentComments from './RecentComments';
const RaidBossMiniGame = lazy(() => import('./RaidBossMiniGame'));
const PatrolMiniGame = lazy(() => import('./PatrolMiniGame'));
const DungeonMiniGame = lazy(() => import('./DungeonMiniGame'));
const GachaMiniGame = lazy(() => import('./GachaMiniGame'));
const DictionaryModal = lazy(() => import('./DictionaryModal'));
const StatusModal = lazy(() => import('./StatusModal'));
import { CATEGORY_ICON_STYLE } from '../constants';

const getCatColor = (cat) => {
  if (!cat) return '#cbd5e1';
  const style = CATEGORY_ICON_STYLE[cat] || CATEGORY_ICON_STYLE[cat.trim()] || CATEGORY_ICON_STYLE['その他'];
  return style?.color || '#cbd5e1';
};

const getCatIcon = (cat) => {
  if (!cat) return '✨';
  const style = CATEGORY_ICON_STYLE[cat] || CATEGORY_ICON_STYLE[cat.trim()] || CATEGORY_ICON_STYLE['その他'];
  return style?.icon || '✨';
};

const extractThumbUrl = (s) => {
  if (!s?.image_url || s.image_url === 'null' || s.image_url === 'undefined') return null;
  const entries = String(s.image_url).split(',').map(v => v.trim()).filter(Boolean);
  const yt = entries.find(v => v.startsWith('yt:'));
  const nico = entries.find(v => v.startsWith('nico:'));
  if (yt) return `https://img.youtube.com/vi/${yt.substring(3)}/mqdefault.jpg`;
  if (nico) {
    const fullId = nico.substring(5);
    const numericId = fullId.replace(/^[a-z]+/, '');
    return `https://nicovideo.cdn.nimg.jp/thumbnails/${numericId}/${numericId}`;
  }
  if (entries[0] && entries[0] !== 'null' && entries[0] !== 'undefined') {
    return entries[0].replace(/&amp;/g, '&');
  }
  return null;
};

const Sidebar = ({ 
  liveSurveys, 
  popularSurveys, 
  endingSoonSurveys, 
  showAllEndingSoon, 
  setShowAllEndingSoon, 
  navigateTo, 
  globalOnlineCount, 
  formatWithDay, 
  AnimatedCounter,
  userExp,
  gachaTickets,
  levelInfo,
  user,
  addExp,
  addTickets,
  equipment,
  setEquipment,
  inventory,
  setInventory,
  acquiredItems,
  setAcquiredItems,
  encounteredEnemies,
  setEncounteredEnemies
}) => {
  const [hn, setHn] = useState('');
  const [isSidebarLoggingIn, setIsSidebarLoggingIn] = useState(false);
  const [miniqueTab, setMiniqueTab] = useState('patrol');
  const [isEditingHn, setIsEditingHn] = useState(false);
  const [tempHn, setTempHn] = useState('');
  const [isDictionaryOpen, setIsDictionaryOpen] = useState(false);
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [brokenRankImages, setBrokenRankImages] = useState(() => new Set());
  const [sidebarMainTab, setSidebarMainTab] = useState('ranking'); // 'ranking' | 'minque' | 'timeline'
  const [timelineUnread, setTimelineUnread] = useState(0); // 💬 広場タブの新着メッセージ数
  const [hasOpenedMinque, setHasOpenedMinque] = useState(false);
  const [openedMiniqueTabs, setOpenedMiniqueTabs] = useState({ patrol: true });
  const [shouldMountTimeline, setShouldMountTimeline] = useState(false);

  useEffect(() => {
    if (sidebarMainTab === 'minque') setHasOpenedMinque(true);
    if (sidebarMainTab === 'timeline') setShouldMountTimeline(true);
  }, [sidebarMainTab]);

  useEffect(() => {
    const timer = setTimeout(() => setShouldMountTimeline(true), 2500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    setOpenedMiniqueTabs(prev => (prev[miniqueTab] ? prev : { ...prev, [miniqueTab]: true }));
  }, [miniqueTab]);

  useEffect(() => {
    // ☁️ 1. まずSupabaseに保存されたカスタムネームがあるか確認
    const dbCustomHn = user?.user_metadata?.custom_hn;
    const savedHn = localStorage.getItem('minake_hn');

    if (dbCustomHn) {
      // クラウドに名前があれば最優先で採用！
      setHn(dbCustomHn);
      setTempHn(dbCustomHn);
      localStorage.setItem('minake_hn', dbCustomHn);
    } else if (savedHn && savedHn !== '匿名広場民') {
      // ローカルに設定済みの名前がある場合（PCなど）
      setHn(savedHn);
      setTempHn(savedHn);
      // ログイン中ならクラウド（Supabase）に初回自動バックアップ！
      if (user) {
        supabase.auth.updateUser({ data: { custom_hn: savedHn } });
      }
    } else if (user && user.user_metadata && (user.user_metadata.full_name || user.user_metadata.name)) {
      const authName = user.user_metadata.full_name || user.user_metadata.name;
      setHn(authName);
      setTempHn(authName);
      localStorage.setItem('minake_hn', authName);
    } else {
      setHn('匿名広場民');
      setTempHn('匿名広場民');
    }
  }, [user]);

  const generateTripcode = (password) => {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      hash = ((hash << 5) - hash) + password.charCodeAt(i);
      hash = hash & hash; 
    }
    
    // ガチの管理者用パスワードのハッシュ値（ソースコードを見られてもパスワード本体はバレない）
    if (hash === -1530203312) {
      return '◆OLiPi'; // 👑 開発者特権の特別なトリップ
    }
    
    const baseString = Math.abs(hash).toString(36) + 'AbCdEfGhIj';
    return '◆' + baseString.substring(0, 8);
  };

  const saveHn = () => {
    let rawInput = tempHn.trim() || '匿名広場民';
    let finalHn = rawInput;

    if (rawInput.includes('#')) {
      const parts = rawInput.split('#');
      const namePart = parts[0] || '名無し';
      const passwordPart = parts.slice(1).join('#');
      if (passwordPart) {
        finalHn = `${namePart} ${generateTripcode(passwordPart)}`;
      }
    }

    setHn(finalHn);
    localStorage.setItem('minake_hn', finalHn);
    setIsEditingHn(false);

    // ☁️ ログイン中ならクラウド（Supabase）にも即座に保存！
    if (user) {
      supabase.auth.updateUser({ data: { custom_hn: finalHn } });
    }
  };

  return (
    <div className="live-feed-sidebar" style={{ minWidth: 0, width: '100%', boxSizing: 'border-box' }}>
      
      {/* 1. 📡 広場の状況 */}
      <div className="sidebar-section-card" style={{ marginBottom: '24px', background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)', border: '1px solid #ddd6fe' }}>
        <h3 className="live-feed-title" style={{ color: '#7c3aed', marginBottom: '8px', fontSize: '1.1rem', borderLeft: '5px solid #7c3aed', paddingLeft: '12px' }}>📡 広場の状況</h3>
        <div style={{ fontSize: '0.9rem', color: '#4c1d95', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ position: 'relative', display: 'inline-block', width: '10px', height: '10px', background: '#10b981', borderRadius: '50%', boxShadow: '0 0 8px #10b981' }}></span>
          いま {globalOnlineCount} 人が広場にいます 🐰✨
        </div>
      </div>

      {/* 2. 💬 新着コメント（どの記事にどんなコメントがついたか） */}
      <RecentComments navigateTo={navigateTo} />

      {/* 3. ⏳ もうすぐ終了！ (条件付きレンダリング) */}
      {endingSoonSurveys.length > 0 && (
        <div className="sidebar-section-card" style={{ marginBottom: '24px', border: '2px solid #fee2e2' }}>
          <h3 className="live-feed-title" style={{ color: '#e11d48' }}>⏰ もうすぐ終了！</h3>
          <div className="live-feed-content">
            {(showAllEndingSoon ? endingSoonSurveys : endingSoonSurveys.slice(0, 4)).map(s => (
              <div 
                key={s.id} 
                className="live-item clickable" 
                onClick={() => navigateTo('details', s)}
                role="button"
                tabIndex={0}
                onKeyPress={(e) => e.key === 'Enter' && navigateTo('details', s)}
                aria-label={`${s.title} の詳細を見る`}
              >
                <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>{s.title}</div>
                <div style={{ fontSize: '0.8rem', color: '#e11d48', background: '#fff1f2', display: 'inline-block', padding: '2px 8px', borderRadius: '12px' }}>
                  〆: {formatWithDay(s.deadline)}
                </div>
              </div>
            ))}
            {endingSoonSurveys.length > 4 && (
              <button onClick={() => setShowAllEndingSoon(v => !v)} style={{
                marginTop: '8px', width: '100%', background: 'none', border: '1.5px solid #fca5a5',
                borderRadius: '12px', color: '#e11d48', fontSize: '0.8rem', padding: '4px 0', cursor: 'pointer', fontWeight: 'bold'
              }}>
                {showAllEndingSoon ? '▲ 閉じる' : `▼ あと${endingSoonSurveys.length - 4}件 もっと見る`}
              </button>
            )}
          </div>
        </div>
      )}

      {/* 📌 4. スクロール追従・3タブ切り替えエリア（PCではパネル内スクロール追従、スマホ縦1列では自然なページスクロール） */}
      <div className="sidebar-sticky-group">
        {/* 🗂️ 3タブ切り替えバー（🔥ランキング / 🐰みんクエ / 💬タイムライン） */}
        <div style={{
          position: 'sticky',
          top: 0,
          zIndex: 15,
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '5px',
          background: '#f1f5f9',
          padding: '5px',
          borderRadius: '16px',
          border: '1px solid #e2e8f0',
          marginBottom: '8px',
          boxShadow: '0 4px 12px rgba(15, 23, 42, 0.06)'
        }}>
          <button
            type="button"
            onClick={() => setSidebarMainTab('ranking')}
            style={{
              border: sidebarMainTab === 'ranking' ? '1px solid #c7d2fe' : '1px solid transparent',
              background: sidebarMainTab === 'ranking' ? '#ffffff' : 'transparent',
              color: sidebarMainTab === 'ranking' ? '#4f46e5' : '#64748b',
              borderRadius: '12px',
              padding: '8px 4px',
              fontSize: '0.76rem',
              fontWeight: '900',
              cursor: 'pointer',
              boxShadow: sidebarMainTab === 'ranking' ? '0 2px 6px rgba(99, 102, 241, 0.15)' : 'none',
              transition: 'all 0.18s ease',
              whiteSpace: 'nowrap'
            }}
          >
            🔥 ランキング
          </button>
          <button
            type="button"
            onClick={() => setSidebarMainTab('minque')}
            style={{
              border: sidebarMainTab === 'minque' ? '1px solid #fde68a' : '1px solid transparent',
              background: sidebarMainTab === 'minque' ? 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)' : 'transparent',
              color: sidebarMainTab === 'minque' ? '#b45309' : '#64748b',
              borderRadius: '12px',
              padding: '8px 4px',
              fontSize: '0.76rem',
              fontWeight: '900',
              cursor: 'pointer',
              boxShadow: sidebarMainTab === 'minque' ? '0 2px 6px rgba(245, 158, 11, 0.18)' : 'none',
              transition: 'all 0.18s ease',
              whiteSpace: 'nowrap'
            }}
          >
            🐰 みんクエ
          </button>
          <button
            type="button"
            onClick={() => setSidebarMainTab('timeline')}
            style={{
              border: sidebarMainTab === 'timeline' ? '1px solid #fbcfe8' : '1px solid transparent',
              background: sidebarMainTab === 'timeline' ? 'linear-gradient(135deg, #fdf2f8 0%, #fce7f3 100%)' : 'transparent',
              color: sidebarMainTab === 'timeline' ? '#be185d' : '#64748b',
              borderRadius: '12px',
              padding: '8px 4px',
              fontSize: '0.76rem',
              fontWeight: '900',
              cursor: 'pointer',
              boxShadow: sidebarMainTab === 'timeline' ? '0 2px 6px rgba(236, 72, 153, 0.16)' : 'none',
              transition: 'all 0.18s ease',
              whiteSpace: 'nowrap',
              position: 'relative'
            }}
          >
            💬 広場
            {timelineUnread > 0 && sidebarMainTab !== 'timeline' && (
              <span style={{
                position: 'absolute',
                top: '-6px',
                right: '-2px',
                minWidth: '18px',
                height: '18px',
                padding: '0 5px',
                boxSizing: 'border-box',
                borderRadius: '999px',
                background: 'linear-gradient(135deg, #ef4444, #ec4899)',
                color: '#fff',
                fontSize: '0.64rem',
                fontWeight: '900',
                lineHeight: '18px',
                textAlign: 'center',
                boxShadow: '0 2px 6px rgba(239, 68, 68, 0.45)',
                animation: 'popIn 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
              }}>
                {timelineUnread > 99 ? '99+' : timelineUnread}
              </span>
            )}
          </button>
        </div>

        {/* タブ1: 🔥 人気ランキング */}
        <div style={{ display: sidebarMainTab === 'ranking' ? 'block' : 'none' }}>
          <div className="sidebar-section-card" style={{ marginBottom: '24px', padding: '18px 14px' }}>
            <h3 className="live-feed-title" style={{ marginLeft: '4px', marginBottom: '14px' }}>🔥 人気ランキング</h3>
            <div className="live-feed-content">
              {popularSurveys.slice(0, 5).map((s, idx) => {
                const thumbSrc = extractThumbUrl(s);
                const showFallback = !thumbSrc || brokenRankImages.has(s.id);
                const catColor = getCatColor(s.category);
                return (
                  <div 
                    key={s.id} 
                    className="live-item popular clickable" 
                    onClick={() => navigateTo('details', s)}
                    role="button"
                    tabIndex={0}
                    onKeyPress={(e) => e.key === 'Enter' && navigateTo('details', s)}
                    aria-label={`${idx + 1}位: ${s.title} の詳細を見る`}
                    style={{
                      borderLeft: `5px solid ${catColor}`,
                      padding: '10px 8px',
                      gap: '7px',
                      alignItems: 'center'
                    }}
                  >
                    <span className="rank-label" style={idx > 2 ? { fontSize: '0.76rem', fontWeight: '800', color: '#64748b', minWidth: '20px', textAlign: 'center', flexShrink: 0 } : { fontSize: '1.2rem', minWidth: '20px', textAlign: 'center', flexShrink: 0 }}>
                      {idx === 0 ? '👑' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `${idx + 1}位`}
                    </span>
                    <div className="popular-item-info" style={{ flex: 1, minWidth: 0 }}>
                      <strong style={{
                        display: '-webkit-box',
                        WebkitLineClamp: 4,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        marginBottom: '4px',
                        fontSize: '0.81rem',
                        lineHeight: '1.35',
                        color: '#1e293b'
                      }}>{s.title}</strong>
                      <div style={{ display: 'flex', gap: '5px', fontSize: '0.7rem', color: '#64748b', flexWrap: 'wrap', alignItems: 'center' }}>
                        <span style={{ color: '#d97706', fontWeight: 'bold' }}>
                          ⚡ {(Number(s.total_votes || 0) * 10) + (Number(s.likes_count || 0) * 5) + Number(s.view_count || 0)} pt
                        </span>
                        <span>🗳️ <AnimatedCounter value={s.total_votes || 0} /> 票</span>
                        <span>👁️ {s.view_count || 0}</span>
                        <span>💬 {s.comment_count || 0}</span>
                      </div>
                    </div>
                    <div style={{
                      width: '74px',
                      height: '52px',
                      flexShrink: 0,
                      borderRadius: '8px',
                      overflow: 'hidden',
                      position: 'relative',
                      background: '#f1f5f9',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 2px 5px rgba(0, 0, 0, 0.05)'
                    }}>
                      {showFallback ? (
                        <div style={{
                          width: '100%',
                          height: '100%',
                          background: `linear-gradient(135deg, ${catColor} 0%, #1e293b 160%)`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '2px',
                          fontSize: '1.05rem'
                        }}>
                          <span>🐰</span>
                          <span>{getCatIcon(s.category)}</span>
                        </div>
                      ) : (
                        <img
                          src={thumbSrc}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                            display: 'block'
                          }}
                          onError={() => {
                            setBrokenRankImages(prev => new Set([...prev, s.id]));
                          }}
                        />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* タブ2: 🐰 みんクエ */}
        <div style={{ display: sidebarMainTab === 'minque' ? 'block' : 'none' }}>
          <div id="sidebar-minque-card" className="sidebar-section-card" style={{ marginBottom: '20px', padding: '14px 12px', background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)', border: '2px solid #fbbf24', textAlign: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', marginBottom: '6px' }}>
              <h3 className="live-feed-title" style={{ color: '#b45309', border: 'none', padding: 0, margin: 0, fontSize: '0.98rem' }}>🐰 みんクエ 🥕</h3>
              {/* ☁️ ログイン・同期状態の明示バッジ */}
              {user ? (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#dcfce7', border: '1px solid #86efac', color: '#166534', fontSize: '0.66rem', fontWeight: 'bold', padding: '2px 8px', borderRadius: '10px' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#22c55e', display: 'inline-block' }}></span>
                  ☁️ 同期中
                </div>
              ) : (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#fee2e2', border: '1px solid #fca5a5', color: '#991b1b', fontSize: '0.66rem', fontWeight: 'bold', padding: '2px 8px', borderRadius: '10px' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#ef4444', display: 'inline-block' }}></span>
                  📱 ゲスト保存
                </div>
              )}
            </div>

            {!user && (
              <div style={{ marginBottom: '6px' }}>
                <button 
                  disabled={isSidebarLoggingIn}
                  onClick={async () => {
                    if (isSidebarLoggingIn) return;
                    setIsSidebarLoggingIn(true);
                    try {
                      const redirectUrl = window.location.origin;
                      const { error } = await supabase.auth.signInWithOAuth({
                        provider: 'google',
                        options: { redirectTo: redirectUrl }
                      });
                      if (error) {
                        console.error('Sidebar login error:', error);
                        setIsSidebarLoggingIn(false);
                      }
                    } catch (e) {
                      console.error('Sidebar login exception:', e);
                      setIsSidebarLoggingIn(false);
                    }
                  }}
                  style={{ 
                    background: isSidebarLoggingIn ? '#9ca3af' : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)', 
                    color: 'white', border: 'none', borderRadius: '6px', 
                    padding: '4px 12px', fontSize: '0.72rem', fontWeight: 'bold', 
                    cursor: isSidebarLoggingIn ? 'not-allowed' : 'pointer', 
                    boxShadow: '0 2px 6px rgba(239, 68, 68, 0.25)',
                    display: 'inline-flex', alignItems: 'center', gap: '4px',
                    opacity: isSidebarLoggingIn ? 0.7 : 1
                  }}
                >
                  <span>{isSidebarLoggingIn ? '🔄' : '☁️'}</span> {isSidebarLoggingIn ? 'Googleへ接続中...' : 'Googleログインして同期'}
                </button>
              </div>
            )}
            
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: '8px', margin: '2px 0 4px 0' }}>
              <span style={{ fontSize: '0.95rem', fontWeight: 'bold', color: '#d97706' }}>
                {levelInfo?.title || 'ひよっこ広場民 🥚'}
              </span>
              {isEditingHn ? (
                <div style={{ display: 'inline-flex', gap: '4px', alignItems: 'center' }}>
                  <input 
                    type="text" 
                    value={tempHn} 
                    onChange={(e) => setTempHn(e.target.value)} 
                    placeholder="ハンドルネーム" 
                    maxLength={40}
                    style={{ padding: '3px 6px', borderRadius: '4px', border: '1px solid #fbbf24', textAlign: 'center', width: '110px', fontSize: '0.8rem' }}
                  />
                  <button onClick={saveHn} style={{ padding: '3px 10px', background: '#f59e0b', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.75rem' }}>決定</button>
                </div>
              ) : (
                <span style={{ fontSize: '0.9rem', fontWeight: 'bold', color: hn.includes('◆OLiPi') ? '#ef4444' : (levelInfo?.color || '#78350f'), textShadow: hn.includes('◆OLiPi') ? '0 0 8px rgba(239, 68, 68, 0.4)' : (levelInfo?.textShadow || 'none'), display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  {hn.includes('◆OLiPi') ? `👑 ${hn}` : hn} 
                  <button onClick={() => setIsEditingHn(true)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.75rem', color: '#d97706', padding: '0 2px', borderRadius: '4px' }}>✏️</button>
                </span>
              )}
            </div>

            <div style={{ fontSize: '0.8rem', color: '#92400e', marginBottom: '5px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span>Lv.{levelInfo?.level || 1} (EXP: {userExp || 0})</span>
              <span style={{ fontWeight: 'bold' }}>🎫 {gachaTickets || 0} 枚</span>
              <button 
                onClick={() => setIsStatusOpen(true)}
                className="minique-status-btn"
                title="ステータス・装備詳細を見る"
              >
                <span>📊</span>
                <span>ステータス</span>
              </button>
            </div>
            {levelInfo?.next && (
              <div style={{ width: '100%', background: '#fde68a', borderRadius: '10px', height: '8px', overflow: 'hidden', position: 'relative', marginBottom: '3px' }}>
                <div style={{ height: '100%', background: 'linear-gradient(90deg, #f59e0b, #d97706)', width: `${Math.min(100, Math.max(0, ((userExp || 0) / levelInfo.next) * 100))}%` }}></div>
              </div>
            )}
            {levelInfo?.next ? (
              <div style={{ fontSize: '0.7rem', color: '#b45309', marginBottom: '4px' }}>次のレベルまであと {levelInfo.next - (userExp || 0)} EXP！</div>
            ) : (
              <div style={{ fontSize: '0.7rem', color: '#b45309', marginBottom: '4px' }}>最大レベル到達！あなたは伝説です✨</div>
            )}

            {/* ⚔️ みんクエ 操作パネル */}
            <div className="minique-panel-container">
              <button 
                onClick={() => setMiniqueTab('patrol')}
                className="minique-tab-btn"
                style={{ 
                  background: miniqueTab === 'patrol' 
                    ? 'linear-gradient(180deg, #60a5fa 0%, #3b82f6 50%, #2563eb 100%)' 
                    : '#ffffff', 
                  color: miniqueTab === 'patrol' ? '#ffffff' : '#334155', 
                  border: miniqueTab === 'patrol' ? '1px solid #2563eb' : '1px solid #e2e8f0',
                  borderBottom: miniqueTab === 'patrol' ? '3px solid #1d4ed8' : '3px solid #cbd5e1',
                  boxShadow: miniqueTab === 'patrol' ? '0 3px 8px rgba(37, 99, 235, 0.4)' : '0 2px 4px rgba(0,0,0,0.04)'
                }}
              >
                <span>🚓</span>
                <span>パトロール</span>
              </button>

              <button 
                onClick={() => setMiniqueTab('dungeon')}
                className="minique-tab-btn"
                style={{ 
                  background: miniqueTab === 'dungeon' 
                    ? 'linear-gradient(180deg, #818cf8 0%, #6366f1 50%, #4f46e5 100%)' 
                    : '#ffffff', 
                  color: miniqueTab === 'dungeon' ? '#ffffff' : '#334155', 
                  border: miniqueTab === 'dungeon' ? '1px solid #4f46e5' : '1px solid #e2e8f0',
                  borderBottom: miniqueTab === 'dungeon' ? '3px solid #3730a3' : '3px solid #cbd5e1',
                  boxShadow: miniqueTab === 'dungeon' ? '0 3px 8px rgba(79, 70, 229, 0.4)' : '0 2px 4px rgba(0,0,0,0.04)'
                }}
              >
                <span>🔦</span>
                <span>地下パトロール</span>
              </button>

              <button 
                onClick={() => setMiniqueTab('raid')}
                className="minique-tab-btn"
                style={{ 
                  gridColumn: '1 / span 2',
                  padding: '10px 8px',
                  background: miniqueTab === 'raid' 
                    ? 'linear-gradient(180deg, #f87171 0%, #ef4444 50%, #dc2626 100%)' 
                    : 'linear-gradient(180deg, #ffffff 0%, #fff5f5 100%)', 
                  color: miniqueTab === 'raid' ? '#ffffff' : '#b91c1c', 
                  border: miniqueTab === 'raid' ? '1px solid #dc2626' : '1px solid #fca5a5',
                  borderBottom: miniqueTab === 'raid' ? '3px solid #991b1b' : '3px solid #f87171',
                  boxShadow: miniqueTab === 'raid' ? '0 4px 12px rgba(239, 68, 68, 0.45)' : '0 2px 6px rgba(239, 68, 68, 0.15)',
                  fontSize: '0.84rem'
                }}
              >
                <span>🐉</span>
                <span>レイドボス討伐戦</span>
                <span style={{ 
                  fontSize: '0.62rem', 
                  background: miniqueTab === 'raid' ? 'rgba(0,0,0,0.3)' : '#ef4444', 
                  color: '#ffffff', 
                  padding: '2px 6px', 
                  borderRadius: '6px',
                  fontWeight: '900',
                  letterSpacing: '0.5px',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                }}>
                  LIVE 🔥
                </span>
              </button>

              <button 
                onClick={() => setMiniqueTab('gacha')}
                className="minique-tab-btn"
                style={{ 
                  background: miniqueTab === 'gacha' 
                    ? 'linear-gradient(180deg, #fbbf24 0%, #f59e0b 50%, #d97706 100%)' 
                    : '#ffffff', 
                  color: miniqueTab === 'gacha' ? '#ffffff' : '#334155', 
                  border: miniqueTab === 'gacha' ? '1px solid #d97706' : '1px solid #e2e8f0',
                  borderBottom: miniqueTab === 'gacha' ? '3px solid #b45309' : '3px solid #cbd5e1',
                  boxShadow: miniqueTab === 'gacha' ? '0 3px 8px rgba(217, 119, 6, 0.4)' : '0 2px 4px rgba(0,0,0,0.04)'
                }}
              >
                <span>🛡️</span>
                <span>装備・ガチャ</span>
              </button>

              <button 
                onClick={() => setIsDictionaryOpen(true)}
                className="minique-tab-btn"
                style={{ 
                  background: 'linear-gradient(180deg, #a78bfa 0%, #8b5cf6 50%, #7c3aed 100%)', 
                  color: '#ffffff', 
                  border: '1px solid #7c3aed',
                  borderBottom: '3px solid #5b21b6',
                  boxShadow: '0 3px 8px rgba(124, 58, 237, 0.4)'
                }}
              >
                <span>📖</span>
                <span>図鑑</span>
              </button>
            </div>

            <div style={{ minHeight: '300px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <Suspense fallback={<div style={{ padding: '24px', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>読み込み中...🐰</div>}>
                <div style={{ display: miniqueTab === 'patrol' ? 'block' : 'none' }}>
                  {hasOpenedMinque && openedMiniqueTabs.patrol && (
                    <PatrolMiniGame 
                      userLevel={levelInfo?.level || 1} 
                      userExp={userExp}
                      levelInfo={levelInfo}
                      addExp={addExp} 
                      gachaTickets={gachaTickets}
                      addTickets={addTickets}
                      equipment={equipment}
                      setEquipment={setEquipment}
                      inventory={inventory}
                      setInventory={setInventory}
                      globalOnlineCount={globalOnlineCount}
                      encounteredEnemies={encounteredEnemies}
                      setEncounteredEnemies={setEncounteredEnemies}
                      user={user}
                    />
                  )}
                </div>

                <div style={{ display: miniqueTab === 'dungeon' ? 'block' : 'none' }}>
                  {hasOpenedMinque && openedMiniqueTabs.dungeon && (
                    <DungeonMiniGame 
                      userLevel={levelInfo?.level || 1} 
                      userExp={userExp}
                      levelInfo={levelInfo}
                      addExp={addExp} 
                      gachaTickets={gachaTickets}
                      addTickets={addTickets}
                      equipment={equipment}
                      setEquipment={setEquipment}
                      inventory={inventory}
                      setInventory={setInventory}
                      encounteredEnemies={encounteredEnemies}
                      setEncounteredEnemies={setEncounteredEnemies}
                      user={user}
                      hn={hn}
                    />
                  )}
                </div>

                {hasOpenedMinque && miniqueTab === 'raid' && (
                  <div>
                    <RaidBossMiniGame 
                      userLevel={levelInfo?.level || 1}
                      userExp={userExp}
                      addExp={addExp}
                      gachaTickets={gachaTickets}
                      addTickets={addTickets}
                      equipment={equipment}
                      user={user}
                      hn={hn}
                      globalOnlineCount={globalOnlineCount}
                    />
                  </div>
                )}

                <div style={{ display: miniqueTab === 'gacha' ? 'block' : 'none' }}>
                  {hasOpenedMinque && openedMiniqueTabs.gacha && (
                    <GachaMiniGame 
                      userLevel={levelInfo?.level || 1}
                      gachaTickets={gachaTickets} 
                      addTickets={addTickets} 
                      equipment={equipment} 
                      setEquipment={setEquipment} 
                      addExp={addExp}
                      inventory={inventory}
                      setInventory={setInventory}
                      acquiredItems={acquiredItems}
                      setAcquiredItems={setAcquiredItems}
                      hn={hn}
                    />
                  )}
                </div>
              </Suspense>
            </div>
          </div>
        </div>

        {/* タブ3: 💬 広場のタイムライン */}
        <div id="sidebar-timeline-card" style={{ display: sidebarMainTab === 'timeline' ? 'block' : 'none' }}>
          {shouldMountTimeline && (
            <Suspense fallback={<div style={{ padding: '20px', textAlign: 'center', color: '#94a3b8', fontSize: '0.85rem' }}>読み込み中…🐰</div>}>
              <SquareTimeline isActive={sidebarMainTab === 'timeline'} onUnreadChange={setTimelineUnread} navigateTo={navigateTo} />
            </Suspense>
          )}
        </div>

        {/* 5. 広告（3タブパネルのすぐ下に配置） */}
        <AdSenseBox slot="sidebar_slot_placeholder" affiliateType="amazon" />
        <NinjaAdMaxBox />
      </div>

      {isDictionaryOpen && (
        <Suspense fallback={null}>
          <DictionaryModal 
            isOpen={isDictionaryOpen} 
            onClose={() => setIsDictionaryOpen(false)} 
            acquiredItems={acquiredItems} 
            encounteredEnemies={encounteredEnemies} 
          />
        </Suspense>
      )}

      {isStatusOpen && (
        <Suspense fallback={null}>
          <StatusModal
            isOpen={isStatusOpen}
            onClose={() => setIsStatusOpen(false)}
            userLevel={levelInfo?.level || 1}
            userExp={userExp || 0}
            levelInfo={levelInfo}
            hn={hn}
            equipment={equipment}
          />
        </Suspense>
      )}
    </div>
  );
};

export default Sidebar;
