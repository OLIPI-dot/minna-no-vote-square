import React, { useState, useEffect, useRef, useMemo, useCallback, lazy, Suspense } from 'react';
const fireConfetti = (opts) => {
  import('canvas-confetti').then(m => m.default(opts)).catch(() => {});
};
// Deploy Kick: 2026-10-09 07:13 🚀🐰 (Adjust view count fake multiplier)
import { supabase } from './supabaseClient';
// 🚀 コンポーネントの遅延読み込みで初期バンドルを極限まで削るらび！
import Sidebar from './components/Sidebar';
import SurveyListView from './components/SurveyListView';
const SurveyDetailView = lazy(() => import('./components/SurveyDetailView'));
import SiteConceptSection from './components/SiteConceptSection';
import AdSenseBox from './components/AdSenseBox';
import CountdownTimer from './components/CountdownTimer';
const FooterModals = lazy(() => import('./components/FooterModals'));
import AnimatedCounter from './components/AnimatedCounter';
import WatermarkLogo from './components/WatermarkLogo';
import {
  ADMIN_EMAILS,
  NG_WORDS,
  hasNGWord,
  DEFAULT_SURVEY_IMAGE,
  LABI_RESPONSES,
  CATEGORY_ICON_STYLE,
  BASE_CATEGORIES,
  FILTER_CATEGORIES,
  STAMPS,
  COMMENT_EMOJIS,
  VIEW_COOLDOWN_MS,
  SUBMISSION_COOLDOWN_MS,
  SCORE_VOTE_WEIGHT
} from './constants';
import './App.css';


// Supabaseの初期設定は ./supabaseClient.js に移動したらび！

// 🚀 Last Deploy: 2026-03-26 18:48:00 (Force Refresh for Category Logic)

const formatWithDay = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const MM = String(d.getMonth() + 1).padStart(2, '0');
  const DD = String(d.getDate()).padStart(2, '0');
  const dayStr = ['日', '月', '火', '水', '木', '金', '土'][d.getDay()];
  const HH = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${MM}/${DD}(${dayStr}) ${HH}:${mm}`;
};




const IS_MAINTENANCE_MODE = false; // 🚨 緊急メンテナンスモードフラグ解除！広場再開らび！

// 📍 一覧に戻ったとき、以前見ていたスクロール位置を復元する（一覧の描画が遅れても、届くまで少し待ってリトライ）
const restoreListScroll = (targetY) => {
  let tries = 0;
  const attempt = () => {
    window.scrollTo(0, targetY);
    tries += 1;
    if (Math.abs(window.pageYOffset - targetY) > 4 && tries < 30) {
      setTimeout(attempt, 50);
    }
  };
  setTimeout(attempt, 20);
};

function App() {
  if (IS_MAINTENANCE_MODE) {
    return (
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #fef3c7 0%, #fdf2f8 50%, #eff6ff 100%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        fontFamily: "'Helvetica Neue', Arial, 'Hiragino Kaku Gothic ProN', 'BIZ UDPGothic', sans-serif"
      }}>
        <div style={{
          maxWidth: '540px',
          width: '100%',
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          borderRadius: '28px',
          padding: '48px 32px',
          textAlign: 'center',
          boxShadow: '0 20px 40px rgba(0, 0, 0, 0.08)',
          border: '2px solid #fde68a'
        }}>
          <div style={{ fontSize: '4rem', marginBottom: '16px', animation: 'bounce 2s infinite' }}>
            🐰🥕
          </div>
          <h1 style={{
            fontSize: '1.6rem',
            fontWeight: '900',
            color: '#b45309',
            marginBottom: '16px',
            lineHeight: '1.4'
          }}>
            ただいまメンテナンス中らび！
          </h1>
          <p style={{
            fontSize: '1rem',
            color: '#4b5563',
            lineHeight: '1.8',
            marginBottom: '28px'
          }}>
            いつも「みんアケ」をご利用いただきありがとうございます。<br />
            現在、らびたんと一緒に広場の安全点検・メンテナンス作業を行っています🛠️✨<br />
            完了までいましばらくお待ちください🥕
          </p>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: '#fef3c7',
            padding: '10px 20px',
            borderRadius: '50px',
            color: '#92400e',
            fontSize: '0.88rem',
            fontWeight: 'bold',
            marginBottom: '16px'
          }}>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: '#f59e0b',
              display: 'inline-block'
            }}></span>
            メンテナンス作業中
          </div>
          <div style={{ fontSize: '0.8rem', color: '#9ca3af', marginTop: '24px' }}>
            みんなのアンケート広場「みんアケ」
          </div>
        </div>
      </div>
    );
  }

  const [view, setView] = useState(() => {
    if (typeof window === 'undefined') return 'list';
    const params = new URLSearchParams(window.location.search);
    return (params.has('id') || params.has('s') || window.location.pathname.startsWith('/s/')) ? 'details' : 'list';
  }); // 🏷️ 'list' or 'details' or 'create'
  const getInitialCachedUser = () => {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      let raw = window.localStorage.getItem('sb-ssmkasmtdnojdicdpdfg-auth-token');
      if (!raw) {
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith('sb-') && k.endsWith('-auth-token')) {
            raw = window.localStorage.getItem(k);
            break;
          }
        }
      }
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return (parsed?.user?.id && parsed?.refresh_token) ? parsed.user : null;
    } catch {
      return null;
    }
  };
  const hasAuthCallbackInUrl = () => {
    try {
      if (typeof window === 'undefined') return false;
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const searchParams = new URLSearchParams(window.location.search);
      return Boolean(hashParams.get('access_token') || searchParams.get('code'));
    } catch {
      return false;
    }
  };
  const [user, setUser] = useState(getInitialCachedUser);
  const [isAuthLoading, setIsAuthLoading] = useState(hasAuthCallbackInUrl);
  const getInitialSsrDetail = () => {
    try {
      if (typeof window === 'undefined' || !window.__SSR_SURVEY_DATA__?.survey) return null;
      const params = new URLSearchParams(window.location.search);
      const urlId = params.get('id') || params.get('s') || (window.location.pathname.startsWith('/s/') ? window.location.pathname.split('/')[2] : null);
      const ssr = window.__SSR_SURVEY_DATA__;
      if (!urlId || String(ssr.survey.id) !== String(urlId)) return null;
      return ssr;
    } catch {
      return null;
    }
  };
  const readFreshCachedSurveys = (maxAgeMs) => {
    try {
      if (typeof window === 'undefined') return [];
      const cachedTs = Number(localStorage.getItem('min_ake_cached_surveys_ts_v1') || 0);
      if (!cachedTs || Date.now() - cachedTs > maxAgeMs) return [];
      const cached = JSON.parse(localStorage.getItem('min_ake_cached_surveys_v1') || '[]');
      const now = new Date();
      return Array.isArray(cached) ? cached.filter(s => s && (!s.deadline || new Date(s.deadline) > now)) : [];
    } catch {
      return [];
    }
  };
  const getInitialCachedTopSurveys = () => {
    try {
      if (typeof window === 'undefined') return [];
      const params = new URLSearchParams(window.location.search);
      const isNonDefaultUrl = params.has('id') || params.has('s') || params.has('tab') || params.has('c') || params.has('t') || params.has('page') || window.location.pathname.startsWith('/s/');
      if (isNonDefaultUrl) return [];
      // 🕒 古すぎるキャッシュ（15分超）は最新記事に見えなくなるため先出ししない
      return readFreshCachedSurveys(15 * 60 * 1000);
    } catch {
      return [];
    }
  };
  const [surveys, setSurveys] = useState(getInitialCachedTopSurveys);
  const [isLoading, setIsLoading] = useState(() => getInitialCachedTopSurveys().length === 0);
  const [currentSurvey, setCurrentSurvey] = useState(() => getInitialSsrDetail()?.survey || null);
  const currentSurveyIdRef = useRef(null);
  currentSurveyIdRef.current = currentSurvey?.id ? String(currentSurvey.id) : null;
  const [options, setOptions] = useState(() => getInitialSsrDetail()?.options || []);
  const [optionsLoadError, setOptionsLoadError] = useState(false);
  const [detailLoadError, setDetailLoadError] = useState(false);
  const [listLoadError, setListLoadError] = useState(false);
  const [listLoadErrorDetail, setListLoadErrorDetail] = useState('');
  const [staleListDetail, setStaleListDetail] = useState('');

  const fetchOptionsWithRetry = async (surveyId) => {
    if (!surveyId) return { options: [], error: null };
    const cleanOpts = (arr) => (arr || []).filter(o => o && o.name !== '[[DELETED]]' && !String(o.name || '').startsWith('[['));
    const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
    const delays = [0, 400, 1200];
    let lastError = null;

    for (let attempt = 0; attempt < delays.length; attempt++) {
      if (delays[attempt] > 0) {
        await new Promise(r => setTimeout(r, delays[attempt]));
      }
      try {
        if (attempt >= 1 && typeof window !== 'undefined' && anonKey) {
          const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
          const timer = ctrl ? setTimeout(() => ctrl.abort(), 4500) : null;
          try {
            const fetchOpts = {
              headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
              cache: 'no-store'
            };
            if (ctrl) fetchOpts.signal = ctrl.signal;
            const proxyRes = await fetch(
              `/sb-rest/options?select=id,name,votes,survey_id&survey_id=eq.${encodeURIComponent(surveyId)}&order=id.asc`,
              fetchOpts
            );
            if (proxyRes.ok) {
              const json = await proxyRes.json();
              if (Array.isArray(json)) return { options: cleanOpts(json), error: null };
            }
          } catch {} finally {
            if (timer) clearTimeout(timer);
          }
        }
        const { data, error } = await supabase
          .from('options')
          .select('id,name,votes,survey_id')
          .eq('survey_id', surveyId)
          .order('id', { ascending: true });
        if (!error && Array.isArray(data)) {
          return { options: cleanOpts(data), error: null };
        }
        lastError = error || new Error('Failed to fetch options');
      } catch (err) {
        lastError = err;
      }
    }
    return { options: null, error: lastError };
  };
  const [votedOption, setVotedOption] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentName, setCommentName] = useState('');
  const [commentContent, setCommentContent] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editContent, setEditContent] = useState('');
  const [myCommentKeys, setMyCommentKeys] = useState(() => JSON.parse(localStorage.getItem('my_comment_keys') || '{}'));
  const [myReactions, setMyReactions] = useState(() => JSON.parse(localStorage.getItem('my_reactions') || '{}'));
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [lastReactionEvent, setLastReactionEvent] = useState(null); // 📡 リアルタイム・エフェクト用らび！
  const isAdmin = useMemo(() => {
    if (!user) return false;
    // 🛡️ Supabase OAuth 各プロバイダからのメールアドレス取得を強化らび！
    const email = (
      user.email ||
      user.user_metadata?.email ||
      user.app_metadata?.email ||
      ''
    ).toLowerCase().trim();

    const result = ADMIN_EMAILS.some(e => e.toLowerCase().trim() === email);
    console.log('🛡️ isAdmin check detail:', { detectedEmail: email, isAdmin: result });
    return result;
  }, [user]);
  const [totalOfficialCount, setTotalOfficialCount] = useState(() => {
    try {
      const cachedTs = Number(localStorage.getItem('min_ake_cached_surveys_ts_v1') || 0);
      if (!cachedTs || Date.now() - cachedTs > 24 * 60 * 60 * 1000) return 0;
      return Number(localStorage.getItem('min_ake_cached_official_count_v1')) || 0;
    } catch { return 0; }
  }); // 📊 公式の総件数
  const [totalUserCount, setTotalUserCount] = useState(0); // 📊 ユーザー投稿の総件数
  const [totalMineCount, setTotalMineCount] = useState(0); // 📊 マイアンケートの総件数
  const [liveSurveys, setLiveSurveys] = useState(() => {
    try { return JSON.parse(localStorage.getItem('min_ake_cached_live_v1') || '[]'); } catch { return []; }
  });
  const [popularSurveys, setPopularSurveys] = useState(() => {
    try { return JSON.parse(localStorage.getItem('min_ake_cached_popular_v1') || '[]'); } catch { return []; }
  });
  const [endingSoonSurveys, setEndingSoonSurveys] = useState([]);
  const [showAllEndingSoon, setShowAllEndingSoon] = useState(false);
  const [totalVotes, setTotalVotes] = useState(() => {
    try { return Number(localStorage.getItem('min_ake_cached_total_votes_v1')) || 0; } catch { return 0; }
  }); // 📊 サイト全体の総投票数
  const hydratedTotalVotesFromEdgeRef = useRef(false);
  const [surveyTitle, setSurveyTitle] = useState('');
  const [surveyImage, setSurveyImage] = useState('');
  const [surveyCategory, setSurveyCategory] = useState('');
  const [setupOptions, setSetupOptions] = useState(['', '']);
  const [surveyVisibility, setSurveyVisibility] = useState('public');
  const [sortMode, setSortMode] = useState(() => {
    const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
    return params.get('tab') || 'latest';
  }); // 🚀 URL またはデフォルトは「新着順」
  const [popularMode, setPopularMode] = useState('trending');
  const [filterCategory, setFilterCategory] = useState('すべて');
  const [tempOption, setTempOption] = useState('');
  const [watchedIds, setWatchedIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('watched_surveys') || '[]');
      if (!localStorage.getItem('watched_migrated_v1')) {
        const votedIds = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith('voted_survey_')) {
            const sid = Number(k.replace('voted_survey_', ''));
            if (!isNaN(sid) && sid > 0) votedIds.push(sid);
          }
        }
        const merged = Array.from(new Set([...saved.map(v => Number(v) || v), ...votedIds]));
        localStorage.setItem('watched_surveys', JSON.stringify(merged));
        localStorage.setItem('watched_migrated_v1', '1');
        return merged;
      }
      return saved;
    } catch {
      return [];
    }
  });

  // 🧹 ウォッチ中リストの自動お掃除（初回表示の回線を圧迫しないよう2秒遅らせて裏で整理らび！）
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const currentWatched = JSON.parse(localStorage.getItem('watched_surveys') || '[]')
          .map(id => Number(id))
          .filter(n => !isNaN(n) && n > 0);
        if (currentWatched.length === 0) return;

        const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
        const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);

        supabase
          .from('surveys')
          .select('id, deadline, created_at')
          .in('id', currentWatched)
          .then(({ data, error }) => {
            if (error || !data) return;
            const validSet = new Set(
              data
                .filter(sv => {
                  if (sv.deadline) return new Date(sv.deadline) >= threeDaysAgo;
                  return new Date(sv.created_at) >= tenDaysAgo;
                })
                .map(sv => Number(sv.id))
            );
            const cleaned = currentWatched.filter(id => validSet.has(Number(id)));
            if (cleaned.length !== currentWatched.length) {
              setWatchedIds(cleaned);
              localStorage.setItem('watched_surveys', JSON.stringify(cleaned));
            }
          });
      } catch {
        // ignore
      }
    }, 2000);
    return () => clearTimeout(timer);
  }, []);
  const [deadline, setDeadline] = useState('');
  const [isTimeUp, setIsTimeUp] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [surveyTags, setSurveyTags] = useState([]); // 🏷️ タグ作成用
  const [tempTag, setTempTag] = useState(''); // タグ入力中の文字
  const [filterTag, setFilterTag] = useState(''); // 🏷️ タグ絞り込み
  const [currentPage, setCurrentPage] = useState(() => {
    const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
    const p = parseInt(params.get('page'), 10);
    return !isNaN(p) && p > 0 ? p : 1;
  }); // 📄 ページネーション用
  const [likedSurveys, setLikedSurveys] = useState(() => JSON.parse(localStorage.getItem('liked_surveys') || '[]')); // 👍 いいね履歴
  const [surveyYoutube, setSurveyYoutube] = useState(''); // 📺 YouTube動画URL
  const [surveyDescription, setSurveyDescription] = useState(''); // 📝 解説文 / 参考URL
  const [surveyAnswer, setSurveyAnswer] = useState('');
  const [showAnswerInput, setShowAnswerInput] = useState(false);
  const [activeTab, setActiveTab] = useState('official'); // ⚖️ 'official' or 'user'
  const [searchStats, setSearchStats] = useState({ categories: {}, official: 0, user: 0, sortModes: { today: 0, latest: 0, ended: 0, popular: 0 } }); // 🔍 検索ヒット数統計
  const [adjacentSurveys, setAdjacentSurveys] = useState({ prev: null, next: null }); // 🔍 前後のアンケート
  const [viewMode, setViewMode] = useState('list'); // 📱 常に 'list' からスタートらび！

  // 📺 YouTube URLからIDを抽出する魔法
  const extractYoutubeId = (input) => {
    if (!input) return null;
    const urls = input.split(/[\s,]+/).filter(Boolean);
    const regex = /(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?|shorts|live)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    const ids = urls.map(url => {
      const trimmed = url.trim();
      if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
      const match = trimmed.match(regex);
      return match ? match[1] : null;
    }).filter(Boolean);
    return ids.length > 0 ? Array.from(new Set(ids)).join(',') : null;
  };

  // 📺 ニコニコ動画 URLからIDを抽出する魔法
  const extractNicoId = (input) => {
    if (!input) return null;
    const urls = input.split(/[\s,]+/).filter(Boolean);
    const regex = /(?:nicovideo\.jp\/watch\/|nico\.ms\/|www\.nicovideo\.jp\/watch\/)([a-z]{2}\d+|\d+)/;
    const ids = urls.map(url => {
      const trimmed = url.trim();
      if (/^[a-z]{2}\d+$/.test(trimmed) || /^\d+$/.test(trimmed)) return trimmed; // sm123... などの形式
      const match = trimmed.match(regex);
      return match ? match[1] : null;
    }).filter(Boolean);
    return ids.length > 0 ? Array.from(new Set(ids)).join(',') : null;
  };


  const [currentCommentPage, setCurrentCommentPage] = useState(1); // 💬 コメント用ページネーション
  const [isEditingCategory, setIsEditingCategory] = useState(false);
  const [isEditingTags, setIsEditingTags] = useState(false);
  const [tagEditValue, setTagEditValue] = useState('');
  const isVotingProcessingRef = useRef(false); // 🛡️ 投票中の連打ガード
  const isInitialMountRef = useRef(true); // 🚀 初回マウント時の一度きりガード
  const currentViewRef = useRef((typeof window !== 'undefined' && (new URLSearchParams(window.location.search).has('id') || new URLSearchParams(window.location.search).has('s') || window.location.pathname.startsWith('/s/'))) ? 'details' : 'list'); // 🧭 現在のビューを追跡（非同期上書き防止）
  const detailRequestIdRef = useRef(0); // 🏷️ 詳細フェッチのリクエストID（古いレスポンスを無効化）
  const surveyFetchRequestIdRef = useRef(0); // 📋 一覧フェッチのリクエストID（古いレスポンスの競合上書き防止）
  const lastPopStateTimeRef = useRef(0); // 🛡️ popstate直後の誤爆クリック防止用タイムスタンプ

  // 📡 リアルタイム人数
  const [globalOnlineCount, setGlobalOnlineCount] = useState(1);
  const addExpRef = useRef(null);
  const addTicketsRef = useRef(null);
  const manualUpdatesRef = useRef({}); // 🛡️ { [surveyId]: timestamp } アンケートごとの更新ガード
  const [surveyOnlineCount, setSurveyOnlineCount] = useState(2);

  const isFirstMountForPageReset = useRef(true);
  useEffect(() => {
    if (isFirstMountForPageReset.current) {
      isFirstMountForPageReset.current = false;
      return;
    }
    setCurrentPage(1);
  }, [sortMode, searchQuery, filterCategory, filterTag, popularMode, activeTab]);

  useEffect(() => {
    localStorage.setItem('minna_no_vote_watched', JSON.stringify(watchedIds));
  }, [watchedIds]);

  // 💡 以前のカノニカルURLの設定ロジックは下の統合された箇所へ移動しました。
  // 🔗 タブとページネーションを URL に同期する魔法
  useEffect(() => {
    if (view === 'list') {
      const url = new URL(window.location.href);
      const params = url.searchParams;
      let changed = false;

      if (sortMode !== 'latest') {
        if (params.get('tab') !== sortMode) {
          params.set('tab', sortMode);
          changed = true;
        }
      } else if (params.has('tab')) {
        params.delete('tab');
        changed = true;
      }

      if (currentPage !== 1) {
        if (params.get('page') !== String(currentPage)) {
          params.set('page', currentPage);
          changed = true;
        }
      } else if (params.has('page')) {
        params.delete('page');
        changed = true;
      }

      if (changed) {
        const safeHash = url.hash.includes('access_token') ? '' : url.hash;
        window.history.replaceState(window.history.state, '', url.pathname + url.search + safeHash);
      }
    }
  }, [sortMode, currentPage, view]);



  useEffect(() => {
    localStorage.setItem('view_mode', viewMode);
  }, [viewMode]);

  // ▼ページネーションUIコンポーネント (メモ化してパフォーマンス向上らび！✨)
  const Pagination = useCallback(({ current, total, onPageChange }) => {
    if (total <= 1) return null;
    const pages = [];
    for (let i = 1; i <= total; i++) {
      if (i === 1 || i === total || (i >= current - 2 && i <= current + 2)) {
        pages.push(i);
      } else if (pages[pages.length - 1] !== '...') {
        pages.push('...');
      }
    }
    return (
      <nav className="pagination-container" aria-label="ページ選択" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginTop: '32px', marginBottom: '16px', width: '100%' }}>
        <button
          onClick={() => { onPageChange(Math.max(1, current - 1)); }}
          disabled={current === 1}
          aria-label="前のページへ"
          style={{ background: 'none', border: 'none', cursor: current === 1 ? 'default' : 'pointer', color: current === 1 ? '#cbd5e1' : '#475569', fontSize: '1.2rem', padding: '4px 8px' }}
        >
          &lt;
        </button>
        {pages.map((p, i) => (
          <button
            key={i}
            onClick={() => { if (p !== '...') { onPageChange(p); } }}
            disabled={p === '...'}
            aria-label={p === '...' ? undefined : `${p}ページ目`}
            aria-current={p === current ? 'page' : undefined}
            style={{ background: p === current ? '#8b5cf6' : 'none', color: p === current ? '#fff' : (p === '...' ? '#94a3b8' : '#475569'), border: 'none', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: p === '...' ? 'default' : 'pointer', fontWeight: p === current ? 'bold' : 'normal', fontSize: '1rem', transition: 'all 0.2s', boxShadow: p === current ? '0 2px 4px rgba(139,92,246,0.3)' : 'none' }}
          >
            {p}
          </button>
        ))}
        <button
          onClick={() => { onPageChange(Math.min(total, current + 1)); }}
          disabled={current === total}
          aria-label="次のページへ"
          style={{ background: 'none', border: 'none', cursor: current === total ? 'default' : 'pointer', color: current === total ? '#cbd5e1' : '#475569', fontSize: '1.2rem', padding: '4px 8px' }}
        >
          &gt;
        </button>
      </nav>
    );
  }, []);

  // 📝 モーダル管理の状態
  const [showingTerms, setShowingTerms] = useState(false);
  const [showingPrivacy, setShowingPrivacy] = useState(false);
  const [showingContact, setShowingContact] = useState(false);
  const [showingAbout, setShowingAbout] = useState(false);
  const [contactType, setContactType] = useState('削除依頼');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [isSendingInquiry, setIsSendingInquiry] = useState(false);

  // 🏆 レベル＆経験値（EXP）システム
  const [userExp, setUserExp] = useState(0);
  const [gachaTickets, setGachaTickets] = useState(0);
  const [equipment, setEquipment] = useState(() => {
    try {
      const saved = localStorage.getItem('min_ake_equipment');
      if (!saved) return { weapon: null, armor: null, accessory: null, partner: null };
      const parsed = JSON.parse(saved);
      return {
        weapon: parsed.weapon || null,
        armor: parsed.armor || null,
        accessory: parsed.accessory || null,
        partner: parsed.partner || null,
      };
    } catch {
      return { weapon: null, armor: null, accessory: null, partner: null };
    }
  });

  const [inventory, setInventory] = useState(() => {
    try {
      const saved = localStorage.getItem('min_ake_inventory');
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [acquiredItems, setAcquiredItems] = useState(() => {
    try {
      const saved = localStorage.getItem('min_ake_acquired_items');
      return Array.isArray(saved ? JSON.parse(saved) : []) ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [encounteredEnemies, setEncounteredEnemies] = useState(() => {
    try {
      const saved = localStorage.getItem('min_ake_encountered_enemies');
      return Array.isArray(saved ? JSON.parse(saved) : []) ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const isAuthLoaded = useRef(false);
  const isSyncingFromCloudRef = useRef(false);
  const listScrollRef = useRef(0); // 記事を開く直前の一覧のスクロール位置

  // 🪶 クラウド保存用スリム化（JWTサイズ肥大化・400 Bad Request防止）
  const toSlimInventory = (items) => {
    if (!Array.isArray(items)) return [];
    return items.map(item => {
      const slim = { id: item.id };
      if (item.locked) slim.locked = true;
      return slim;
    });
  };

  const toSlimEquipment = (equip) => {
    if (!equip || typeof equip !== 'object') return {};
    const slim = {};
    ['weapon', 'armor', 'accessory', 'partner'].forEach(slot => {
      slim[slot] = equip[slot] && equip[slot].id ? { id: equip[slot].id } : null;
    });
    return slim;
  };

  useEffect(() => {
    localStorage.setItem('min_ake_equipment', JSON.stringify(equipment));
    if (user && isAuthLoaded.current && !isSyncingFromCloudRef.current) {
      supabase.auth.updateUser({ data: { custom_equipment: toSlimEquipment(equipment) } });
    }
  }, [equipment]);

  useEffect(() => {
    localStorage.setItem('min_ake_acquired_items', JSON.stringify(acquiredItems));
    if (user && isAuthLoaded.current && !isSyncingFromCloudRef.current) {
      supabase.auth.updateUser({ data: { custom_acquired_items: acquiredItems } });
    }
  }, [acquiredItems]);

  useEffect(() => {
    localStorage.setItem('min_ake_encountered_enemies', JSON.stringify(encounteredEnemies));
    if (user && isAuthLoaded.current && !isSyncingFromCloudRef.current) {
      supabase.auth.updateUser({ data: { custom_encountered_enemies: encounteredEnemies } });
    }
  }, [encounteredEnemies]);

  // 起動時にインベントリと装備のアイテムを図鑑に自動登録する
  useEffect(() => {
    setAcquiredItems(prev => {
      const currentIds = new Set(Array.isArray(prev) ? prev : []);
      let isAdded = false;

      // 装備品の登録
      if (equipment && typeof equipment === 'object') {
        Object.values(equipment).forEach(item => {
          if (item && item.id) {
            const baseId = typeof item.id === 'string' ? item.id.split('_')[0] : item.id;
            if (!currentIds.has(baseId)) {
              currentIds.add(baseId);
              isAdded = true;
            }
          }
        });
      }

      // インベントリの登録
      if (Array.isArray(inventory)) {
        inventory.forEach(item => {
          if (item && item.id) {
            const baseId = typeof item.id === 'string' ? item.id.split('_')[0] : item.id;
            if (!currentIds.has(baseId)) {
              currentIds.add(baseId);
              isAdded = true;
            }
          }
        });
      }

      return isAdded ? Array.from(currentIds) : prev;
    });
  }, [equipment, inventory]);

  useEffect(() => {
    localStorage.setItem('min_ake_inventory', JSON.stringify(inventory));
    if (user && isAuthLoaded.current && !isSyncingFromCloudRef.current) {
      supabase.auth.updateUser({ data: { custom_inventory: toSlimInventory(inventory) } });
    }
  }, [inventory]);

  // 🗡️ 装備・インベントリがある利用者の場合のみ、初期描画後にアイテムマスターデータを裏で最新補正する
  useEffect(() => {
    const hasEquip = Boolean(equipment?.weapon || equipment?.armor || equipment?.accessory || equipment?.partner);
    const hasInv = Array.isArray(inventory) && inventory.length > 0;
    if (!hasEquip && !hasInv) return;

    const timer = setTimeout(async () => {
      try {
        const { syncItemWithMaster } = await import('./items');
        const wasSyncing = isSyncingFromCloudRef.current;
        isSyncingFromCloudRef.current = true;
        try {
          setEquipment(prev => ({
            weapon: prev?.weapon ? syncItemWithMaster(prev.weapon) : null,
            armor: prev?.armor ? syncItemWithMaster(prev.armor) : null,
            accessory: prev?.accessory ? syncItemWithMaster(prev.accessory) : null,
            partner: prev?.partner ? syncItemWithMaster(prev.partner) : null,
          }));
          setInventory(prev => (Array.isArray(prev) ? prev.map(syncItemWithMaster) : []));
        } finally {
          setTimeout(() => {
            if (!wasSyncing) isSyncingFromCloudRef.current = false;
          }, 0);
        }
      } catch {
        // ignore
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  const hasProcessedLoginBonus = useRef(false);
  const lastTicketUpdateRef = useRef(0);

  useEffect(() => {
    const handleAuthExp = async (currentUser) => {
      isSyncingFromCloudRef.current = true;
      try {
      setUser(currentUser);
      const localExp = parseInt(localStorage.getItem('min_ake_exp') || '0', 10);
      const localTickets = parseInt(localStorage.getItem('min_ake_tickets') || '0', 10);

      const localLastLogin = localStorage.getItem('min_ake_last_login') || '';
      const TICKET_FIX_VER = '20261028_ticket_fix_v2';

      if (currentUser) {
        const dbExp = currentUser.user_metadata?.vote_exp || 0;
        const hasDbTickets = typeof currentUser.user_metadata?.gacha_tickets === 'number';
        const dbTickets = hasDbTickets ? currentUser.user_metadata.gacha_tickets : 0;
        const lastLoginDate = currentUser.user_metadata?.last_login_date || '';
        const dbEquipment = currentUser.user_metadata?.custom_equipment;
        const dbInventory = currentUser.user_metadata?.custom_inventory;
        const dbAcquiredItems = currentUser.user_metadata?.custom_acquired_items;
        const dbEncounteredEnemies = currentUser.user_metadata?.custom_encountered_enemies;

        // JSTでの今日の日付を取得
        const todayStr = new Date().toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' });

        let newTotalExp = Math.max(dbExp, localExp, 0);
        // 🎫 チケットは消費して減ることもあるため、Math.maxで古いローカル値を復活させない！
        // （直近8秒以内にガチャ等で増減した場合はローカル最新値を優先し、通常時はクラウド値を正とする）
        const isRecentTicketChange = (Date.now() - lastTicketUpdateRef.current) < 8000;
        let newTotalTickets = isRecentTicketChange
          ? Math.max(0, localTickets)
          : (hasDbTickets ? Math.max(0, dbTickets) : Math.max(0, localTickets));

        const updates = {};
        let shouldUpdate = false;

        // 🧹 レイド混線や並行通信による上書きで残っていた異常チケット（46枚・52枚など）を確実に10枚へリセット
        if (currentUser.user_metadata?.ticket_fix_ver !== TICKET_FIX_VER && newTotalTickets > 15) {
          newTotalTickets = 10;
          updates.gacha_tickets = 10;
          updates.ticket_fix_ver = TICKET_FIX_VER;
          localStorage.setItem('min_ake_ticket_fix_ver', TICKET_FIX_VER);
          lastTicketUpdateRef.current = Date.now();
          shouldUpdate = true;
        } else if (!hasDbTickets && localTickets > 0) {
          updates.gacha_tickets = newTotalTickets;
          shouldUpdate = true;
        }
        if (localExp > dbExp) {
          updates.vote_exp = localExp;
          shouldUpdate = true;
        }
        localStorage.setItem('min_ake_tickets', String(newTotalTickets));
        localStorage.setItem('min_ake_exp', String(newTotalExp));

        // 🛡️ パトロール回数のアカウント同期（無限周回・ゲスト周回対策）
        const dbPatrolDate = currentUser.user_metadata?.daily_patrol_date || '';
        const dbPatrolCount = dbPatrolDate === todayStr ? (currentUser.user_metadata?.daily_patrol_count || 0) : 0;

        let localPatrolData = {};
        try { localPatrolData = JSON.parse(localStorage.getItem('daily_patrols_v2') || '{}'); } catch (e) { }
        const localPatrolCount = localPatrolData.date === todayStr ? (localPatrolData.count || 0) : 0;

        // クラウドとローカルで大きい方を採用（不正な巻き戻しを完全に防止）
        const syncedPatrolCount = Math.max(dbPatrolCount, localPatrolCount);
        if (syncedPatrolCount > dbPatrolCount || dbPatrolDate !== todayStr) {
          updates.daily_patrol_date = todayStr;
          updates.daily_patrol_count = syncedPatrolCount;
          shouldUpdate = true;
        }
        localStorage.setItem('daily_patrols_v2', JSON.stringify({ date: todayStr, count: syncedPatrolCount }));

        // 🗝️ 地下パトロール挑戦権・最高階数のクラウド同期
        const dbDungeonDate = currentUser.user_metadata?.daily_dungeon_date || '';
        const dbDungeonRemaining = dbDungeonDate === todayStr ? (typeof currentUser.user_metadata?.daily_dungeon_remaining === 'number' ? currentUser.user_metadata.daily_dungeon_remaining : 3) : 3;
        const dbDungeonBest = currentUser.user_metadata?.dungeon_best_floor || 1;

        let localDungeonData = {};
        try { localDungeonData = JSON.parse(localStorage.getItem('daily_dungeon_attempts_v1') || '{}'); } catch (e) { }
        const localDungeonRemaining = localDungeonData.date === todayStr ? (typeof localDungeonData.remaining === 'number' ? localDungeonData.remaining : 3) : 3;
        const localDungeonBest = parseInt(localStorage.getItem('minique_dungeon_best') || '1', 10);

        // 消費が進んでいる方（残り回数が少ない方）を採用して巻き戻しを防止
        const syncedDungeonRemaining = Math.min(dbDungeonRemaining, localDungeonRemaining);
        const syncedDungeonBest = Math.max(dbDungeonBest, localDungeonBest);

        if (syncedDungeonRemaining !== dbDungeonRemaining || dbDungeonDate !== todayStr) {
          updates.daily_dungeon_date = todayStr;
          updates.daily_dungeon_remaining = syncedDungeonRemaining;
          shouldUpdate = true;
        }
        if (syncedDungeonBest > dbDungeonBest) {
          updates.dungeon_best_floor = syncedDungeonBest;
          shouldUpdate = true;
        }

        localStorage.setItem('daily_dungeon_attempts_v1', JSON.stringify({ date: todayStr, remaining: syncedDungeonRemaining }));
        localStorage.setItem('minique_dungeon_best', String(syncedDungeonBest));

        // 🛡️ 装備のクラウド同期
        let localEquip = null;
        try { localEquip = JSON.parse(localStorage.getItem('min_ake_equipment') || '{}'); } catch (e) { }
        const hasLocalEquip = localEquip && (localEquip.weapon || localEquip.armor || localEquip.accessory || localEquip.partner);
        const hasDbEquip = dbEquipment && (dbEquipment.weapon || dbEquipment.armor || dbEquipment.accessory || dbEquipment.partner);
        const hasDbInv = Array.isArray(dbInventory) && dbInventory.length > 0;
        let syncItemWithMaster = null;
        if (hasDbEquip || hasDbInv) {
          ({ syncItemWithMaster } = await import('./items'));
        }

        let finalEquip = localEquip || {};

        if (hasLocalEquip && !hasDbEquip) {
          // PC等でローカルに装備があるがクラウドがまだ空の場合、クラウドへ初バックアップ！
          updates.custom_equipment = toSlimEquipment(localEquip);
          finalEquip = localEquip;
          shouldUpdate = true;
        } else if (hasDbEquip) {
          // ⚠️ ローカルで装備していたアイテムがクラウド側装備と異なっていた場合、
          // 装備から外れたアイテムをカバンへ安全に救出する
          const displacedItems = [];
          if (localEquip && typeof localEquip === 'object') {
            Object.keys(localEquip).forEach(slot => {
              const localItem = localEquip[slot];
              if (localItem && localItem.id && dbEquipment?.[slot]?.id !== localItem.id) {
                displacedItems.push(localItem);
              }
            });
          }

          finalEquip = {
            weapon: syncItemWithMaster(dbEquipment.weapon || localEquip?.weapon || null),
            armor: syncItemWithMaster(dbEquipment.armor || localEquip?.armor || null),
            accessory: syncItemWithMaster(dbEquipment.accessory || localEquip?.accessory || null),
            partner: syncItemWithMaster(dbEquipment.partner || localEquip?.partner || null)
          };
          setEquipment(finalEquip);
          localStorage.setItem('min_ake_equipment', JSON.stringify(finalEquip));
          const slimFinalEquip = toSlimEquipment(finalEquip);
          if (JSON.stringify(slimFinalEquip) !== JSON.stringify(toSlimEquipment(dbEquipment))) {
            updates.custom_equipment = slimFinalEquip;
            shouldUpdate = true;
          }
        }

        // 🎒 インベントリのクラウド同期
        let localInv = [];
        try { localInv = JSON.parse(localStorage.getItem('min_ake_inventory') || '[]'); } catch (e) { }
        const hasLocalInv = Array.isArray(localInv) && localInv.length > 0;

        if (hasLocalInv && !hasDbInv) {
          const activeEquippedIds = new Set(
            Object.values(finalEquip || {})
              .filter(Boolean)
              .map(e => e.id)
              .filter(Boolean)
          );
          const cleanedInv = localInv.filter(it => !activeEquippedIds.has(it.id));
          updates.custom_inventory = toSlimInventory(cleanedInv);
          shouldUpdate = true;
        } else if (hasDbInv) {
          // 端末間で入手したアイテムが消えないよう合成
          const mergedInv = [...dbInventory];
          if (hasLocalInv) {
            localInv.forEach(it => {
              if (it && it.id && !mergedInv.some(m => m.id === it.id)) mergedInv.push(it);
            });
          }
          // ⚠️ 装備枠から外れたアイテムがあれば確実にカバンに追加救出
          if (typeof displacedItems !== 'undefined' && Array.isArray(displacedItems)) {
            displacedItems.forEach(it => {
              if (it && it.id && !mergedInv.some(m => m.id === it.id)) {
                mergedInv.push(it);
              }
            });
          }
          // ⚠️ 現在装備枠にセットされているアイテムそのものはカバンから除外して二重存在を防止
          const activeEquippedIds = new Set(
            Object.values(finalEquip || {})
              .filter(Boolean)
              .map(e => e.id)
              .filter(Boolean)
          );
          const cleanedInv = mergedInv.filter(it => !activeEquippedIds.has(it.id));
          const syncedInv = cleanedInv.map(syncItemWithMaster);
          setInventory(syncedInv);
          localStorage.setItem('min_ake_inventory', JSON.stringify(syncedInv));
          if (syncedInv.length !== dbInventory.length) {
            updates.custom_inventory = toSlimInventory(syncedInv);
            shouldUpdate = true;
          }
        }

        // 📖 図鑑（アイテム）のクラウド同期
        if (Array.isArray(dbAcquiredItems) && dbAcquiredItems.length > 0) {
          setAcquiredItems(prev => {
            const union = Array.from(new Set([...prev, ...dbAcquiredItems]));
            localStorage.setItem('min_ake_acquired_items', JSON.stringify(union));
            return union;
          });
        } else if (acquiredItems.length > 0) {
          updates.custom_acquired_items = acquiredItems;
          shouldUpdate = true;
        }

        // 📖 図鑑（モンスター）のクラウド同期
        if (Array.isArray(dbEncounteredEnemies) && dbEncounteredEnemies.length > 0) {
          setEncounteredEnemies(prev => {
            const union = Array.from(new Set([...prev, ...dbEncounteredEnemies]));
            localStorage.setItem('min_ake_encountered_enemies', JSON.stringify(union));
            return union;
          });
        } else if (encounteredEnemies.length > 0) {
          updates.custom_encountered_enemies = encounteredEnemies;
          shouldUpdate = true;
        }

        // 🎁 1日1回のアクセスボーナス判定！（タイムライン化に伴いalertは非表示にし、裏で安全に付与）
        if (lastLoginDate !== todayStr && !hasProcessedLoginBonus.current) {
          hasProcessedLoginBonus.current = true;
          newTotalExp += 10;
          newTotalTickets += 1; // ログボでガチャチケ1枚
          updates.last_login_date = todayStr;
          updates.vote_exp = newTotalExp;
          updates.gacha_tickets = newTotalTickets;
          lastTicketUpdateRef.current = Date.now();
          shouldUpdate = true;
        }

        localStorage.setItem('min_ake_tickets', String(newTotalTickets));
        localStorage.setItem('min_ake_exp', String(newTotalExp));
        if (currentUser.user_metadata && shouldUpdate) {
          Object.assign(currentUser.user_metadata, updates);
        }

        setUserExp(newTotalExp);
        setGachaTickets(newTotalTickets);
        isAuthLoaded.current = true;

        if (shouldUpdate) {
          supabase.auth.updateUser({ data: updates }).catch(err => {
            console.error('Failed to sync user metadata:', err);
          });
        }
      } else {
        // ▼ ゲスト（未ログイン）ユーザーのボーナス処理 ▼
        const todayStr = new Date().toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' });
        let newTotalExp = localExp;
        let newTotalTickets = localTickets;
        let shouldUpdate = false;

        // 🎁 1日1回のアクセスボーナス判定！（タイムライン化に伴いalertは非表示にし、裏で安全に付与）
        if (localLastLogin !== todayStr && !hasProcessedLoginBonus.current) {
          hasProcessedLoginBonus.current = true;
          newTotalExp += 10;
          newTotalTickets += 1;
          shouldUpdate = true;
        }

        if (shouldUpdate) {
          localStorage.setItem('min_ake_exp', newTotalExp.toString());
          localStorage.setItem('min_ake_tickets', newTotalTickets.toString());
          localStorage.setItem('min_ake_last_login', todayStr);
        }

        setUserExp(newTotalExp);
        setGachaTickets(newTotalTickets);
      }
      } finally {
        setTimeout(() => {
          isSyncingFromCloudRef.current = false;
        }, 0);
      }
    };

    // 🛡️ URLに含まれるOAuthトークン（#access_token）またはコード（?code）、エラーを確実に処理する魔法！
    const handleUrlAuthParams = async () => {
      try {
        const hash = window.location.hash.substring(1);
        const search = window.location.search;
        const hashParams = new URLSearchParams(hash);
        const searchParams = new URLSearchParams(search);

        const errorDesc = hashParams.get('error_description') || searchParams.get('error_description') || hashParams.get('error');
        const accessToken = hashParams.get('access_token');
        const refreshToken = hashParams.get('refresh_token') || '';
        const code = searchParams.get('code');

        // 1. ハッシュに access_token が含まれている場合（Implicit Grant）
        if (accessToken) {
          console.log('🔑 URLハッシュからaccess_tokenを検知！即座にセッションを確立します...');
          // 🚀 巨大なハッシュでブラウザが固まるのを防ぐため、即座にURLハッシュを消去して身軽にする！
          window.history.replaceState({}, document.title, window.location.pathname + window.location.search);

          const { data, error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });

          if (error) {
            console.error('setSession error:', error);
          } else if (data?.session?.user) {
            console.log('🎉 ログインセッション確立成功:', data.session.user.email);
            setUser(data.session.user);
            handleAuthExp(data.session.user);
            return;
          }
        }

        // 2. クエリに PKCE code が含まれている場合
        if (code) {
          console.log('🔑 URLクエリからPKCE codeを検知！コードを交換します...');
          const cleanParams = new URLSearchParams(window.location.search);
          cleanParams.delete('code');
          const cleanSearch = cleanParams.toString() ? `?${cleanParams.toString()}` : '';
          window.history.replaceState({}, document.title, window.location.pathname + cleanSearch);

          // 🛡️ まずSupabaseが自動でセッションを交換したか確認
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            console.log('🎉 自動セッション交換成功:', session.user.email);
            setUser(session.user);
            handleAuthExp(session.user);
            return;
          }

          // まだなら手動で交換
          try {
            const { data, error } = await supabase.auth.exchangeCodeForSession(code);
            if (!error && data?.session?.user) {
              console.log('🎉 PKCEコードからログインセッション確立成功:', data.session.user.email);
              setUser(data.session.user);
              handleAuthExp(data.session.user);
              return;
            }
          } catch (e) {
            console.warn('exchangeCodeForSession handled:', e);
          }
        }

        // 3. エラーパラメータが含まれている場合
        if (errorDesc) {
          console.warn('⚠️ Auth Error in redirect URL detected:', errorDesc);

          // 🛡️ すでにセッションが存在しているか確認
          const { data: { session } } = await supabase.auth.getSession();
          if (session?.user) {
            console.log('🎉 既存セッションが存在するためエラーを無視してログイン維持:', session.user.email);
            handleAuthExp(session.user);
            const cleanUrl = window.location.pathname + (window.location.search.includes('error') ? '' : window.location.search);
            window.history.replaceState({}, document.title, cleanUrl);
            return;
          }

          // 少し待って再確認
          await new Promise(r => setTimeout(r, 300));
          const { data: { session: retrySession } } = await supabase.auth.getSession();
          if (retrySession?.user) {
            console.log('🎉 再確認でセッション検知！ログイン維持:', retrySession.user.email);
            handleAuthExp(retrySession.user);
            const cleanUrl = window.location.pathname + (window.location.search.includes('error') ? '' : window.location.search);
            window.history.replaceState({}, document.title, cleanUrl);
            return;
          }

          // どちらでもセッションが見つからなかった場合のみ、やさしい案内を表示
          const decoded = decodeURIComponent(errorDesc.replace(/\+/g, ' '));
          if (decoded.includes('OAuth state') || decoded.includes('bad_oauth_state')) {
            alert('🐰 通信が一時的に混み合いました。\nお手数ですが、もう一度「Googleでログイン」を押してみてくださいね✨');
          } else {
            alert('⚠️ ログインに失敗しました:\n' + decoded);
          }

          const cleanUrl = window.location.pathname + (window.location.search.includes('error') ? '' : window.location.search);
          window.history.replaceState({}, document.title, cleanUrl);
        }
      } catch (e) {
        console.error('Error handling auth params:', e);
      } finally {
        setIsAuthLoading(false);
      }
    };
    const hadUrlCallback = hasAuthCallbackInUrl();
    handleUrlAuthParams();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // ⚠️ USER_UPDATEDなどの内部更新でhandleAuthExpを呼ぶと、
      // 自身のupdateUser完了通知でローカルの最新Stateが巻き戻ってしまうため、
      // SIGNED_IN（ログイン時）やSIGNED_OUT（ログアウト時）のみ実行する！
      // また、onAuthStateChangeコールバック内で同期的にSupabase APIを呼ぶとロック競合を起こすため setTimeout で次ティックへ逃がす。
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        setTimeout(() => {
          handleAuthExp(session?.user ?? null);
        }, 0);
      }
    });

    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) console.error('getSession error:', error);
      if (session?.user) {
        // 先にローカルセッションのユーザーを即座に反映し、裏で最新メタデータを1回だけ取得
        handleAuthExp(session.user);
      } else if (!error && !hadUrlCallback) {
        handleAuthExp(null);
      }
    }).catch(err => {
      console.error('getSession catch:', err);
    });

    // 🔄 タブ復帰時（スマホ画面を開いた時やタブを切り替えた時）に最新データを自動同期（過度な通信を防ぐため60秒クールダウン付き）
    let lastAuthFocusSyncTs = Date.now();
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        const now = Date.now();
        if (now - lastAuthFocusSyncTs < 60000) return;
        lastAuthFocusSyncTs = now;
        supabase.auth.getUser().then(({ data: { user: latestUser } }) => {
          if (latestUser) handleAuthExp(latestUser);
        }).catch(() => {});
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, []);

  const getLevelInfo = (exp) => {
    // 📊 王道RPGのレベル計算（Lv.255まで拡張！）
    let currentLevel = 1;
    let expNeededForNext = 30; // Lv1 -> Lv2 に必要なEXP
    let currentExpThreshold = 0;
    let nextExpThreshold = 30;

    // 現在のEXPが次の閾値を超えている限りレベルアップ！
    while (exp >= nextExpThreshold && currentLevel < 255) {
      currentLevel++;
      currentExpThreshold = nextExpThreshold;
      // 序盤（Lv1〜30）はサクサク、Lv40以降じっくり育つ重厚なRPGカーブ
      if (currentLevel <= 30) {
        expNeededForNext = currentLevel * 20 + 10;
      } else if (currentLevel <= 40) {
        expNeededForNext = currentLevel * 40 + 50; // おりぴさんの現在地（Lv.39）までは現状維持でレベルダウン完全防止
      } else if (currentLevel <= 70) {
        expNeededForNext = currentLevel * 75 + 100; // Lv.41以降じっくり！1レベルに約3,000〜5,000 EXP
      } else if (currentLevel <= 120) {
        expNeededForNext = currentLevel * 140 + 300; // Lv.71〜120で1レベル約1万〜1.7万 EXP
      } else if (currentLevel <= 200) {
        expNeededForNext = currentLevel * 250 + 500;
      } else {
        expNeededForNext = currentLevel * 500 + 1000;
      }
      nextExpThreshold += expNeededForNext;
    }

    let title = 'ひよっこ広場民 🔰';
    let color = '#78350f'; // デフォルト色
    let textShadow = 'none';

    if (currentLevel >= 255) {
      title = '全知全能のアンケート創世神 🌌👑✨';
      color = '#fbbf24'; // 神々しいゴールド
      textShadow = '0 0 12px rgba(251, 191, 36, 0.9), 0 0 24px rgba(245, 158, 11, 0.6)';
    } else if (currentLevel >= 230) {
      title = '真・アンケートの絶対神 👼⚡';
      color = '#fbbf24';
      textShadow = '0 0 10px rgba(251, 191, 36, 0.8), 0 0 20px rgba(251, 191, 36, 0.4)';
    } else if (currentLevel >= 200) {
      title = '広場の覇王 👑🔥';
      color = '#ef4444';
      textShadow = '0 0 8px rgba(239, 68, 68, 0.6)';
    } else if (currentLevel >= 170) {
      title = '天変地異の観測者 🌌';
      color = '#8b5cf6';
      textShadow = '0 0 8px rgba(139, 92, 246, 0.5)';
    } else if (currentLevel >= 140) {
      title = '深淵を征する者 🕳️⚔️';
      color = '#6366f1';
      textShadow = '0 0 6px rgba(99, 102, 241, 0.5)';
    } else if (currentLevel >= 120) {
      title = '百戦錬磨の調査兵 🎖️';
      color = '#0ea5e9';
    } else if (currentLevel >= 100) {
      title = 'アンケートの神 👼✨';
      color = '#f59e0b';
      textShadow = '0 0 8px rgba(245, 158, 11, 0.6)';
    } else if (currentLevel >= 90) {
      title = '伝説の広場民 👑';
      color = '#f59e0b';
    } else if (currentLevel >= 80) {
      title = '英雄広場民 🦸‍♂️';
      color = '#ef4444'; // 赤
      textShadow = '0 0 6px rgba(239, 68, 68, 0.5)';
    } else if (currentLevel >= 70) {
      title = '広場の守護者 🛡️';
      color = '#3b82f6'; // 青
      textShadow = '0 0 6px rgba(59, 130, 246, 0.5)';
    } else if (currentLevel >= 60) {
      title = '広場の達人 🥋';
      color = '#8b5cf6'; // 紫
    } else if (currentLevel >= 50) {
      title = '歴戦の勇者 ⚔️';
      color = '#10b981'; // 緑
    } else if (currentLevel >= 40) {
      title = '熟練の広場民 🏅';
      color = '#b45309';
    } else if (currentLevel >= 30) {
      title = '一人前の広場民 🌟';
      color = '#d97706';
    } else if (currentLevel >= 20) {
      title = '駆け出しの冒険者 🎒';
      color = '#92400e';
    } else if (currentLevel >= 10) {
      title = '見習い広場民 🐥';
      color = '#78350f';
    }

    return {
      level: currentLevel,
      title: title,
      color: color,
      textShadow: textShadow,
      next: currentLevel >= 255 ? null : nextExpThreshold
    };
  };

  const levelInfo = getLevelInfo(userExp);

  const [rewardPopups, setRewardPopups] = useState([]);

  // タイムラインやステータスで確認できるため、画面中央のポップアップは非表示に設定
  const showRewardPopup = (text, color = '#10b981') => {
    // ポップアップを表示させない
    return;
  };

  const addExp = async (amount) => {
    showRewardPopup(`✨ + ${amount} EXP !!`, '#10b981');
    setUserExp(prev => {
      // 🛡️ 初期値0での誤爆上書きを完全防止（クラウドの現在値と比較して大きい方を基準にする）
      const dbExp = user?.user_metadata?.vote_exp || 0;
      const baseExp = isAuthLoaded.current ? prev : Math.max(prev, dbExp);
      const oldLevel = getLevelInfo(baseExp).level;
      const newExp = baseExp + amount;
      const newLevel = getLevelInfo(newExp).level;
      if (newLevel > oldLevel) {
        const diff = newLevel - oldLevel;
        setTimeout(() => {
          showRewardPopup(`🎉 LEVEL UP! Lv.${oldLevel} → Lv.${newLevel}`, '#f59e0b');
        }, 500);
        setTimeout(() => {
          showRewardPopup(`💪 HP+${diff * 10} / ATK+${diff * 5} / DEF+${diff * 2} UP!`, '#3b82f6');
        }, 1000);
      }
      if (user) {
        // 🛡️ クラウドの現在のEXPより小さく巻き戻るような上書きは絶対にブロック！
        const safeExp = Math.max(newExp, dbExp);
        supabase.auth.updateUser({ data: { vote_exp: safeExp } });
      } else {
        localStorage.setItem('min_ake_exp', String(newExp));
      }
      return newExp;
    });
  };

  const addTickets = async (amount) => {
    if (amount > 0) showRewardPopup(`🎫 + ${amount} チケット !!`, '#f59e0b');
    lastTicketUpdateRef.current = Date.now();
    setGachaTickets(prev => {
      // 🛡️ チケット消費(amount < 0)の際に、古いキャッシュ値で巻き戻らないよう prev を直接加減算
      const newTickets = Math.max(0, prev + amount);
      localStorage.setItem('min_ake_tickets', String(newTickets));
      if (user) {
        if (user.user_metadata) {
          user.user_metadata.gacha_tickets = newTickets;
        }
        supabase.auth.updateUser({ data: { gacha_tickets: newTickets } });
      }
      return newTickets;
    });
  };

  addExpRef.current = addExp;
  addTicketsRef.current = addTickets;

  useEffect(() => {
    window.addTicketsGlobal = addTickets;
    return () => {
      delete window.addTicketsGlobal;
    };
  }, [user]);

  const grantActionExp = (actionType, surveyId) => {
    if (!user) return; // ログイン中のみ
    const todayStr = new Date().toLocaleDateString('ja-JP', { timeZone: 'Asia/Tokyo' });
    const dailyActionsStr = localStorage.getItem('daily_actions_v2') || '{}';
    let dailyActions;
    try { dailyActions = JSON.parse(dailyActionsStr); } catch { dailyActions = {}; }

    if (dailyActions.date !== todayStr) {
      dailyActions = { date: todayStr, viewed: [], voted: [] };
    }

    if (actionType === 'view') {
      // 記事を開くだけのEXP付与は廃止（みんクエを遊ばない人の邪魔になるため）
      return;
    } else if (actionType === 'vote') {
      if (!dailyActions.voted.includes(surveyId) && dailyActions.voted.length < 3) {
        dailyActions.voted.push(surveyId);
        localStorage.setItem('daily_actions_v2', JSON.stringify(dailyActions));

        // 投票ボーナス：EXPとガチャチケを付与
        addExp(3);
        addTickets(1);
      }
    }
  };

  // 📡 広場全体のリアルタイム人数追跡（初期表示の一覧通信を邪魔しないよう1.5秒遅らせて開始）
  useEffect(() => {
    let cancelled = false;
    let channel = null;

    const timer = setTimeout(() => {
      if (cancelled) return;
      const clientId = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : Math.random().toString(36).substring(2);

      channel = supabase.channel('global-presence', {
        config: { presence: { key: clientId } }
      });

      channel
        .on('presence', { event: 'sync' }, () => {
          const state = channel.presenceState();
          const count = Object.keys(state).length;
          // 🌸 リアルな接続人数をそのまま表示する
          setGlobalOnlineCount(count > 0 ? count : 1);
        })
        .subscribe(async (status) => {
          if (status === 'SUBSCRIBED' && !cancelled) {
            await channel.track({ online_at: new Date().toISOString() });
          }
        });
    }, 1500);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      if (channel) channel.unsubscribe();
    };
  }, []);

  // 📊 サイト全体の総投票数を取得・同期する魔法（一覧スナップショットで取得済みなら初回の重複取得をスキップし、定期更新も5分間隔にしてDB負荷を抑える）
  useEffect(() => {
    const fetchTotalVotes = async () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      const { data, error } = await supabase.rpc('get_total_votes');
      if (!error && data !== null && data !== undefined) {
        const num = Number(data) || 0;
        setTotalVotes(num);
        try { localStorage.setItem('min_ake_cached_total_votes_v1', String(num)); } catch {}
      } else if (error) {
        console.warn('⚠️ get_total_votes error:', error.message);
      }
    };

    const initTimer = setTimeout(() => {
      if (!hydratedTotalVotesFromEdgeRef.current) fetchTotalVotes();
    }, 2500);
    const pollTimer = setInterval(fetchTotalVotes, 5 * 60 * 1000);

    return () => {
      clearTimeout(initTimer);
      clearInterval(pollTimer);
    };
  }, []);

  // 💬 詳細画面のデータ取得＆リアルタイム購読ロジック
  useEffect(() => {
    if (view === 'details' && currentSurvey?.id) {
      let cancelled = false;
      let activePresenceChannel;
      let detailPollTimer = null;
      let detailVisibilityHandler = null;
      let lastDetailPollTs = Date.now();
      const targetSurveyId = currentSurvey.id;
      const sId = String(targetSurveyId);

      const loadOptionsOnly = async () => {
        const { options: cleanOpts, error: optError } = await fetchOptionsWithRetry(targetSurveyId);
        if (cancelled || currentSurveyIdRef.current !== sId) return;

        const lastUpdate = manualUpdatesRef.current[sId];
        const isRecentManualVote = Boolean(lastUpdate && Date.now() - lastUpdate < 15000);

        if (optError || !cleanOpts) {
          console.error("❌ initDetailView: Error fetching options:", optError);
          setOptions(prev => {
            if (prev.length === 0) setOptionsLoadError(true);
            return prev;
          });
          return;
        }

        if (isRecentManualVote) {
          console.log("🛡️ initDetailView: Guarding options against stale DB data for survey:", sId);
        } else {
          console.log("✅ initDetailView: Fetched options count:", cleanOpts.length);
          setOptions(cleanOpts);
          setOptionsLoadError(false);
        }

        let voted = localStorage.getItem(`voted_survey_${targetSurveyId}`);
        if (voted && !isRecentManualVote && cleanOpts.length > 0 && !cleanOpts.some(o => String(o.id) === String(voted))) {
          localStorage.removeItem(`voted_survey_${targetSurveyId}`);
          voted = null;
          setWatchedIds(prev => {
            const next = prev.filter(id => String(id) !== sId);
            localStorage.setItem('watched_surveys', JSON.stringify(next));
            return next;
          });
        }
        console.log("🗳️ initDetailView: Voted status:", voted);
        setVotedOption(voted);
      };

      const loadCommentsOnly = async () => {
        const { data: commData, error: commError } = await supabase
          .from('comments')
          .select('*')
          .eq('survey_id', targetSurveyId)
          .order('created_at', { ascending: true })
          .limit(100);
        if (cancelled || currentSurveyIdRef.current !== sId) return;
        if (!commError && Array.isArray(commData)) {
          setComments(prev => {
            // 投稿中（一時ID）の自分のコメントは消さずに残す
            const pending = (prev || []).filter(c => typeof c?.id === 'string' && c.id.startsWith('temp'));
            if (pending.length === 0) return commData;
            return [...commData, ...pending.filter(p => !commData.some(c => c.content === p.content && c.user_name === p.user_name))];
          });
        }
        else if (commError) console.error("❌ initDetailView: Error fetching comments:", commError);
      };

      const initDetailView = async () => {
        console.log("🔄 initDetailView: Fetching details for survey:", targetSurveyId);

        // 1. オプションとコメントを並列取得
        await Promise.allSettled([loadOptionsOnly(), loadCommentsOnly()]);
        if (cancelled || currentSurveyIdRef.current !== sId) return;

        // 2. 🛡️ Supabase Disk IO 節約のため、postgres_changes の常時監視は廃止。
        //    自分の投票・コメントはその場で反映し、他の人の分は画面を見ているあいだだぁ30秒おきに軽く確認する
        const pollDetail = () => {
          if (cancelled || currentSurveyIdRef.current !== sId) return;
          if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
          lastDetailPollTs = Date.now();
          loadOptionsOnly();
          loadCommentsOnly();
        };
        detailPollTimer = setInterval(pollDetail, 30 * 1000);
        detailVisibilityHandler = () => {
          if (document.visibilityState === 'visible' && Date.now() - lastDetailPollTs > 30 * 1000) {
            pollDetail();
          }
        };
        document.addEventListener('visibilitychange', detailVisibilityHandler);
        window.__MINAKE_RELOAD_COMMENTS__ = (surveyId) => {
          if (String(surveyId) === sId) loadCommentsOnly();
        };

        // 4. リアルタイム視聴人数（Presence）
        const clientId = window.crypto && window.crypto.randomUUID ? window.crypto.randomUUID() : Math.random().toString(36).substring(2);
        activePresenceChannel = supabase.channel(`survey-presence-${targetSurveyId}`, {
          config: { presence: { key: clientId } }
        });

        activePresenceChannel
          .on('presence', { event: 'sync' }, () => {
            const state = activePresenceChannel.presenceState();
            const count = Object.keys(state).length;
            setSurveyOnlineCount(count > 0 ? count : 1);
          })
          .subscribe(async (status) => {
            if (status === 'SUBSCRIBED' && !cancelled) {
              await activePresenceChannel.track({ online_at: new Date().toISOString() });
            }
          });
      };

      initDetailView();

      return () => {
        cancelled = true;
        if (detailPollTimer) clearInterval(detailPollTimer);
        if (detailVisibilityHandler) document.removeEventListener('visibilitychange', detailVisibilityHandler);
        if (window.__MINAKE_RELOAD_COMMENTS__) window.__MINAKE_RELOAD_COMMENTS__ = null;
        if (activePresenceChannel) supabase.removeChannel(activePresenceChannel);
      };
    } else {
      setComments([]);
      setCurrentCommentPage(1);
      setSurveyOnlineCount(1);
    }
  }, [view, currentSurvey?.id]);

  // 🔮 簡易トリップ生成ファンクション
  const generateTrip = (nameWithPass) => {
    if (!nameWithPass.includes('#')) return nameWithPass;
    const parts = nameWithPass.split('#');
    const name = parts[0];
    const pass = parts.slice(1).join('#');
    if (!pass) return name;

    // 堅牢な簡易ハッシュ（btoaは日本語に弱いため、数値演算ベースに変更）
    let h = 0;
    for (let i = 0; i < pass.length; i++) {
      h = ((h << 5) - h) + pass.charCodeAt(i);
      h |= 0; // 32bit 整数に固定
    }
    const hash = Math.abs(h).toString(36).substring(0, 10).toUpperCase();
    return `${name} ◆${hash}`;
  };

  const renderCommentContent = (content) => {
    if (!content) return null;
    // 第3弾：Markdownリンク [text](url) に対応！
    const parts = content.split(/(\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|https?:\/\/[^\s]+|>>\d+)/g);

    // splitに正規表現のキャプチャグループが含まれる場合、マッチした部分も配列に入るため
    // インデックスを調整しながらレンダリングするらび。
    const elements = [];
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      if (!part) continue;

      // [text](url) 形式のマッチ後、i+1, i+2 にキャプチャグループが入るのでスキップ
      const mdMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
      if (mdMatch) {
        elements.push(
          <span key={i} className="comment-url-link" style={{ color: '#0066cc', wordBreak: 'break-all' }}>
            {mdMatch[1]} ({mdMatch[2]})
          </span>
        );
        i += 2; // キャプチャグループ分をスキップ
        continue;
      }

      if (part.startsWith('>>') && /^>>\d+$/.test(part)) {
        elements.push(<span key={i} className="comment-anchor-link">{part}</span>);
        continue;
      }

      if (/^https?:\/\/\S+$/.test(part)) {
        const cleanUrl = part.trim();
        elements.push(
          <span key={i} className="comment-url-link" style={{ color: '#0066cc', wordBreak: 'break-all' }}>
            {cleanUrl}
          </span>
        );
        continue;
      }

      // キャプチャグループとして入ってきただけの文字列を除外（親に含まれているため）
      // [text](url) の一部である場合は mdMatch で処理済み
      if (parts[i - 1]?.startsWith('[') && parts[i - 1]?.endsWith(')') && (part === parts[i - 1].match(/\[([^\]]+)\]/)?.[1] || part === parts[i - 1].match(/\(([^)]+)\)/)?.[1])) {
        continue;
      }

      elements.push(part);
    }
    return elements;
  };

  // 🛡️ レートリミット（連投制限）チェック
  const checkRateLimit = () => {
    if (isAdmin) return true; // 管理者は無制限！🛡️✨
    const lastSub = parseInt(localStorage.getItem('last_submission_time') || '0', 10);
    const now = Date.now();
    if (now - lastSub < SUBMISSION_COOLDOWN_MS) {
      const waitSec = Math.ceil((SUBMISSION_COOLDOWN_MS - (now - lastSub)) / 1000);
      alert(`🏃 ちょっと急ぎすぎかも！あと ${waitSec} 秒待ってね🐰🥕`);
      return false;
    }
    return true;
  };

  const updateRateLimit = () => {
    localStorage.setItem('last_submission_time', Date.now().toString());
  };

  async function handlePostComment() {
    if (!commentContent.trim()) return;
    if (!checkRateLimit()) return; // 🛡️ 連投チェック
    setIsPostingComment(true);

    try {
      // 未入力時は常に「名無しの広場民」にする
      const nameToUse = commentName.trim() || '名無しの広場民';
      const finalName = generateTrip(nameToUse);

      // 編集・削除用のランダムな鍵を生成
      const editKey = Math.random().toString(36).substring(2);

      // ID生成用のクライアント指紋（日替わりID用）
      let clientFp = localStorage.getItem('client_fp');
      if (!clientFp) {
        clientFp = Math.random().toString(36).substring(2) + Date.now().toString(36);
        localStorage.setItem('client_fp', clientFp);
      }

      // 🏎️ UIを先に更新（楽観的UI更新）
      const tempId = 'temp-' + Date.now();
      const optimisticComment = {
        id: tempId,
        survey_id: currentSurvey.id,
        user_name: finalName,
        content: commentContent,
        user_id: user?.id || null,
        edit_key: editKey,
        avatar_url: clientFp,
        created_at: new Date().toISOString(),
        reactions: {}
      };

      setComments(prev => [...prev, optimisticComment]);
      setCommentContent('');
      setCommentName('');
      updateRateLimit();

      // 📊 GA4 キーイベント: コメント投稿
      if (window.gtag) {
        window.gtag('event', 'post_comment', {
          'survey_id': currentSurvey.id,
          'survey_title': currentSurvey.title
        });
      }

      // アンケート本体のコメント数も更新
      const updatedSurvey = { ...currentSurvey, comment_count: (currentSurvey.comment_count || 0) + 1 };
      setCurrentSurvey(updatedSurvey);
      setSurveys(prev => prev.map(s => s.id === currentSurvey.id ? updatedSurvey : s));

      // 🆙 DBへ反映（非同期でOKらび！）
      supabase.from('comments').insert([{
        survey_id: currentSurvey.id,
        user_name: finalName,
        content: commentContent,
        user_id: user?.id || null,
        edit_key: editKey,
        avatar_url: clientFp
      }]).select().then(({ data, error }) => {
        if (!error && data) {
          // 成功したら本物のIDに書き換える（編集・削除のため）
          setComments(prev => prev.map(c => c.id === tempId ? data[0] : c));

          const updatedKeys = { ...myCommentKeys };
          updatedKeys[data[0].id] = editKey;
          localStorage.setItem('my_comment_keys', JSON.stringify(updatedKeys));
          setMyCommentKeys(updatedKeys);
        } else if (error) {
          console.error("Comment Insert Error:", error);
          // 失敗したらロールバックする親切設計らび
          setComments(prev => prev.filter(c => c.id !== tempId));
        }
      });

      // 🪄 ラビの降臨チェック
      triggerLabiDescent(commentContent, finalName, isAdmin, comments.length + 1);
    } finally {
      setIsPostingComment(false);
    }
  }

  // 🪄 らびの降臨（自動返信）トリガー
  const triggerLabiDescent = async (userComment, userName, isAdminComment, resNum) => {
    // 条件1: らびのアンケートかどうか (タイトルかタグに「らび」)
    const titleMatch = currentSurvey?.title?.includes('らび') || currentSurvey?.title?.includes('ラビ');
    let tagMatch = false;
    if (Array.isArray(currentSurvey?.tags)) {
      tagMatch = currentSurvey.tags.includes('らび') || currentSurvey.tags.includes('ラビ');
    } else if (typeof currentSurvey?.tags === 'string') {
      tagMatch = currentSurvey.tags.includes('らび') || currentSurvey.tags.includes('ラビ');
    }
    const isLabiSurvey = titleMatch || tagMatch || currentSurvey?.category === 'らび';

    if (!isLabiSurvey) return;

    // 条件2: キーワードブースト (100%) または 確率 (30%)
    const textToSearch = userComment.toLowerCase();
    const keywords = ['ニンジン', 'にんじん', 'carrot', '🥕', 'らび', 'ラビ', 'うさぎ', 'ウサギ'];
    const hasKeyword = keywords.some(k => textToSearch.includes(k));
    const shouldDescend = hasKeyword || Math.random() < 0.3;

    if (!shouldDescend) return;

    // ⏳ 3〜5秒の溜めを作る
    const delay = 3000 + Math.random() * 2000;
    console.log(`🐰 Labi is planning to descend in ${Math.round(delay)}ms...`);

    setTimeout(async () => {
      try {
        let responseList = LABI_RESPONSES.default;
        if (hasKeyword) responseList = LABI_RESPONSES.keywords;
        if (isAdminComment) responseList = LABI_RESPONSES.admin;

        let reply = responseList[Math.floor(Math.random() * responseList.length)];
        if (resNum) {
          reply = `>>${resNum}\n${reply}`;
        }

        const { error } = await supabase.from('comments').insert([{
          survey_id: currentSurvey.id,
          user_name: "らびたん🐰",
          content: reply,
          user_id: null,
          edit_key: "labi_bot"
        }]);

        if (error) {
          console.error("🐰 Labi Descent Failed:", error.message);
        } else {
          console.log("🐰 Labi descended successfully!");
          if (typeof window !== 'undefined' && typeof window.__MINAKE_RELOAD_COMMENTS__ === 'function') {
            window.__MINAKE_RELOAD_COMMENTS__(currentSurvey.id);
          }
        }
      } catch (e) {
        console.error("🐰 Labi Descent Exception:", e);
      }
    }, delay);
  };

  async function handleReaction(commentId, type) {
    const reactionKey = `${commentId}_${type}`;
    const hasReacted = !!myReactions[reactionKey];

    const target = comments.find(c => c.id === commentId);
    if (!target) return;

    const newReactions = { ...target.reactions };
    if (hasReacted) {
      newReactions[type] = Math.max(0, (newReactions[type] || 0) - 1);
    } else {
      newReactions[type] = (newReactions[type] || 0) + 1;
    }

    // 🏎️ UIを先に更新（楽観적UI更新）
    setComments(prev => prev.map(c => c.id === commentId ? { ...c, reactions: newReactions } : c));
    setMyReactions(prev => {
      const next = { ...prev };
      if (hasReacted) delete next[reactionKey];
      else next[reactionKey] = true;
      localStorage.setItem('my_reactions', JSON.stringify(next));
      return next;
    });

    // 🆙 DBへ反映（非同期）
    supabase.from('comments').update({ reactions: newReactions }).eq('id', commentId);
  }

  async function handleDeleteComment(commentId) {
    console.log("🐰 handleDeleteComment triggered for:", commentId, "isActionLoading:", isActionLoading);
    if (isActionLoading) {
      alert("🐰 現在他の処理中です！（isActionLoading = true）");
      return;
    }
    const myKeys = JSON.parse(localStorage.getItem('my_comment_keys') || '{}');
    const key = myKeys[commentId];
    console.log("🐰 myKeys:", myKeys, "key for this comment:", key);
    if (!key && !isAdmin) return alert("🐰 自分のコメントしか消せないよ！");

    setIsActionLoading(true);
    try {
      // 物理削除から「論理削除（上書き）」に変更 🛡️
      let query = supabase
        .from('comments')
        .update({ content: '[[DELETED]]' })
        .eq('id', commentId);

      // 管理者以外はedit_keyで認証する
      if (!isAdmin) {
        query = query.eq('edit_key', key);
      }

      const { data, error } = await query.select();

      if (error || !data || data.length === 0) {
        console.error("Soft delete error:", error || "0 rows updated");
        alert("😿 削除に失敗したよ…（権限がないか、すでに削除されています）");
      } else {
        setComments(prev => prev.map(c => c.id === commentId ? { ...c, content: '[[DELETED]]' } : c));
      }
    } finally {
      setIsActionLoading(false);
    }
  }

  async function startEditComment(comment) {
    const myKeys = JSON.parse(localStorage.getItem('my_comment_keys') || '{}');
    if (!myKeys[comment.id]) return alert("🐰 自分のコメントしか直せないよ！");
    setEditingCommentId(comment.id);
    setEditContent(comment.content);
  }

  async function handleUpdateComment() {
    if (!editContent.trim() || isActionLoading) return;
    const myKeys = JSON.parse(localStorage.getItem('my_comment_keys') || '{}');
    const key = myKeys[editingCommentId];

    setIsActionLoading(true);
    try {
      const { data, error } = await supabase
        .from('comments')
        .update({ content: editContent })
        .eq('id', editingCommentId)
        .eq('edit_key', key)
        .select();

      if (error || !data || data.length === 0) alert("😿 直せなかったみたい…（権限がないか、エラーです）");
      else {
        setEditingCommentId(null);
      }
    } finally {
      setIsActionLoading(false);
    }
  }

  // 🖱️ 検索・ページ以外のフィルタが変わった時は、リストの先頭に戻って見やすくするらび！
  const formatSeoHeadline = (rawTitle) => {
    const clean = String(rawTitle || 'アンケート').replace(/\s+/g, ' ').trim();
    if (clean.length <= 36) return clean;
    const head = clean.slice(0, 39);
    const clauseMatch = head.match(/^(.{14,38}?)(?:[。！？]|──|―|、|\s)/);
    if (clauseMatch && clauseMatch[1]) {
      return clauseMatch[1].trim();
    }
    return clean.slice(0, 30).trim() + '…';
  };

  // 🖱️ ページ遷移時に一番上へ戻る魔法 & 📊 Google Analytics 追跡 & 🔍 SEO 強化魔法 (Meta / JSON-LD)
  useEffect(() => {
    // 🐰 らびのGA & SEO計測魔法（SPA対応・超確実版！）

    // ガード1: 詳細画面なのに対象アンケートがまだ読み込まれていない場合はスキップ
    if (view === 'details' && !currentSurvey) return;

    // 🚀 スクロール復元魔法の強化：リスト画面に戻る時以外は一番上へ
    if (view !== 'list') {
      window.scrollTo(0, 0);
    }

    // 🔍 SEOメタタグとタイトルの更新（undefined対策・堅牢化！）
    const SITE_BASE_URL = 'https://www.minna-no-vote-square.com';
    const pageTitle = (currentSurvey && currentSurvey.title)
      ? `${formatSeoHeadline(currentSurvey.title)}｜みんなの投票・反応｜みんアケ`
      : (view === 'details'
        ? 'アンケート詳細 - みんアケ🐰🥕 | みんなのアンケート広場'
        : (view === 'list'
          ? 'みんアケ🐰🥕 | みんなのアンケート広場 | 匿名で気軽に投票・本音が集まるアンケートコミュニティ'
          : 'アンケート作成 - みんアケ🐰🥕 | みんなのアンケート広場'));

    const metaKeywords = currentSurvey
      ? `${currentSurvey.category || 'アンケート'}, ${Array.isArray(currentSurvey.tags) ? currentSurvey.tags.join(', ') : (currentSurvey.tags || '')}, みんアケ, みんあけ, アンケート, みんなのアンケート, 投票, みんなのアンケート広場`
      : 'みんアケ, みんあけ, アンケート, みんなのアンケート, 投票, 匿名, 掲示板, コミュニティ, 意見共有, トレンド, みんなのアンケート広場, らび';

    const metaDescription = (currentSurvey && currentSurvey.title)
      ? `【${currentSurvey.category || '注目'}】${currentSurvey.title}のアンケート実施中！みんなはどう思ってる？匿名で1タップ投票して、リアルタイムの結果やコメントをチェックしよう！🐰🥕`
      : 'みんなのアンケート広場は、誰でもかんたんに匿名でアンケートを作成・投票できる場所です。日常の疑問や本音を共有して、みんなの意見を楽しく集約しましょう！';

    const currentUrl = currentSurvey
      ? `${SITE_BASE_URL}/s/${currentSurvey.id}`
      : (view === 'list' ? `${SITE_BASE_URL}/` : `${SITE_BASE_URL}/create`);

    // 動画サムネイルがあればOGP画像にする魔法 📸
    let ogImageUrl = `${SITE_BASE_URL}/ogp-image.png?v=20260315`;
    if (currentSurvey?.image_url) {
      const videoEntries = currentSurvey.image_url.split(',').map(s => s.trim());
      const ytEntry = videoEntries.find(e => e.startsWith('yt:'));
      if (ytEntry) {
        const videoId = ytEntry.substring(3);
        ogImageUrl = `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
      }
    }

    document.title = pageTitle;

    let cleanDesc = metaDescription;
    if (currentSurvey && currentSurvey.description) {
      const raw = currentSurvey.description;
      let text = '';
      if (raw.includes('[[SUMMARY:')) {
        try {
          const match = raw.match(/\[\[SUMMARY:\s*([\s\S]*?)\s*\]\]/);
          if (match && match[1]) {
            const json = JSON.parse(match[1]);
            const parts = [];
            if (json.point1_desc) parts.push(json.point1_desc);
            if (json.point2_desc) parts.push(json.point2_desc);
            if (json.rabi_comment) parts.push(json.rabi_comment);
            text = parts.join(' ').trim();
          }
        } catch (e) {
          text = raw.replace(/\[\[SUMMARY:[\s\S]*?\]\]/g, '').trim();
        }
      } else {
        text = raw;
      }
      text = text
        .replace(/<[^>]*>?/gm, '')
        .replace(/\[.*?\]\(.*?\)/g, '')
        .replace(/https?:\/\/\S+/g, '')
        .replace(/[#*`_~]/g, '')
        .replace(/（出典：.*?）/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (text.length > 115) text = text.substring(0, 110) + '...';
      cleanDesc = text ? `${text} 投票結果やみんなのリアルなコメントを「みんアケ」でチェック！` : metaDescription;
    }

    // ヘルパー: メタタグの更新魔法 🪄
    const updateMeta = (selector, attr, content) => {
      let tag = document.querySelector(selector);
      if (tag) tag.setAttribute(attr, content);
    };

    updateMeta('meta[name="description"]', 'content', cleanDesc);
    updateMeta('meta[name="keywords"]', 'content', metaKeywords);
    updateMeta('meta[property="og:title"]', 'content', pageTitle);
    updateMeta('meta[property="og:description"]', 'content', cleanDesc);
    updateMeta('meta[property="og:url"]', 'content', currentUrl);
    updateMeta('meta[property="og:image"]', 'content', ogImageUrl);
    updateMeta('meta[name="twitter:title"]', 'content', pageTitle);
    updateMeta('meta[name="twitter:description"]', 'content', cleanDesc);
    updateMeta('meta[name="twitter:image"]', 'content', ogImageUrl);


    // 🔗 カノニカルURLの更新
    let canonicalTag = document.querySelector('link[rel="canonical"]');
    if (!canonicalTag) {
      canonicalTag = document.createElement('link');
      canonicalTag.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalTag);
    }
    canonicalTag.setAttribute('href', currentUrl);

    // 🏷️ JSON-LD (構造化データ) の動的注入
    let scriptTag = document.getElementById('json-ld-structured-data');
    if (scriptTag) scriptTag.remove();

    if (currentSurvey && currentSurvey.title) {
      const structuredData = {
        "@context": "https://schema.org",
        "@type": "Question",
        "name": currentSurvey.title,
        "text": `${currentSurvey.title}（カテゴリ：${currentSurvey.category || '総合'}）`,
        "answerCount": currentSurvey.total_votes || 0,
        "dateCreated": currentSurvey.created_at,
        "author": { "@type": "Person", "name": "匿名ユーザー" },
        "suggestedAnswer": options.map(opt => ({
          "@type": "Answer",
          "text": opt.name,
          "upvoteCount": opt.votes || 0
        }))
      };
      scriptTag = document.createElement('script');
      scriptTag.id = 'json-ld-structured-data';
      scriptTag.type = 'application/ld+json';
      scriptTag.text = JSON.stringify(structuredData);
      document.head.appendChild(scriptTag);
    } else if (view === 'list' && surveys.length > 0) {
      // 🏘️ トップページ用の構造化データ (ItemList)
      const listData = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": "最新のアンケート一覧",
        "description": "みんなのアンケート広場で現在実施中の人気アンケート一覧です。",
        "itemListElement": surveys.slice(0, 10).map((sv, index) => ({
          "@type": "ListItem",
          "position": index + 1,
          "url": `${SITE_BASE_URL}/s/${sv.id}`,
          "name": sv.title || 'アンケート'
        }))
      };
      scriptTag = document.createElement('script');
      scriptTag.id = 'json-ld-structured-data';
      scriptTag.type = 'application/ld+json';
      scriptTag.text = JSON.stringify(listData);
      document.head.appendChild(scriptTag);
    }

    if (window.gtag) {
      const virtualPath = currentSurvey
        ? `/s/${currentSurvey.id}`
        : (view === 'list' ? '/' : '/create');

      window.gtag('event', 'page_view', {
        page_title: pageTitle || 'みんなのアンケート広場',
        page_location: window.location.href,
        page_path: virtualPath
      });
    }
  }, [view, currentSurvey?.id]);

  // 🔗 URL の ?s=<id> / /s/<id> パラメータからアンケートを直接読み込む
  const loadFromUrl = async () => {
    const myReqId = ++detailRequestIdRef.current;
    setDetailLoadError(false);
    let urlTimeoutId = setTimeout(() => {
      if (myReqId === detailRequestIdRef.current && currentViewRef.current === 'details' && !currentSurveyIdRef.current) {
        console.warn("⚠️ loadFromUrl: Safety timeout triggered (10s). Showing retry UI.");
        setDetailLoadError(true);
      }
    }, 10000);

    try {
      const params = new URLSearchParams(window.location.search);
      let surveyId = params.get('id') || params.get('s');
      let categoryFilter = params.get('c');
      let tagFilter = params.get('t');

      if (!surveyId && window.location.pathname.startsWith('/s/')) {
        surveyId = window.location.pathname.split('/')[2];
      }

      console.log("🔍 loadFromUrl triggered. surveyId:", surveyId, "Path:", window.location.pathname);

      if (!surveyId || surveyId === 'null' || surveyId === 'undefined') {
        // ✍️ 投稿画面（create）を開いている間にタブ移動等で再評価が走った場合は、勝手にトップへ戻さないらび！
        if (view === 'create') return;

        console.log("🏘️ loadFromUrl: Resetting to list view.");
        currentViewRef.current = 'list';
        if (view !== 'list') {
          setView('list');
          setCurrentSurvey(null);
          setTimeout(() => window.scrollTo(0, 0), 10);
        }
        window.history.replaceState({ view: 'list' }, '', window.location.pathname + window.location.search + window.location.hash);
        if (categoryFilter) setFilterCategory(categoryFilter);
        if (tagFilter) setFilterTag(tagFilter);
        return;
      }

      currentViewRef.current = 'details';
      const detailCols = 'id,title,description,category,tags,visibility,image_url,likes_count,total_votes,is_official,created_at,deadline,source_published_at,view_count,comment_count';
      const ssrMatch = typeof window !== 'undefined' && window.__SSR_SURVEY_DATA__?.survey && String(window.__SSR_SURVEY_DATA__.survey.id) === String(surveyId)
        ? window.__SSR_SURVEY_DATA__
        : null;
      let sv = ssrMatch?.survey || null;
      let svError = null;

      if (!sv) {
        const res = await supabase.from('surveys').select(detailCols).eq('id', surveyId).maybeSingle();
        sv = res.data;
        svError = res.error;
      }

      // 🛡️ 一時的な通信エラーの場合は400ms後に1回リトライ（同一オリジン中継プロキシも併用）！
      if ((svError || !sv) && (myReqId === detailRequestIdRef.current && currentViewRef.current !== 'list')) {
        console.warn("⚠️ loadFromUrl: Detail fetch failed, retrying in 400ms...", svError);
        await new Promise(r => setTimeout(r, 400));
        if (myReqId === detailRequestIdRef.current && currentViewRef.current !== 'list') {
          const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
          if (typeof window !== 'undefined' && anonKey) {
            const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
            const timer = ctrl ? setTimeout(() => ctrl.abort(), 4500) : null;
            try {
              const fetchOpts = {
                headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}` },
                cache: 'no-store'
              };
              if (ctrl) fetchOpts.signal = ctrl.signal;
              const proxyRes = await fetch(
                `/sb-rest/surveys?select=${detailCols}&id=eq.${encodeURIComponent(surveyId)}`,
                fetchOpts
              );
              if (proxyRes.ok) {
                const json = await proxyRes.json();
                if (Array.isArray(json) && json[0]) {
                  sv = json[0];
                  svError = null;
                }
              }
            } catch {} finally {
              if (timer) clearTimeout(timer);
            }
          }
          if (!sv) {
            const retryRes = await supabase.from('surveys').select(detailCols).eq('id', surveyId).maybeSingle();
            if (retryRes.data) {
              sv = retryRes.data;
              svError = retryRes.error;
            }
          }
        }
      }

      // 🛡️ ユーザーが既に一覧へ戻っていたら、遅れて届いた詳細データを適用しない！
      if (myReqId !== detailRequestIdRef.current || currentViewRef.current === 'list') {
        console.log("🛑 loadFromUrl cancelled: user navigated away.");
        return;
      }

      if (svError || !sv) {
        if (svError && !currentSurveyIdRef.current) {
          setDetailLoadError(true);
          return;
        }
        currentViewRef.current = 'list';
        window.history.replaceState({ view: 'list' }, '', window.location.pathname + window.location.search + window.location.hash);
        setView('list');
        setCurrentSurvey(null);
        return;
      }

      if (sv.visibility === 'private' && (!user || user.id !== sv.user_id)) {
        alert('非公開のアンケートです🔒');
        currentViewRef.current = 'list';
        window.history.replaceState({ view: 'list' }, '', window.location.pathname + window.location.search + window.location.hash);
        setView('list');
        return;
      }

      const isSameSurvey = currentSurveyIdRef.current === String(sv.id);
      setDetailLoadError(false);
      setCurrentSurvey(sv);
      setIsTimeUp(sv.deadline && new Date(sv.deadline) < new Date());
      if (!isSameSurvey) {
        if (Array.isArray(ssrMatch?.options) && ssrMatch.options.length > 0) {
          setOptions(ssrMatch.options);
        } else {
          setOptions([]);
        }
        setOptionsLoadError(false);
        setVotedOption(null);
      }

      // 🔗 記事詳細のURLは /s/ID 形式に統一するらび！（動的OGP生成・SEOのため）
      const url = new URL(window.location.href);
      if (url.searchParams.has('id') || url.searchParams.has('s')) {
        url.searchParams.delete('id');
        url.searchParams.delete('s');
        url.pathname = `/s/${sv.id}`;
        window.history.replaceState({ view: 'details', surveyId: sv.id }, '', url.pathname + url.search + url.hash);
      } else if (!window.location.pathname.startsWith(`/s/${sv.id}`)) {
        url.pathname = `/s/${sv.id}`;
        window.history.replaceState({ view: 'details', surveyId: sv.id }, '', url.pathname + url.search + url.hash);
      } else if (!window.history.state || !window.history.state.view) {
        window.history.replaceState({ view: 'details', surveyId: sv.id }, '', window.location.href);
      }

      currentViewRef.current = 'details';
      setView('details');
      setAdjacentSurveys({ prev: null, next: null }); // リセット

      // 🏆 選択肢はリトライ付きで独立取得し、前後アンケートと別で即反映するらび！
      (async () => {
        try {
          const { options: cleanOpts, error: optError } = await fetchOptionsWithRetry(sv.id);
          if (myReqId !== detailRequestIdRef.current || currentViewRef.current !== 'details') return;
          if (optError || !cleanOpts) {
            console.error("❌ loadFromUrl: Fetching options failed:", optError);
            setOptions(prev => {
              if (prev.length === 0) setOptionsLoadError(true);
              return prev;
            });
            return;
          }
          setOptions(cleanOpts);
          setOptionsLoadError(false);
          const storedVote = localStorage.getItem(`voted_survey_${sv.id}`);
          if (storedVote && cleanOpts.length > 0 && !cleanOpts.some(o => String(o.id) === String(storedVote))) {
            localStorage.removeItem(`voted_survey_${sv.id}`);
            setVotedOption(null);
            setWatchedIds(prev => {
              const next = prev.filter(id => String(id) !== String(sv.id));
              localStorage.setItem('watched_surveys', JSON.stringify(next));
              return next;
            });
          }
          const realVotes = cleanOpts.reduce((sum, o) => sum + (o.votes || 0), 0);
          if (sv.total_votes !== realVotes) {
            console.warn(`⚠️ 投票数のズレを検知: DB[${sv.total_votes}] vs 実際[${realVotes}]。自動修復します...`);
            supabase.from('surveys').update({ total_votes: realVotes }).eq('id', sv.id).then();
            setCurrentSurvey(prev => prev && prev.id === sv.id ? { ...prev, total_votes: realVotes } : prev);
          }
        } catch (fetchErr) {
          console.error("❌ loadFromUrl: Fetching options failed:", fetchErr);
        }
      })();

      (async () => {
        try {
          const [{ data: pData }, { data: nData }] = await Promise.all([
            supabase.from('surveys').select('id,title,description,category,tags,visibility,image_url,likes_count,total_votes,is_official,created_at,deadline,source_published_at,view_count,comment_count').eq('visibility', 'public').lt('created_at', sv.created_at).order('created_at', { ascending: false }).limit(1).maybeSingle(),
            supabase.from('surveys').select('id,title,description,category,tags,visibility,image_url,likes_count,total_votes,is_official,created_at,deadline,source_published_at,view_count,comment_count').eq('visibility', 'public').gt('created_at', sv.created_at).order('created_at', { ascending: true }).limit(1).maybeSingle()
          ]);
          if (myReqId !== detailRequestIdRef.current || currentViewRef.current !== 'details') return;
          setAdjacentSurveys({ prev: pData, next: nData });
        } catch { }
      })();

      setVotedOption(localStorage.getItem(`voted_survey_${sv.id}`));

      // 閲覧数カウントアップ (URL直接アクセス時)
      const viewKey = `last_view_${sv.id}`;
      const lastView = parseInt(localStorage.getItem(viewKey) || '0', 10);
      if (Date.now() - lastView > VIEW_COOLDOWN_MS) {
        localStorage.setItem(viewKey, Date.now().toString());
        grantActionExp('view', sv.id); // 🌟 みんクエEXP付与
        supabase.rpc('increment_survey_view', { survey_id_arg: sv.id }).then(({ data: newViews }) => {
          if (newViews !== undefined) {
            setCurrentSurvey(prev => prev && prev.id === sv.id ? { ...prev, view_count: prev.view_count + 1 } : prev);
          }
        });
      }
    } catch (err) {
      console.error("❌ loadFromUrl CRASHED:", err);
      if (myReqId === detailRequestIdRef.current && currentViewRef.current === 'details' && !currentSurveyIdRef.current) {
        setDetailLoadError(true);
      }
    } finally {
      if (urlTimeoutId) clearTimeout(urlTimeoutId);
    }
  };

  // 📥 アンケートデータを取得する (サーバーサイド・ページネーション & フィルタ対応)
  // 🌸 サクラ（水増し）解除：データベースの本物の数字をそのまま表示するらび！
  const applySakuraStats = (s) => s;

  const fetchSurveys = async (currentUser, silent = false, page = 1, category = null, query = '', currentTab = 'official', sort = 'latest', pop = 'trending', tag = '', showErrorIfSilent = false) => {
    const myFetchId = ++surveyFetchRequestIdRef.current;

    // 🚀 Early Fetch を使う条件: 初回ロード ＆ フィルタなし ＆ 新着順
    const isDefaultTopView = page === 1 && (!category || category === 'すべて') && !query && !tag && currentTab === 'official' && sort === 'latest';
    const isFirstLoad = !silent && isDefaultTopView;

    let safetyTimeoutId = null;
    if (!silent) {
      setListLoadError(false);
      setListLoadErrorDetail('');
      setStaleListDetail('');
    }
    const diag = [
      'v=1226a',
      'url=' + (typeof window !== 'undefined' ? (window.location.pathname + window.location.search) : ''),
      'mode=' + sort + '/' + currentTab + '/p' + page,
      'dt=' + new Date().toISOString().slice(0, 10),
      'on=' + (typeof navigator !== 'undefined' && navigator.onLine === false ? '0' : '1')
    ];
    const formatDiag = (extra) => {
      const parts = [...diag];
      if (typeof window !== 'undefined' && Array.isArray(window.__EARLY_FETCH_DIAG__) && window.__EARLY_FETCH_DIAG__.length > 0) {
        parts.push('efLog=' + window.__EARLY_FETCH_DIAG__.join(','));
      }
      if (extra) parts.push(extra);
      return parts.join(' | ').slice(0, 260);
    };
    // ⚡ 初回トップ表示でローカルキャッシュが既に画面にある場合は、スケルトンで画面を消さずに裏でなめらかに最新化する！
    const hasInitialCache = isFirstLoad && surveys.length > 0;
    if (!silent && !hasInitialCache) {
      setIsLoading(true);
      safetyTimeoutId = setTimeout(() => {
        // 🛡️ 裏の自動更新に追い越されていても、すでに記事があるならスケルトンを必ず解除する
        if (myFetchId !== surveyFetchRequestIdRef.current) {
          if (surveysCountRef.current > 0) setIsLoading(false);
          return;
        }
        console.warn("⚠️ fetchSurveys: Safety timeout triggered (20s). Forcing isLoading=false.");
        setIsLoading(false);
        if (surveysCountRef.current === 0) {
          const backup = isDefaultTopView ? readFreshCachedSurveys(24 * 60 * 60 * 1000) : [];
          if (backup.length > 0) {
            setSurveys(backup);
            setStaleListDetail(formatDiag('to=20s'));
          } else {
            setListLoadError(true);
            setListLoadErrorDetail(formatDiag('to=20s'));
          }
        } else {
          setStaleListDetail(formatDiag('to=20s'));
        }
      }, 20000);
    }

    try {
      let sData = null;
      let sError = null;
      let count = 0;
      let hasExactEdgeCounts = false;

      const applyEdgePayload = (payload) => {
        const list = Array.isArray(payload) ? payload : payload?.surveys;
        if (!Array.isArray(list) || list.length === 0) return false;
        const now = new Date();
        // 期限切れを弾いても十分な件数がある場合のみ信頼するらび！
        const activeEarly = list.filter(s => !s.deadline || new Date(s.deadline) > now);
        if (activeEarly.length < 10) return false;

        sData = activeEarly;
        const edgeObj = Array.isArray(payload) ? null : payload;
        const hasOfficialCount = typeof edgeObj?.officialCount === 'number';
        const hasUserCount = typeof edgeObj?.userCount === 'number';
        count = hasOfficialCount ? edgeObj.officialCount : activeEarly.length;

        if (hasOfficialCount) {
          setTotalOfficialCount(edgeObj.officialCount);
          try { localStorage.setItem('min_ake_cached_official_count_v1', String(edgeObj.officialCount)); } catch {}
        } else {
          setTotalOfficialCount(prev => prev > activeEarly.length ? prev : activeEarly.length);
        }

        if (hasUserCount) {
          setTotalUserCount(edgeObj.userCount);
          if (hasOfficialCount) hasExactEdgeCounts = true;
        }

        if (Array.isArray(edgeObj?.liveSurveys) && edgeObj.liveSurveys.length > 0) {
          setLiveSurveys(edgeObj.liveSurveys);
          try { localStorage.setItem('min_ake_cached_live_v1', JSON.stringify(edgeObj.liveSurveys)); } catch {}
          if (Array.isArray(edgeObj.popularSurveys) && edgeObj.popularSurveys.length > 0) {
            setPopularSurveys(edgeObj.popularSurveys);
            try { localStorage.setItem('min_ake_cached_popular_v1', JSON.stringify(edgeObj.popularSurveys)); } catch {}
          }
          if (Array.isArray(edgeObj.endingSoonSurveys)) {
            setEndingSoonSurveys(edgeObj.endingSoonSurveys);
          }
          hydratedSidebarFromEdgeRef.current = true;
        }

        if (typeof edgeObj?.totalVotes === 'number' && edgeObj.totalVotes > 0) {
          setTotalVotes(edgeObj.totalVotes);
          hydratedTotalVotesFromEdgeRef.current = true;
          try { localStorage.setItem('min_ake_cached_total_votes_v1', String(edgeObj.totalVotes)); } catch {}
        }

        if (!silent && edgeObj?.fetchedAt) {
          const ageMs = Date.now() - new Date(edgeObj.fetchedAt).getTime();
          if (!Number.isNaN(ageMs) && ageMs > 90 * 1000 && Date.now() - lastStaleBgRefreshRef.current > 30 * 1000) {
            lastStaleBgRefreshRef.current = Date.now();
            setTimeout(() => {
              if (myFetchId === surveyFetchRequestIdRef.current) {
                window.__EARLY_FETCH_CACHE__ = null;
                window.__INITIAL_DATA_PROMISE__ = null;
                fetchSurveys(currentUser, true, page, category, query, currentTab, sort, pop, tag);
              }
            }, 1500);
          }
        }
        return true;
      };

      // 🚀 Early Fetch (index.htmlで開始したリクエスト) を活用するらび！
      // 初回マウント直後に user が null → ログインユーザーへ変化して fetchSurveys が2回走っても、
      // 15秒間は Early Fetch の結果を再利用できるようにして通信の二重発生＆空画面を防止する！
      if (isFirstLoad && (window.__INITIAL_DATA_PROMISE__ || (window.__EARLY_FETCH_CACHE__ && Date.now() - window.__EARLY_FETCH_CACHE__.ts < 15000))) {
        console.log("⚡ fetchSurveys: Using EARLY FETCH data");
        try {
          let earlyResult = null;
          if (window.__EARLY_FETCH_CACHE__ && Date.now() - window.__EARLY_FETCH_CACHE__.ts < 15000) {
            earlyResult = window.__EARLY_FETCH_CACHE__.data;
            diag.push(applyEdgePayload(earlyResult) ? 'ef=ok' : 'ef=empty');
          } else if (window.__INITIAL_DATA_PROMISE__) {
            earlyResult = await Promise.race([
              window.__INITIAL_DATA_PROMISE__,
              new Promise(resolve => setTimeout(() => resolve('__EF_TIMEOUT__'), 8500))
            ]);
            if (earlyResult === '__EF_TIMEOUT__') {
              diag.push('ef=timeout');
              earlyResult = null;
            } else {
              const extractedList = Array.isArray(earlyResult) ? earlyResult : earlyResult?.surveys;
              if (Array.isArray(extractedList) && extractedList.length > 0) {
                window.__EARLY_FETCH_CACHE__ = { data: earlyResult, ts: Date.now() };
              }
              diag.push(applyEdgePayload(earlyResult) ? 'ef=ok' : 'ef=empty');
            }
          }
        } catch (e) {
          diag.push('ef=err(' + (e?.name || e?.message || 'fail') + ')');
          console.warn("Early fetch failed, fallback to standard query:", e);
        }
        window.__INITIAL_DATA_PROMISE__ = null;
      }

      // 🌐 再読み込みボタン押下時や手動🔄更新時は、同一オリジン窓口(/api/top-surveys)＋静的予備(/top-snapshot.json)を多段フォールバック
      const isProdOrigin = typeof window !== 'undefined' && !['localhost', '127.0.0.1'].includes(window.location.hostname);
      const earlyTopFailed = !silent && typeof window !== 'undefined' && Array.isArray(window.__EARLY_FETCH_DIAG__) && window.__EARLY_FETCH_DIAG__.some(s => String(s).startsWith('top:ERR'));
      const fetchSnapshotEndpoint = async (url, timeoutMs, tagPrefix) => {
        const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
        try {
          const opts = { cache: 'no-store' };
          if (ctrl) opts.signal = ctrl.signal;
          const res = await fetch(url, opts);
          if (res.ok) {
            const json = await res.json();
            if (myFetchId !== surveyFetchRequestIdRef.current) return false;
            if (applyEdgePayload(json)) {
              window.__EARLY_FETCH_CACHE__ = { data: json, ts: Date.now() };
              diag.push(tagPrefix + '=ok');
              return true;
            }
            diag.push(tagPrefix + '=empty');
          } else {
            diag.push(tagPrefix + '=http:' + res.status);
          }
        } catch (e) {
          diag.push(tagPrefix + '=err(' + (e?.name || e?.message || 'fail') + ')');
          console.warn(`Snapshot endpoint (${tagPrefix}) failed:`, e);
        } finally {
          if (timer) clearTimeout(timer);
        }
        return false;
      };

      if (isDefaultTopView && !sData && isProdOrigin) {
        if (silent) {
          // 1) まずはDB直結(?fresh=1)を最大5秒試す
          await fetchSnapshotEndpoint('/api/top-surveys?fresh=1&_t=' + Date.now(), 5000, 'fresh');
          // 2) DBが混み合っていれば、0.2秒で返るEdgeキャッシュ(/api/top-surveys)へ即フォールバック
          if (!sData) {
            await fetchSnapshotEndpoint('/api/top-surveys', 2500, 'edge');
          }
          // 3) Edgeキャッシュも無ければ静的スナップショット(/top-snapshot.json)から即復旧
          if (!sData) {
            await fetchSnapshotEndpoint('/top-snapshot.json', 3500, 'sta');
          }
        } else if (!earlyTopFailed) {
          await fetchSnapshotEndpoint('/api/top-surveys', 6500, 'edge');
        }
      }
      const targetUser = currentUser || user;
      const email = targetUser?.email || targetUser?.user_metadata?.email || '';
      const isActuallyAdmin = targetUser && ADMIN_EMAILS.includes(email);
      console.log("🛡️ isAdmin Check (fetchSurveys):", { email, isActuallyAdmin });
      const ITEMS_PER_PAGE = viewMode === 'grid' ? 40 : 20;
      const start = (page - 1) * ITEMS_PER_PAGE;
      const end = start + ITEMS_PER_PAGE - 1;

      console.log(`🔍 fetchSurveys: STAGE 1 - Fetching page ${page} (range: ${start}-${end}, sort: ${sort}, query: "${query}")...`);

      // 1. 公開アンケートの取得（フィルタ適用）
      let baseQuery = supabase.from('surveys').select('id,title,description,category,tags,visibility,image_url,likes_count,total_votes,is_official,created_at,deadline,source_published_at,view_count,comment_count', { count: 'exact' });

      if (sort === 'mine') {
        if (currentUser) {
          baseQuery = baseQuery.eq('user_id', currentUser.id);
        } else {
          baseQuery = baseQuery.eq('id', -1); // 空結果にするためのダミー
        }
      } else if (sort === 'watching') {
        const localWatched = JSON.parse(localStorage.getItem('watched_surveys') || '[]')
          .map(id => Number(id))
          .filter(n => !isNaN(n) && n > 0);
        if (localWatched.length > 0) {
          const threeDaysAgoIso = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString();
          baseQuery = baseQuery
            .in('id', localWatched)
            .or(`deadline.is.null,deadline.gte.${threeDaysAgoIso}`);
        } else {
          baseQuery = baseQuery.eq('id', -1);
        }
      } else {
        baseQuery = baseQuery.eq('visibility', 'public');
      }

      // 🏷️ カテゴリフィルタ（マイページ等は無視）
      if (category && category !== 'すべて' && sort !== 'mine' && sort !== 'watching') {
        baseQuery = baseQuery.eq('category', category);
      }

      // 🏷️ タグフィルタ（マイページ等は無視）
      if (tag && sort !== 'mine' && sort !== 'watching') {
        baseQuery = baseQuery.contains('tags', [tag]);
      }

      // 📢 タブフィルタ (公式 vs ユーザー投稿)
      if (sort !== 'mine' && sort !== 'watching') {
        if (currentTab === 'official') {
          baseQuery = baseQuery.eq('is_official', true);
        } else if (currentTab === 'user') {
          baseQuery = baseQuery.eq('is_official', false);
        }
      }

      // 🔍 検索クエリの適用
      if (query.trim()) {
        const q = query.trim();
        // タイトル、説明文、またはタグ配列に含まれる場合
        baseQuery = baseQuery.or(`title.ilike.%${q}%,description.ilike.%${q}%,tags.cs.{"${q}"}`);
      }

      // 🕒 日付・状態フィルタ (今日の話題 / アーカイブ / 新着)
      const now = new Date();
      if (sort === 'today') {
        // 「今日の話題」は直近24時間に投稿されたアクティブなものを出すらび！
        const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        baseQuery = baseQuery.gte('created_at', twentyFourHoursAgo.toISOString());
        // 終了していないもの
        baseQuery = baseQuery.or(`deadline.is.null,deadline.gt.${now.toISOString()}`);
      } else if (sort === 'ended') {
        // 30日経過 or 期限切れ
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        baseQuery = baseQuery.or(`deadline.lt.${now.toISOString()},created_at.lt.${thirtyDaysAgo.toISOString()}`);
      } else if (sort === 'latest') {
        // 🕒 新着順タブでは、検索中であっても終了済み（アーカイブ）の記事が混ざらないよう常に受付中（期限内 かつ 直近30日以内）に絞る！
        if (!tag) {
          const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          baseQuery = baseQuery.gte('created_at', thirtyDaysAgo.toISOString());
          baseQuery = baseQuery.or(`deadline.is.null,deadline.gt.${now.toISOString()}`);
        }
      }

      // 📈 ソート順の適用とデータ取得
      if (sort === 'popular') {
        // 🚨 DB側での中途半端なソートは行わず、直近30日のアクティブな記事をまとめて最大120件取得し、
        // クライアント側（SurveyListView）で正確にスコア計算＆ソートするらび！
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
        baseQuery = baseQuery
          .gte('created_at', thirtyDaysAgo)
          .or(`deadline.is.null,deadline.gt.${now.toISOString()}`) // 終了済みは除外
          .order('created_at', { ascending: false }) // ちゃんと最新から取得するらび！
          .limit(120);
      } else {
        // デフォルトは新着順
        baseQuery = baseQuery.order('created_at', { ascending: false });
      }

      if (!sData) {
        let retryCount = 0;
        const maxRetries = 2;
        while (retryCount <= maxRetries) {
          if (sort === 'popular') {
            // pagination（range）は使わず一気に取得
            const { data, error, count: c } = await baseQuery;
            sData = data;
            sError = error;
            count = c;
          } else {
            const { data, error, count: c } = await baseQuery.range(start, end);
            sData = data;
            sError = error;
            count = c;
            if (sort === 'mine') setTotalMineCount(c || 0);

            // 🛡️ 範囲外ページ防止ガード: ページ番号が大きすぎて0件になったが全体件数(count)はある場合、自動で1ページ目を再取得！
            if (page > 1 && (!data || data.length === 0) && (c || 0) > 0) {
              console.warn(`⚠️ Page ${page} is empty but total count is ${c}. Auto-fallback to page 1.`);
              setCurrentPage(1);
              const { data: fbData } = await baseQuery.range(0, ITEMS_PER_PAGE - 1);
              if (fbData && fbData.length > 0) {
                sData = fbData;
              }
            }
          }

          // 途中で新しいリクエストが始まっていたら中断
          if (myFetchId !== surveyFetchRequestIdRef.current) {
            console.log("🛑 fetchSurveys cancelled: newer request is running.");
            return;
          }

          if (sData && !sError) {
            break; // 取得成功！
          }

          retryCount++;
          if (retryCount <= maxRetries) {
            console.warn(`⚠️ fetchSurveys: Query attempt ${retryCount} failed. Retrying in ${retryCount * 500}ms...`, sError);
            await new Promise(r => setTimeout(r, retryCount * 500));
            if (myFetchId !== surveyFetchRequestIdRef.current) return;
          }
        }
      }

      if (safetyTimeoutId) clearTimeout(safetyTimeoutId);
      if (myFetchId !== surveyFetchRequestIdRef.current) return;

      // 🛡️ Supabaseが一時的に停止・寝起き中で全ルート失敗した場合でも、静的スナップショット(/top-snapshot.json)から即座に最新記事を復旧する
      if (!sData && isDefaultTopView && isProdOrigin) {
        const staOk = await fetchSnapshotEndpoint('/top-snapshot.json', 4000, 'sta');
        if (staOk) {
          sError = null;
        }
      }

      if (sError) {
        console.error("❌ fetchSurveys: PUBLIC FETCH ERROR:", sError);
        diag.push('sb=' + (sError?.code || '') + ':' + (sError?.message || String(sError)));
      }
      if (sData) {
        setListLoadError(false);
        setListLoadErrorDetail('');
        setStaleListDetail('');
        console.log(`✅ fetchSurveys: Fetched ${sData.length} surveys for query "${query}". Total matching count: ${count}`);
        if (query && sData.length === 0) {
          console.warn("⚠️ fetchSurveys: Search returned 0 results for:", query);
        }
        // 📊 baseQuery自体のexact countが取れている場合は現在のタブの件数を即座に反映（「公式・ニュース(20)」のまま固まるのを防止！）
        if (count != null && !isFirstLoad && sort !== 'watching' && sort !== 'mine') {
          if (currentTab === 'official') setTotalOfficialCount(count);
          else if (currentTab === 'user') setTotalUserCount(count);
        }
        // 📊 タブのカウント表示を同期するらび！（ウォッチ中・マイページ表示中やEdgeスナップショット取得済み時はスキップ）
        if (!query.trim() && sort !== 'watching' && sort !== 'mine' && !hasExactEdgeCounts) {
          const runTabCounts = async () => {
            if (myFetchId !== surveyFetchRequestIdRef.current) return;
            // 💡 現在のソートやカテゴリの条件を、カウント用クエリにも反映させるらび！
            // ⚠️ モバイルSafariやCDNで HEAD リクエスト(head:true)のヘッダーが消失しないよう、GET + limit(1) で確実にcountを取得するらび！
            const getCountQuery = (isOff) => {
              let q = supabase.from('surveys').select('id', { count: 'exact' }).limit(1).eq('visibility', 'public').eq('is_official', isOff);
              if (category && category !== 'すべて') q = q.eq('category', category);
              if (tag) q = q.contains('tags', [tag]);

              const now = new Date();
              if (sort === 'today') {
                const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
                q = q.gte('created_at', twentyFourHoursAgo.toISOString());
                q = q.or(`deadline.is.null,deadline.gt.${now.toISOString()}`);
              } else if (sort === 'ended') {
                const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                q = q.or(`deadline.lt.${now.toISOString()},created_at.lt.${thirtyDaysAgo.toISOString()}`);
              } else if (sort === 'latest' || sort === 'today' || sort === 'popular') {
                // 🕒 通常リストでは終了したものを除外する条件をカウントにも反映させるらび！
                q = q.or(`deadline.is.null,deadline.gt.${now.toISOString()}`);
                const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                q = q.gte('created_at', thirtyDaysAgo.toISOString());
              }
              return q;
            };

            try {
              const [{ count: offCount }, { count: uCount }] = await Promise.all([
                getCountQuery(true),
                getCountQuery(false)
              ]);
              if (myFetchId !== surveyFetchRequestIdRef.current) return;
              const visibleOfficial = Array.isArray(sData) ? sData.filter(s => s && s.is_official).length : 0;
              const visibleUser = Array.isArray(sData) ? sData.filter(s => s && !s.is_official).length : 0;
              if (offCount != null) {
                setTotalOfficialCount(offCount);
                if (sort === 'latest' && (!category || category === 'すべて') && !tag) {
                  try { localStorage.setItem('min_ake_cached_official_count_v1', String(offCount)); } catch {}
                }
              } else {
                setTotalOfficialCount(prev => Math.max(prev, visibleOfficial));
              }
              setTotalUserCount(prev => (uCount != null ? uCount : Math.max(prev, visibleUser)));
              console.log(`🔢 Filtered Counts Updated: Official(${offCount}), User(${uCount}) [Sort: ${sort}, Cat: ${category}]`);
            } catch (err) {
              console.error("❌ Failed to fetch tab counts:", err);
            }
          };
          if (isFirstLoad) {
            setTimeout(runTabCounts, 600);
          } else {
            runTabCounts();
          }
        }
      }

      // ログイン中なら自分の非公開/限定公開アンケートも別枠で取得（とりあえず最新20件）
      let mine = [];
      if (currentUser && page === 1 && !category && !query && !tag && sort !== 'mine' && sort !== 'watching') {
        console.log("🔍 fetchSurveys: STAGE 2 - Fetching private/limited surveys for user:", currentUser.id);
        const { data: mData, error: mError } = await supabase
          .from('surveys')
          .select('id,title,category,visibility,created_at,deadline,is_official,total_votes,likes_count,view_count,comment_count')
          .eq('user_id', currentUser.id)
          .neq('visibility', 'public')
          .order('created_at', { ascending: false })
          .limit(20);
        if (mError) console.error("❌ fetchSurveys: PRIVATE FETCH ERROR:", mError);
        if (mData) mine = mData;
      }

      // 🛡️ 重複排除 & 合体
      const uniqueMap = new Map();
      [...mine, ...(sData || [])].forEach(s => {
        if (s && s.id) uniqueMap.set(String(s.id), s);
      });
      let allSurveys = Array.from(uniqueMap.values());

      // 🚨 必ず created_at の降順（最新が上）になるようにソート（popular以外の場合）
      if (sort !== 'popular') {
        allSurveys.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
      }

      if (allSurveys.length > 0) {
        setListLoadError(false);
        setListLoadErrorDetail('');
        setStaleListDetail('');
        const updatedList = allSurveys.map(s => {
          let isOfficialPattern = s.is_official === true;
          const isLegacy = new Date(s.created_at) < new Date('2026-03-19T00:00:00Z');
          if (isLegacy && !isOfficialPattern) {
            const hasOfficialTag = s.tags && s.tags.some(tag => ['お知らせ', 'ニュース', '話題', '速報', '注目', '2chまとめアンテナ'].includes(tag) || tag.includes('トピックス') || tag.includes('新聞'));
            const hasOfficialTitle = s.title && /^(【.*?】|「.*?」)/.test(s.title);
            // 💡 ユーザー投稿として取得したものは、よっぽどのことがない限りユーザー投稿のままにするらび！
            if ((hasOfficialTag || hasOfficialTitle) && currentTab !== 'user') isOfficialPattern = true;
          }

          // 💡 カテゴリの正規化（存在しない古いカテゴリを適切に読み替えるらび！）
          const isStandardCategory = BASE_CATEGORIES.includes(s.category);
          const effectiveCategory = isStandardCategory
            ? s.category
            : ((s.title || '').includes('【コラム】') ? 'コラム' :
              (s.title || '').includes('【レビュー】') ? 'レビュー' :
                (s.title || '').includes('【ネタ】') ? 'ネタ' : (s.category || 'その他'));

          const baseSurvey = {
            ...s,
            category: effectiveCategory,
            is_official: isOfficialPattern,
            total_votes: s.total_votes ?? 0,
            likes_count: s.likes_count ?? 0,
            view_count: s.view_count ?? 0,
            comment_count: s.comment_count ?? 0
          };
          return applySakuraStats(baseSurvey);
        });

        // 🛡️ Flicker Guard: currentSurvey の合計票数も守るらび！
        setCurrentSurvey(prev => {
          if (!prev) return null;
          const sId = String(prev.id);
          const lastUpdate = manualUpdatesRef.current[sId];
          if (lastUpdate && Date.now() - lastUpdate < 15000) {
            // 🗳️ 投票直後は、DBから来た古いtotal_votesで上書きしない！
            const latest = updatedList.find(s => String(s.id) === sId);
            return latest ? { ...latest, total_votes: prev.total_votes } : prev;
          }
          const latest = updatedList.find(s => String(s.id) === sId);
          return latest ? { ...latest } : prev;
        });

        setSurveys(prevList => {
          return updatedList.map(newS => {
            const sId = String(newS.id);
            const lastUpdate = manualUpdatesRef.current[sId];
            if (lastUpdate && Date.now() - lastUpdate < 15000) {
              const previous = prevList.find(s => String(s.id) === sId);
              return previous || newS;
            }
            return newS;
          });
        });

        // 📱 4G/5G電波不良時のバックアップ用に、公式トップ一覧の最新20件をローカルにキャッシュ保存
        if (page === 1 && (!category || category === 'すべて') && !query && !tag && currentTab === 'official' && sort === 'latest') {
          try {
            localStorage.setItem('min_ake_cached_surveys_v1', JSON.stringify(updatedList.slice(0, 20)));
            localStorage.setItem('min_ake_cached_surveys_ts_v1', String(Date.now()));
          } catch {}
          // サイドバーの人気ランキングや新着がまだ空の場合、取得済みの公式トップ記事から即座に初期表示を埋める
          setLiveSurveys(prev => (prev && prev.length > 0 ? prev : updatedList.slice(0, 10)));
          setPopularSurveys(prev => {
            if (prev && prev.length > 0) return prev;
            const calcScore = (item) => (Number(item.total_votes || 0) * 10) + (Number(item.likes_count || 0) * 5) + Number(item.view_count || 0);
            return [...updatedList].sort((a, b) => calcScore(b) - calcScore(a)).slice(0, 10);
          });
        }
        return true;
      } else {
        const filterByQuery = (list) => {
          if (!query || !query.trim()) return list;
          const qLower = query.trim().toLowerCase();
          return list.filter(s =>
            (s.title || '').toLowerCase().includes(qLower) ||
            (s.description || '').toLowerCase().includes(qLower) ||
            (Array.isArray(s.tags) && s.tags.some(t => String(t || '').toLowerCase().includes(qLower)))
          );
        };
        const getCachedBackup = (applyFilter) => {
          const cached = readFreshCachedSurveys(24 * 60 * 60 * 1000);
          if (cached.length === 0) return [];
          return applyFilter ? filterByQuery(cached) : cached;
        };

        if (sError) {
          console.warn("⚠️ fetchSurveys: Query failed with error. Using cached/previous survey list and scheduling retry.", sError);
          const cachedBackup = getCachedBackup(true);
          setSurveys(prev => {
            if (prev && prev.length > 0) return filterByQuery(prev);
            if (cachedBackup.length > 0) return cachedBackup;
            return [];
          });
          if (surveysCountRef.current === 0 && cachedBackup.length === 0) {
            setListLoadError(true);
            setListLoadErrorDetail(formatDiag());
          } else if (!silent || showErrorIfSilent) {
            setStaleListDetail(formatDiag());
          }
          // 初回表示や手動更新で失敗した場合のみ、3.5秒後に1回だけ自動でサイレント再取得する
          if (!silent || showErrorIfSilent) {
            setTimeout(() => {
              if (myFetchId === surveyFetchRequestIdRef.current) {
                fetchSurveys(currentUser, true, page, category, query, currentTab, sort, pop, tag);
              }
            }, 3500);
          }
          return false;
        } else {
          setSurveys([]);
          return true;
        }
      }
    } catch (err) {
      console.error("❌ fetchSurveys CRASHED:", err);
      const cachedBackup = readFreshCachedSurveys(24 * 60 * 60 * 1000);
      setSurveys(prev => {
        if (prev && prev.length > 0) return prev;
        if (cachedBackup.length > 0) return cachedBackup;
        return [];
      });
      if (surveysCountRef.current === 0 && cachedBackup.length === 0) {
        setListLoadError(true);
        setListLoadErrorDetail(formatDiag('crash=' + (err?.name || '') + ':' + (err?.message || String(err))));
      } else if (!silent || showErrorIfSilent) {
        setStaleListDetail(formatDiag('crash=' + (err?.name || '') + ':' + (err?.message || String(err))));
      }
      return false;
    } finally {
      if (safetyTimeoutId) clearTimeout(safetyTimeoutId);
      // 🛡️ 途中で新しいリクエストに追い越された古いリクエストが、勝手に isLoading=false にして「該当なし」を一瞬出してしまうのを防止！
      // ただし最新のリクエストなら裏の自動更新(silent)でも必ず解除し、スケルトンが出たまま止まるのを防ぐ
      if (myFetchId === surveyFetchRequestIdRef.current) {
        setIsLoading(false);
      }
    }
  };

  // 📡 サイドバー専用のグローバル取得魔法！ (どのページにいても広場全体の活気を届けるらび！)
  // ⚡ サイドバーやおすすめ枠では巨大な本文(description)は使わないため除外し、通信量を約800KB削減して爆速化！
  const SIDEBAR_SELECT_COLS = 'id,title,category,tags,visibility,image_url,likes_count,total_votes,is_official,created_at,deadline,source_published_at,view_count,comment_count';
  const fetchSidebarData = async () => {
    try {
      console.log("📡 fetchSidebarData: Fetching global sidebar data...");
      const now = new Date();
      const next24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

      // ⚡ 新着10件・人気10件・もうすぐ終了(24h以内)はすべて直近30日のアクティブ記事一覧(popularRaw)から一括抽出できるため、クエリを1本に統合してDB負荷と待ち時間を大幅削減！
      const { data: popularRaw } = await supabase
        .from('surveys')
        .select(SIDEBAR_SELECT_COLS)
        .eq('visibility', 'public')
        .not('tags', 'cs', '{"お知らせ"}')
        .gte('created_at', thirtyDaysAgo)
        .or(`deadline.is.null,deadline.gt.${now.toISOString()}`)
        .order('created_at', { ascending: false })
        .limit(150);

      const latest = Array.isArray(popularRaw) ? popularRaw.slice(0, 10) : [];
      const ending = Array.isArray(popularRaw)
        ? popularRaw
            .filter(s => s.deadline && new Date(s.deadline) > now && new Date(s.deadline) <= next24h)
            .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
        : [];

      const calcTotalScore = (item) => {
        const votes = Number(item.total_votes || 0);
        const views = Number(item.view_count || item.views || 0);
        const likes = Number(item.likes_count || item.likes || 0);
        return (votes * 10) + (likes * 5) + views;
      };

      let popular = [];
      if (popularRaw) {
        popular = popularRaw.map(applySakuraStats).sort((a, b) => calcTotalScore(b) - calcTotalScore(a)).slice(0, 10);
      }

      if (latest.length > 0) {
        const mappedLatest = latest.map(applySakuraStats);
        setLiveSurveys(mappedLatest);
        try { localStorage.setItem('min_ake_cached_live_v1', JSON.stringify(mappedLatest)); } catch {}
      }
      if (popular && popular.length > 0) {
        setPopularSurveys(popular);
        try { localStorage.setItem('min_ake_cached_popular_v1', JSON.stringify(popular)); } catch {}
      }
      if (ending) setEndingSoonSurveys(ending.map(applySakuraStats));

      console.log(`✅ fetchSidebarData: Done. (Live:${latest?.length}, Popular:${popular?.length}, Ending:${ending?.length})`);
    } catch (err) {
      console.error("❌ fetchSidebarData CRASHED:", err);
    }
  };

  // 初回ロード時と、10分おきにサイドバーを更新する魔法
  const mountTimestampRef = useRef(Date.now());
  const surveysCountRef = useRef(0);
  const popularCountRef = useRef(0);
  const hydratedSidebarFromEdgeRef = useRef(false);
  const lastStaleBgRefreshRef = useRef(0);
  surveysCountRef.current = surveys.length;
  popularCountRef.current = popularSurveys.length;

  useEffect(() => {
    const initSidebarTimer = setTimeout(() => {
      if (!hydratedSidebarFromEdgeRef.current) fetchSidebarData();
    }, 800);
    const prefetchDetailTimer = setTimeout(() => { import('./components/SurveyDetailView').catch(() => {}); }, 2000);
    let lastRefreshTs = Date.now();
    const interval = setInterval(() => { lastRefreshTs = Date.now(); fetchSidebarData(); }, 10 * 60 * 1000);
    const handleRecover = () => {
      // 🛡️ iPad/iOS Safari では初回ロード完了直後にも pageshow が発火するため、マウント直後4秒間は初回フェッチを邪魔しない！
      if (Date.now() - mountTimestampRef.current < 4000) return;
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        const st = latestFilterStateRef.current;
        const isStale = Date.now() - lastRefreshTs > 3 * 60 * 1000;
        const isDefaultTop = st.currentPage === 1 && (!st.filterCategory || st.filterCategory === 'すべて') && !st.debouncedSearchQuery && !st.filterTag && st.activeTab === 'official' && st.sortMode === 'latest';
        if (surveysCountRef.current === 0) {
          hydratedSidebarFromEdgeRef.current = false;
          fetchSurveys(st.user, false, st.currentPage, st.filterCategory, st.debouncedSearchQuery, st.activeTab, st.sortMode, st.popularMode, st.filterTag)
            .then(() => {
              if (!isDefaultTop || !hydratedSidebarFromEdgeRef.current) fetchSidebarData();
            });
        } else if (isStale) {
          // 📱 スマホ・PCでアプリを開いたまま放置→戻ってきたときは、画面を消さずに裏で最新記事へ静かに更新（重複DB通信を防ぐ）
          hydratedSidebarFromEdgeRef.current = false;
          fetchSurveys(st.user, true, st.currentPage, st.filterCategory, st.debouncedSearchQuery, st.activeTab, st.sortMode, st.popularMode, st.filterTag)
            .then(() => {
              if (!isDefaultTop || !hydratedSidebarFromEdgeRef.current) fetchSidebarData();
            });
        } else if (popularCountRef.current === 0) {
          fetchSidebarData();
        }
        if (isStale) lastRefreshTs = Date.now();
      }
    };
    window.addEventListener('online', handleRecover);
    window.addEventListener('pageshow', handleRecover);
    document.addEventListener('visibilitychange', handleRecover);
    return () => {
      clearTimeout(initSidebarTimer);
      clearTimeout(prefetchDetailTimer);
      clearInterval(interval);
      window.removeEventListener('online', handleRecover);
      window.removeEventListener('pageshow', handleRecover);
      document.removeEventListener('visibilitychange', handleRecover);
    };
  }, []);

  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    if (!window.history.state || !window.history.state.view) {
      const isDetail = window.location.pathname.startsWith('/s/');
      const sId = isDetail ? window.location.pathname.split('/')[2] : null;
      window.history.replaceState({ view: isDetail ? 'details' : 'list', surveyId: sId }, '', window.location.href);
    }

    const handlePopState = (e) => {
      console.log("↩️ popstate event fired!", e.state, "location:", window.location.pathname);
      lastPopStateTimeRef.current = Date.now(); // 🛡️ 戻る直後の誤爆クリック防止

      const state = e.state;
      const pathname = window.location.pathname;
      const params = new URLSearchParams(window.location.search);
      const isDetailPath = params.has('id') || params.has('s') || pathname.startsWith('/s/');

      // 🛡️ state が list、または URL が一覧パス（/）の場合は確実に一覧へ戻す！
      if (!isDetailPath || (state && state.view === 'list') || pathname === '/') {
        detailRequestIdRef.current++; // 🛡️ 進行中の詳細フェッチをすべて直ちに無効化！
        currentViewRef.current = 'list';

        setView('list');
        setCurrentSurvey(null);
        setOptions([]);
        setVotedOption(null);
        setAdjacentSurveys({ prev: null, next: null });

        // 🔗 URL からタブ・ページ状態を復元
        setSortMode(params.get('tab') || 'latest');
        const p = parseInt(params.get('page'), 10);
        setCurrentPage(!isNaN(p) && p > 0 ? p : 1);

        if (e.state && e.state.scrollY !== undefined) {
          restoreListScroll(e.state.scrollY);
        } else {
          setTimeout(() => window.scrollTo(0, 0), 20);
        }
      } else {
        currentViewRef.current = 'details';
        loadFromUrl();
      }
    };
    window.addEventListener('popstate', handlePopState);

    // 🛡️ 初回マウント時、または詳細画面にいる時のみ loadFromUrl を実行する（一覧表示中や既に同じ記事を表示中に再取得で選択肢を消さない）
    const urlParams = new URLSearchParams(window.location.search);
    const urlSurveyId = urlParams.get('id') || urlParams.get('s') || (window.location.pathname.startsWith('/s/') ? window.location.pathname.split('/')[2] : null);
    const isDetailUrl = Boolean(urlSurveyId);
    const isAlreadyShowingSameDetail = !isInitialMountRef.current && currentViewRef.current === 'details' && urlSurveyId && currentSurveyIdRef.current === String(urlSurveyId);
    if ((isInitialMountRef.current || isDetailUrl) && !isAlreadyShowingSameDetail) {
      isInitialMountRef.current = false;
      loadFromUrl();
    } else if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
    }
    return () => window.removeEventListener('popstate', handlePopState);
  }, [user]); // userが変わった時も再チェック

  const navigateTo = async (nextView, survey = null, navOptions = {}) => {
    // 🛡️ popstate直後（450ms以内）のカード誤爆クリック（マウス戻るボタンのチャタリングやスクロール復元時の飛び込み）をガード！
    if (nextView === 'details' && Date.now() - lastPopStateTimeRef.current < 450) {
      console.warn("🛑 navigateTo('details') ignored: blocked by recent popstate debounce guard.");
      return;
    }

    // 現在のスクロール位置を「しおり」として保存らび！
    const currentScroll = window.pageYOffset;

    if (nextView === 'details' && survey) {
      if (survey.visibility === 'private' && (!user || user.id !== survey.user_id)) {
        return alert('非公開です🔒');
      }

      const myDetailReqId = ++detailRequestIdRef.current;
      currentViewRef.current = 'details';

      if (view !== 'details') {
        // 📍 リストから詳細に入る時のみ、今の位置(リスト)を履歴に刻む
        listScrollRef.current = currentScroll;
        const listUrl = new URL(window.location.href);
        listUrl.searchParams.delete('id');
        listUrl.searchParams.delete('s');
        if (listUrl.pathname.startsWith('/s/')) listUrl.pathname = '/';
        const safeListUrl = (listUrl.pathname || '/') + (listUrl.search || '') + (listUrl.hash || '');
        window.history.replaceState({ ...window.history.state, view: 'list', scrollY: currentScroll }, '', safeListUrl);

        const detailUrl = new URL(window.location.href);
        detailUrl.searchParams.delete('id');
        detailUrl.searchParams.delete('s');
        detailUrl.pathname = `/s/${survey.id}`;
        const safeDetailUrl = (detailUrl.pathname || '/') + (detailUrl.search || '') + (detailUrl.hash || '');
        window.history.pushState({ view: 'details', surveyId: survey.id, fromSquare: true }, '', safeDetailUrl);
      } else {
        // 📍 既に詳細画面にいる場合(前後のアンケート遷移など)は、履歴を積み上げずURLだけ書き換える
        const wasFromSquare = window.history.state?.fromSquare;
        const detailUrl = new URL(window.location.href);
        detailUrl.searchParams.delete('id');
        detailUrl.searchParams.delete('s');
        detailUrl.pathname = `/s/${survey.id}`;
        const safeDetailUrl = (detailUrl.pathname || '/') + (detailUrl.search || '') + (detailUrl.hash || '');
        window.history.replaceState({ view: 'details', surveyId: survey.id, fromSquare: wasFromSquare }, '', safeDetailUrl);
      }

      const isSameSurvey = currentSurveyIdRef.current === String(survey.id);
      setView('details');
      if (!isSameSurvey) {
        setOptions([]);
        setOptionsLoadError(false);
        setVotedOption(null);
      }
      setCurrentSurvey(survey);
      setAdjacentSurveys({ prev: null, next: null });
      setIsTimeUp(survey.deadline && new Date(survey.deadline) < new Date());

      // 🏆 選択肢は fullSv 等を待たずに並列・リトライ付きで即取得するらび！
      (async () => {
        try {
          const { options: cleanOpts, error: optError } = await fetchOptionsWithRetry(survey.id);
          if (myDetailReqId !== detailRequestIdRef.current || currentViewRef.current !== 'details') return;
          if (optError || !cleanOpts) {
            console.error("❌ navigateTo: Fetching options failed:", optError);
            setOptions(prev => {
              if (prev.length === 0) setOptionsLoadError(true);
              return prev;
            });
            return;
          }
          setOptions(cleanOpts);
          setOptionsLoadError(false);
          let storedVote = localStorage.getItem(`voted_survey_${survey.id}`);
          if (storedVote && cleanOpts.length > 0 && !cleanOpts.some(o => String(o.id) === String(storedVote))) {
            localStorage.removeItem(`voted_survey_${survey.id}`);
            storedVote = null;
            setWatchedIds(prev => {
              const next = prev.filter(id => String(id) !== String(survey.id));
              localStorage.setItem('watched_surveys', JSON.stringify(next));
              return next;
            });
          }
          setVotedOption(storedVote);
          const realVotes = cleanOpts.reduce((sum, o) => sum + (o.votes || 0), 0);
          if (survey.total_votes !== realVotes) {
            console.warn(`⚠️ 投票数のズレを検知: DB[${survey.total_votes}] vs 実際[${realVotes}]。自動修復します...`);
            supabase.from('surveys').update({ total_votes: realVotes }).eq('id', survey.id).then();
            setCurrentSurvey(prev => prev && prev.id === survey.id ? { ...prev, total_votes: realVotes } : prev);
            setSurveys(prev => prev.map(s => s.id === survey.id ? { ...s, total_votes: realVotes } : s));
            setPopularSurveys(prev => prev.map(s => s.id === survey.id ? { ...s, total_votes: realVotes } : s));
          }
        } catch (err) {
          console.error("❌ navigateTo: options fetch error:", err);
        }
      })();

      (async () => {
        if (!survey.created_at || survey.description === undefined) {
          const { data: fullSv } = await supabase.from('surveys').select('id,title,description,category,tags,visibility,image_url,likes_count,total_votes,is_official,created_at,deadline,source_published_at,view_count,comment_count').eq('id', survey.id).maybeSingle();
          if (myDetailReqId !== detailRequestIdRef.current || currentViewRef.current !== 'details') return;
          if (fullSv) {
            const mappedSv = applySakuraStats(fullSv);
            setCurrentSurvey(mappedSv);
            survey = mappedSv;
            setIsTimeUp(mappedSv.deadline && new Date(mappedSv.deadline) < new Date());
          }
        }
        try {
          const [prevRes, nextRes] = await Promise.all([
            supabase.from('surveys').select('id,title,description,category,tags,visibility,image_url,likes_count,total_votes,is_official,created_at,deadline,source_published_at,view_count,comment_count').eq('visibility', 'public').lt('created_at', survey.created_at).order('created_at', { ascending: false }).limit(1).maybeSingle(),
            supabase.from('surveys').select('id,title,description,category,tags,visibility,image_url,likes_count,total_votes,is_official,created_at,deadline,source_published_at,view_count,comment_count').eq('visibility', 'public').gt('created_at', survey.created_at).order('created_at', { ascending: true }).limit(1).maybeSingle()
          ]);
          if (myDetailReqId !== detailRequestIdRef.current || currentViewRef.current !== 'details') return;
          setAdjacentSurveys({ prev: prevRes.data, next: nextRes.data });
        } catch { }
      })();

      // 閲覧数カウントアップ
      const viewKey = `last_view_${survey.id}`;
      const lastView = parseInt(localStorage.getItem(viewKey) || '0', 10);
      if (Date.now() - lastView > VIEW_COOLDOWN_MS) {
        localStorage.setItem(viewKey, Date.now().toString());
        grantActionExp('view', survey.id); // 🌟 みんクエEXP付与
        supabase.rpc('increment_survey_view', { survey_id_arg: survey.id }).then(({ data: newViews }) => {
          if (myDetailReqId !== detailRequestIdRef.current || currentViewRef.current !== 'details') return;
          if (newViews !== undefined) {
            setCurrentSurvey(prev => prev && prev.id === survey.id ? { ...prev, view_count: prev.view_count + 1 } : prev);
            setSurveys(prev => prev.map(s => s.id === survey.id ? { ...s, view_count: s.view_count + 1 } : s));
          }
        });
      }
      return;
    } else if (nextView === 'list') {
      // 🛡️ 進行中の詳細フェッチをすべて直ちに無効化！
      detailRequestIdRef.current++;
      currentViewRef.current = 'list';

      // 🏘️ 広場に戻る: id / s パラメータを消去し、URLを安全に更新
      const url = new URL(window.location.href);
      url.searchParams.delete('id');
      url.searchParams.delete('s');
      if (url.pathname.startsWith('/s/')) url.pathname = '/';
      const safeListUrl = (url.pathname || '/') + (url.search || '') + (url.hash || '');

      try {
        window.history.pushState({ view: 'list' }, '', safeListUrl);
      } catch (e) {
        console.warn('history.pushState failed:', e);
      }

      // 確実にリスト表示に切り替える
      setCurrentSurvey(null);
      setAdjacentSurveys({ prev: null, next: null });
      setView('list');

      // 📍 「一覧に戻る」ボタンの場合は、記事を開いた直前の位置に戻す。それ以外(ロゴ・タグ・フッター等)はTOPの一番上へ
      if (navOptions.restoreScroll && listScrollRef.current > 0) {
        restoreListScroll(listScrollRef.current);
      } else {
        window.scrollTo(0, 0);
      }
      return;
    }
    currentViewRef.current = nextView;
    setView(nextView);
  };

  // 🔄 検索クエリの連打（ガタつき）を防ぐためのデバウンス処理らび！
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(searchQuery);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 300); // 300ms待ってから反映するらび！
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // 🔍 検索時に「どこに何件あるか」をサクッと調査する魔法（受付中が0件でアーカイブにヒットがある場合は自動でアーカイブタブへ切り替えるらび！）
  const autoSwitchedToEndedRef = useRef(false);
  useEffect(() => {
    let cancelled = false;
    async function fetchSearchDiscovery() {
      if (!debouncedSearchQuery.trim()) {
        setSearchStats({ categories: {}, official: 0, user: 0, sortModes: { today: 0, latest: 0, ended: 0, popular: 0 } });
        if (autoSwitchedToEndedRef.current) {
          autoSwitchedToEndedRef.current = false;
          setSortMode('latest');
        }
        return;
      }

      const q = debouncedSearchQuery.trim();
      // ⚡ 検索時は、まず全体（全タブ・全期間）から軽量カラムのみでHIT数を確認するらび！（巨大なdescriptionはセレクトせず通信量を98%削減）
      let dQuery = supabase.from('surveys').select('category, is_official, created_at, deadline').eq('visibility', 'public');
      dQuery = dQuery.or(`title.ilike.%${q}%,description.ilike.%${q}%,tags.cs.{"${q}"}`);

      const { data, error } = await dQuery;
      if (cancelled) return;
      if (!error && data) {
        const now = new Date();
        const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        const stats = data.reduce((acc, s) => {
          const cat = s.category || 'その他';
          acc.categories[cat] = (acc.categories[cat] || 0) + 1;
          acc.categories['すべて'] = (acc.categories['すべて'] || 0) + 1;

          const createdAt = new Date(s.created_at);
          const dline = s.deadline ? new Date(s.deadline) : null;
          const isEnded = (dline && dline < now) || (createdAt < thirtyDaysAgo);

          // 📅 各ソートモードでのカウント＆タブ別公式/ユーザー件数
          if (isEnded) {
            acc.sortModes.ended++;
            if (s.is_official) acc.officialByMode.ended++;
            else acc.userByMode.ended++;
          } else {
            if (createdAt >= twentyFourHoursAgo) {
              acc.sortModes.today++;
              if (s.is_official) acc.officialByMode.today++;
              else acc.userByMode.today++;
            }
            acc.sortModes.latest++;
            acc.sortModes.popular++;
            if (s.is_official) {
              acc.officialByMode.latest++;
              acc.officialByMode.popular++;
            } else {
              acc.userByMode.latest++;
              acc.userByMode.popular++;
            }
          }

          if (s.is_official) acc.official++;
          else acc.user++;

          return acc;
        }, {
          categories: {},
          official: 0,
          user: 0,
          sortModes: { today: 0, latest: 0, ended: 0, popular: 0 },
          officialByMode: { today: 0, latest: 0, ended: 0, popular: 0 },
          userByMode: { today: 0, latest: 0, ended: 0, popular: 0 }
        });
        setSearchStats(stats);

        // 📁 受付中（新着順・今日の話題・人気）が0件で、アーカイブ（終了分）にヒットがある場合は自動でアーカイブタブに切り替えるらび！
        let targetMode = sortMode;
        if ((sortMode === 'latest' || sortMode === 'today' || sortMode === 'popular') && stats.sortModes[sortMode] === 0 && stats.sortModes.ended > 0) {
          autoSwitchedToEndedRef.current = true;
          targetMode = 'ended';
          setSortMode('ended');
        }

        // 📝 検索中は現在のソートタブの数字にピタッと合わせるらび！
        const modeOffCount = stats.officialByMode[targetMode] !== undefined ? stats.officialByMode[targetMode] : stats.official;
        const modeUserCount = stats.userByMode[targetMode] !== undefined ? stats.userByMode[targetMode] : stats.user;
        setTotalOfficialCount(modeOffCount);
        setTotalUserCount(modeUserCount);
      }
    }
    fetchSearchDiscovery();
    return () => { cancelled = true; };
  }, [debouncedSearchQuery]);

  // 🔄 ページやフィルタが変わったら再取得するらび！（公開タブでは user?.id の遅れての確定で二重通信・スケルトン再表示を起こさない）
  const latestFilterStateRef = useRef({});
  latestFilterStateRef.current = { user, currentPage, filterCategory, debouncedSearchQuery, activeTab, sortMode, popularMode, filterTag };

  useEffect(() => {
    fetchSurveys(user, false, currentPage, filterCategory, debouncedSearchQuery, activeTab, sortMode, popularMode, filterTag);
  }, [currentPage, filterCategory, debouncedSearchQuery, activeTab, sortMode, popularMode, filterTag]);

  // 👤 マイページ表示中のみ、ユーザー情報が確定したタイミングで再取得する
  useEffect(() => {
    if (sortMode === 'mine' && user?.id) {
      fetchSurveys(user, false, currentPage, filterCategory, debouncedSearchQuery, activeTab, sortMode, popularMode, filterTag);
    }
  }, [user?.id]);

  // 🛡️ Supabase Disk IO 節約のため、トップページ常時の postgres_changes 監視は廃止（初回・更新ボタン・タブ復帰時に最新取得）


  // 📡 サイドバー用の派生データ（※以前はここで計算していたが、グローバル取得に移行したためお役御免らび！）
  /*
  const { liveSurveys_derived, popularSurveys_derived, endingSoonSurveys_derived } = useMemo(() => {
    ...
  }, [surveys]);
  */

  // 旧 refreshSidebar はお役御免らび！
  // useEffect(() => { refreshSidebar(); }, []);

  const handleStartSurvey = async () => {
    // 🛡️ 暴発防止ガード: 明示的に view が 'create' の時だけ動くようにするらび！
    if (view !== 'create') {
      console.warn("🚫 handleStartSurvey: Blocked because view is not 'create'. Current view:", view);
      return;
    }
    if (!user) return alert('ログインが必要です！');
    if (!checkRateLimit()) return; // 🛡️ 連投チェック

    // 🛡️ 1日の投稿上限チェック (DB)
    if (!isAdmin) {
      setIsLoading(true);
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count: dailyCount, error: countErr } = await supabase
        .from('surveys')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .gte('created_at', twentyFourHoursAgo);
      setIsLoading(false);

      if (countErr) {
        console.error("Rate limit check error:", countErr);
        return alert('サーバーエラーが発生しました。もう一度お試しください。');
      }

      if (dailyCount >= 10) {
        return alert('🚨 1日に作成できるアンケートは最大10件までです！（スパム・サーバーダウン防止のため制限しています。明日また作ってね🐰💦）');
      }
    }
    if (!surveyTitle.trim()) return alert('お題（タイトル）を入力してください✨');
    if (!surveyCategory) return alert('カテゴリを選択してください🍜');

    const validOptions = setupOptions.map(opt => opt.trim()).filter(Boolean);
    if (validOptions.length < 2) return alert('投票項目は2つ以上入力してください🗳️');

    if (hasNGWord(surveyTitle) || validOptions.some(hasNGWord) || surveyTags.some(hasNGWord)) {
      return alert('NGワードが含まれているため作成できません。言葉遣いに気をつけてね🐰');
    }

    if (!deadline) return alert('⏰ いつまでアンケートを取るか、締切日時を設定してください！');

    const finalImage = surveyImage.trim(); // 自動セットを廃止

    // 📺 動画（YouTube/ニコニコ）の処理
    let processedImage = finalImage;
    if (surveyYoutube.trim()) {
      const parts = surveyYoutube.trim().split(/[\s,]+/).filter(Boolean);
      const videoEntries = parts.map(part => {
        const ytId = extractYoutubeId(part);
        const nicoId = extractNicoId(part);
        if (ytId && (part.includes('youtube.com') || part.includes('youtu.be') || !nicoId)) {
          return `yt:${ytId}`;
        } else if (nicoId) {
          return `nico:${nicoId}`;
        }
        return null;
      }).filter(Boolean);

      if (videoEntries.length > 0) {
        processedImage = videoEntries.join(',');
      }
    }

    const finalDeadline = new Date(`${deadline}:00+09:00`).toISOString();
    const { data, error } = await supabase.from('surveys').insert([{
      title: surveyTitle,
      deadline: finalDeadline,
      user_id: user.id,
      image_url: processedImage,
      category: surveyCategory,
      visibility: surveyVisibility,
      tags: surveyTags,
      description: surveyAnswer.trim()
        ? `${surveyDescription.trim()}\n\n[[SECRET_ANSWER:${surveyAnswer.trim()}]]`
        : surveyDescription.trim() // 📝 解説文と正解を統合して保存らび！
    }]).select();
    if (error) {
      alert('公開に失敗しました。エラー: ' + error.message);
      return;
    }
    updateRateLimit(); // 🛡️ 作成時間を記録
    await supabase.from('options').insert(validOptions.map(name => ({ name, votes: 0, survey_id: data[0].id })));

    // 🎉 アンケート作成ボーナス（スパム防止のためチケは無し、EXPのみ）
    addExp(10);

    // 全ての状態をリセット
    setSurveyTitle('');
    setSurveyCategory('');
    setSurveyImage('');
    setSurveyYoutube('');
    setSurveyDescription(''); // 📝 リセット
    setSurveyAnswer(''); // 🧩 リセット
    setSetupOptions(['', '']);
    setShowAnswerInput(false);
    setSurveyTags([]);
    setDeadline('');
    setSurveyVisibility('public');

    navigateTo('details', data[0]);
    fetchSurveys(user, true); // 裏側でリストを最新にしておくらび！
  };

  const handleVote = async (optionId) => {
    if (isVotingProcessingRef.current) return; // 🛡️ 魔法の最中は受け付けないらび！
    const targetId = typeof optionId === 'object' ? optionId.id : optionId;
    const option = options.find(o => o.id === targetId) || (typeof optionId === 'object' && optionId !== null ? optionId : null);
    if (!option || isTimeUp || votedOption) return;

    isVotingProcessingRef.current = true; // 🚧 ガード開始！
    grantActionExp('vote', currentSurvey.id); // 🌟 みんクエEXP付与

    // 第一号特権アニメーション 🎉
    const totalVotesBefore = options.reduce((sum, opt) => sum + (opt.votes || 0), 0);
    if (totalVotesBefore === 0) {
      fireConfetti({
        particleCount: 200,
        spread: 120,
        origin: { y: 0.5 },
        colors: ['#FFD700', '#FFA500', '#FF4500', '#00FA9A', '#1E90FF', '#FF69B4']
      });
    }

    // 🏎️ 楽観的UI更新: 瞬時に反映させるらび！
    localStorage.setItem(`voted_survey_${currentSurvey.id}`, String(option.id));
    setVotedOption(String(option.id));

    // ⭐ 投票したアンケートを自動で「ウォッチ中」にも追加するらび！
    setWatchedIds(prev => {
      if (prev.some(id => String(id) === String(currentSurvey.id))) return prev;
      const next = [Number(currentSurvey.id) || currentSurvey.id, ...prev];
      localStorage.setItem('watched_surveys', JSON.stringify(next));
      return next;
    });

    // 🏆 経験値を付与！
    addExp(10);

    // 🎉 紙吹雪エフェクト！キモチイイ！！
    fireConfetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#7c3aed', '#ec4899', '#fcd34d', '#3b82f6', '#10b981'],
      zIndex: 9999
    });

    const currentTotal = (currentSurvey.total_votes || 0) + 1;
    const existsInOptions = options.some(o => o.id === option.id);
    const baseOptions = existsInOptions ? options : [...options, option];
    const updatedOptions = baseOptions.map(o => o.id === option.id ? { ...o, votes: (o.votes || 0) + 1 } : o);
    const updatedSurvey = {
      ...currentSurvey,
      total_votes: currentTotal,
      options: updatedOptions
    };

    setOptions(updatedOptions);
    setCurrentSurvey(updatedSurvey);
    setTotalVotes(prev => (Number(prev) || 0) + 1);
    const mapper = s => String(s.id) === String(currentSurvey.id) ? updatedSurvey : s;
    setSurveys(prev => prev.map(mapper));
    setPopularSurveys(prev => prev.map(mapper));

    // 📊 GA4 キーイベント: 投票成功！らび！
    if (window.gtag) {
      window.gtag('event', 'vote_survey', {
        'survey_id': currentSurvey.id,
        'survey_title': currentSurvey.title,
        'option_name': (option.name || option.text || '').replace(/^\u200B/, '')
      });
    }

    // 🛡️ ガード開始 (15秒間、DBの反映遅延による巻き戻りを防ぐらび！)
    manualUpdatesRef.current[String(currentSurvey.id)] = Date.now();

    // 📣 広場のタイムライン（速報タブ）に「〜の記事に投票されました」とお知らせ！
    try {
      const rawTitle = String(currentSurvey.title || 'アンケート').replace(/\s+/g, ' ').trim();
      const shortTitle = rawTitle.length > 32 ? rawTitle.slice(0, 32) + '…' : rawTitle;
      supabase.from('timeline_posts').insert([{
        name: 'みんアケ速報',
        avatar: '🗳️',
        content: `【投票速報】「${shortTitle}」に1票が入りました！🗳️✨[[SURVEY_ID:${currentSurvey.id}]]`
      }]).then(({ error: announceErr }) => {
        if (announceErr) console.warn('vote announce skipped:', announceErr.message);
      });
    } catch (e) {
      console.warn('vote announce error:', e);
    }

    // 🆙 裏側でDBへ反映（非同期）
    supabase.rpc('increment_survey_vote', {
      survey_id_arg: currentSurvey.id,
      option_id_arg: option.id
    }).then(({ data: serverTotal, error: voteError }) => {
      isVotingProcessingRef.current = false; // ✅ 終わったらガードを解くらび！
      if (voteError) {
        console.error("❌ Vote update error:", voteError);
      } else if (serverTotal !== undefined) {
        // 🏆 サーバーの最新合計値で最終同期
        const finalMapper = s => String(s.id) === String(currentSurvey.id) ? { ...s, total_votes: serverTotal } : s;
        setSurveys(prev => prev.map(finalMapper));
        setPopularSurveys(prev => prev.map(finalMapper));
        setCurrentSurvey(prev => prev && String(prev.id) === String(currentSurvey.id) ? { ...prev, total_votes: serverTotal } : prev);
      }
    });
  };

  // ➕ みんなが自分の選択肢を追加できる参加型機能（追加後に好きな選択肢へ投票できるらび！）
  const handleAddCustomOption = async (customText) => {
    if (!currentSurvey || isTimeUp || isVotingProcessingRef.current) return false;
    const cleanText = (customText || '').trim().replace(/^[1-9１-９][.．\s]+/, '').trim();
    if (!cleanText) {
      alert('追加したい選択肢を入力してね🐰🥕');
      return false;
    }
    if (cleanText.length > 35) {
      alert('選択肢は35文字以内で入力してね🐰🥕');
      return false;
    }
    if (/https?:\/\/|www\./i.test(cleanText)) {
      alert('選択肢にURLは入れられないよ🐰💦');
      return false;
    }
    if (hasNGWord(cleanText)) {
      alert('ちくちく言葉やNGワードが含まれているみたい。やさしい言葉で書いてね🐰🥕');
      return false;
    }
    if (options.length >= 24) {
      alert('このアンケートの選択肢追加枠（最大24個まで）はいっぱいだよ🐰💦');
      return false;
    }
    const isDuplicate = options.some(o => {
      const existingClean = (o.name || '').replace(/^\u200B/, '').replace(/^[1-9１-９][.．\s]+/, '').trim().toLowerCase();
      return existingClean === cleanText.toLowerCase();
    });
    if (isDuplicate) {
      alert('同じ選択肢がすでにあるみたい！そっちにポチッと投票してね🐰✨');
      return false;
    }

    isVotingProcessingRef.current = true;
    try {
      // \u200B（ゼロ幅スペース）を先頭に付与して「みんなが追加した選択肢」として識別可能にするらび！
      const { data: insertedOpt, error: insertError } = await supabase
        .from('options')
        .insert([{ survey_id: currentSurvey.id, name: `\u200B${cleanText}`, votes: 0 }])
        .select()
        .single();

      if (insertError || !insertedOpt) {
        console.error('❌ Custom option insert error:', insertError);
        isVotingProcessingRef.current = false;
        alert('選択肢の追加に失敗しちゃった…通信環境を確認してもう一度試してみてね🐰💦');
        return false;
      }

      manualUpdatesRef.current[String(currentSurvey.id)] = Date.now();
      setOptions(prev => prev.some(o => o.id === insertedOpt.id) ? prev : [...prev, insertedOpt]);

      // 自分が追加した選択肢IDを記録（バッジ・削除判定用）
      try {
        const myAdded = JSON.parse(localStorage.getItem('my_added_options') || '[]');
        if (!myAdded.includes(insertedOpt.id)) {
          localStorage.setItem('my_added_options', JSON.stringify([...myAdded, insertedOpt.id]));
        }
      } catch { }

      // 選択肢追加ボーナスEXP (+5)
      addExp(5);

      isVotingProcessingRef.current = false;
      return true;
    } catch (err) {
      console.error('❌ handleAddCustomOption exception:', err);
      isVotingProcessingRef.current = false;
      return false;
    }
  };

  const handleDeleteCustomOption = async (opt) => {
    if (!currentSurvey || !opt) return;
    let myAdded = [];
    try {
      myAdded = JSON.parse(localStorage.getItem('my_added_options') || '[]');
    } catch { }
    const isMyAdded = myAdded.includes(opt.id);
    const canDelete = isMyAdded || isAdmin || (user && currentSurvey.user_id === user.id);
    if (!canDelete) return;
    const cleanLabel = String(opt.name || '').replace(/^\u200B+/, '').trim();
    if (!window.confirm(`追加された選択肢「${cleanLabel}」を削除しますか？🐰`)) return;

    manualUpdatesRef.current[String(currentSurvey.id)] = Date.now();
    const { data, error } = await supabase
      .from('options')
      .update({ name: '[[DELETED]]', votes: 0 })
      .eq('id', opt.id)
      .select();

    if (error || !data || data.length === 0) {
      console.error('❌ Custom option delete error:', error);
      alert('選択肢の削除に失敗しました🐰💦');
      return;
    }

    try {
      localStorage.setItem('my_added_options', JSON.stringify(myAdded.filter(id => id !== opt.id)));
      if (String(votedOption) === String(opt.id)) {
        localStorage.removeItem(`voted_survey_${currentSurvey.id}`);
        setVotedOption(null);
        setWatchedIds(prev => {
          const next = prev.filter(id => String(id) !== String(currentSurvey.id));
          localStorage.setItem('watched_surveys', JSON.stringify(next));
          return next;
        });
      }
    } catch { }

    const nextOpts = options.filter(o => o.id !== opt.id);
    const newTotal = nextOpts.reduce((sum, o) => sum + (Number(o.votes) || 0), 0);
    setOptions(nextOpts);
    setCurrentSurvey(prev => prev ? { ...prev, total_votes: newTotal } : prev);
    setSurveys(prev => prev.map(s => String(s.id) === String(currentSurvey.id) ? { ...s, total_votes: newTotal } : s));
    await supabase.from('surveys').update({ total_votes: newTotal }).eq('id', currentSurvey.id);
  };

  const handleLikeSurvey = async () => {
    if (!currentSurvey) return;

    // 🛡️ ガード開始 (15秒間、DBの反映遅延による巻き戻りを防ぐらび！)
    manualUpdatesRef.current[String(currentSurvey.id)] = Date.now();

    const isLiked = likedSurveys.some(id => String(id) === String(currentSurvey.id));
    const newLikesCount = isLiked
      ? Math.max(0, (currentSurvey.likes_count || 0) - 1)
      : (currentSurvey.likes_count || 0) + 1;

    // 🏎️ UIを先に更新（楽観的UI更新）
    const mapper = s => String(s.id) === String(currentSurvey.id) ? { ...s, likes_count: newLikesCount } : s;
    setCurrentSurvey(prev => prev && String(prev.id) === String(currentSurvey.id) ? { ...prev, likes_count: newLikesCount } : prev);
    setSurveys(prev => prev.map(mapper));
    setPopularSurveys(prev => prev.map(mapper));

    const newLikedIds = isLiked
      ? likedSurveys.filter(id => String(id) !== String(currentSurvey.id))
      : [...likedSurveys, String(currentSurvey.id)];
    setLikedSurveys(newLikedIds);
    localStorage.setItem('liked_surveys', JSON.stringify(newLikedIds));

    // 🛡️ DBを更新：RPC（Security Definer ＆ 最新のいいね数を返すらび！）
    const { data: serverLikes, error: likeError } = await supabase.rpc('increment_survey_like', {
      survey_id_arg: currentSurvey.id,
      increment_val: isLiked ? -1 : 1
    });
    if (likeError) {
      console.error("❌ Like increment error:", likeError);
    } else {
      console.log("✅ Like increment success (New Likes):", serverLikes);
      // 🏆 サーバーからの返り値 (serverLikes) は生のDB値なので、
      // サクラで盛った表示値 (likes_count) を上書きすると表示が減ってしまうらび！
      // なので、楽観的UI更新の値をそのまま信じて何もしないのが正解らび！
    }
  };

  const handleSurveyReaction = async (stampId) => {
    if (!currentSurvey) return;

    // 🛡️ ガード開始 (15秒間ラグを防ぐ)
    manualUpdatesRef.current[String(currentSurvey.id)] = Date.now();

    // 1. 現在のタグから、該当するスタンプタグを探して更新
    let found = false;
    const currentTags = currentSurvey.tags || [];
    const newTags = currentTags.map(t => {
      if (t.startsWith(`_STAMP:${stampId}:`)) {
        found = true;
        const count = parseInt(t.split(':')[2]) || 0;
        return `_STAMP:${stampId}:${count + 1}`;
      }
      return t;
    });

    if (!found) {
      newTags.push(`_STAMP:${stampId}:1`);
    }

    // 2. 楽観的UI更新
    const updatedSurvey = { ...currentSurvey, tags: newTags };
    setCurrentSurvey(updatedSurvey);
    const mapper = s => String(s.id) === String(currentSurvey.id) ? updatedSurvey : s;
    setSurveys(prev => prev.map(mapper));
    setPopularSurveys(prev => prev.map(mapper));

    // 3. DB更新 (タグ更新と同じ権限設定が適用されるらび！)
    const { data, error } = await supabase.from('surveys').update({ tags: newTags }).eq('id', currentSurvey.id).select('tags');
    if (error) {
      console.error("❌ Stamp update error:", error);
    } else if (data && data.length > 0) {
      // 成功したら最新のタグで同期
      const finalSurvey = { ...currentSurvey, tags: data[0].tags };
      setCurrentSurvey(finalSurvey);
      const finalMapper = s => String(s.id) === String(currentSurvey.id) ? finalSurvey : s;
      setSurveys(prev => prev.map(finalMapper));

      // ✨ おりぴさんリクエスト: 「ふわっ」とアイコンが浮き出る演出を発火させるらび！
      setLastReactionEvent({ stampId, timestamp: Date.now() });
    }
  };

  const toggleWatch = (e, id) => {
    e.stopPropagation();
    const exists = watchedIds.some(v => String(v) === String(id));
    const newIds = exists ? watchedIds.filter(v => String(v) !== String(id)) : [Number(id) || id, ...watchedIds];
    setWatchedIds(newIds);
    localStorage.setItem('watched_surveys', JSON.stringify(newIds));
  };

  // 🗑️ アンケートを削除する（オーナーまたは管理者）
  const handleDeleteSurvey = async (surveyId) => {
    if (!window.confirm('本当に削除しますか？この操作は元に戻せません。')) return;

    setIsActionLoading(true);
    // 関連データを順番に削除（コメント -> 選択肢 -> アンケート本体）
    await supabase.from('comments').delete().eq('survey_id', surveyId);
    await supabase.from('options').delete().eq('survey_id', surveyId);
    const { error } = await supabase.from('surveys').delete().eq('id', surveyId);
    setIsActionLoading(false);

    if (error) {
      console.error("Survey delete error:", error);
      alert('😿 アンケートの削除に失敗しました。');
    } else {
      try {
        localStorage.removeItem(`voted_survey_${surveyId}`);
      } catch { }
      setWatchedIds(prev => {
        const next = prev.filter(id => String(id) !== String(surveyId));
        try {
          localStorage.setItem('watched_surveys', JSON.stringify(next));
        } catch { }
        return next;
      });
      setSurveys(prev => prev.filter(s => s.id !== surveyId));
      navigateTo('list');
      alert('🗑️ アンケートを完全に削除しました！');
    }
  };

  // 📝 内容（タイトル・説明文）を更新する（オーナーまたは管理者）
  const handleUpdateContent = async (newTitle, newDescription) => {
    if (!currentSurvey || !user || (!isAdmin && currentSurvey.user_id !== user.id)) return;
    manualUpdatesRef.current[String(currentSurvey.id)] = Date.now();
    setIsActionLoading(true);
    const { data, error } = await supabase.from('surveys').update({ title: newTitle, description: newDescription }).eq('id', currentSurvey.id).select();
    setIsActionLoading(false);
    if (error) {
      console.error("Update content error:", error);
      return alert('更新に失敗しました');
    }
    const merged = { ...currentSurvey, ...data[0] };
    setCurrentSurvey(merged);
    setSurveys(prev => prev.map(s => String(s.id) === String(currentSurvey.id) ? { ...s, ...merged } : s));
    alert('アンケート内容を更新しました！');
  };

  // 🔄 公開設定を変更する（オーナーまたは管理者）
  const handleUpdateVisibility = async (newVisibility) => {
    if (!currentSurvey || !user || (!isAdmin && currentSurvey.user_id !== user.id)) return;
    manualUpdatesRef.current[String(currentSurvey.id)] = Date.now(); // 🛡️ ガード開始 (15秒)
    setIsActionLoading(true);
    const { data, error } = await supabase.from('surveys').update({ visibility: newVisibility }).eq('id', currentSurvey.id).select();
    setIsActionLoading(false);
    if (error) {
      console.error("Update visibility error:", error);
      return alert('変更に失敗しましたらび...');
    }
    if (!data || data.length === 0) {
      console.warn("Update visibility failed: No data returned. Possible RLS issue.", { userId: user.id, surveyId: currentSurvey.id });
      return alert('😿 保存が反映されませんでした。権限の不具合かもしれません。');
    }
    const merged = { ...currentSurvey, ...data[0] };
    setCurrentSurvey(merged);
    setSurveys(prev => prev.map(s => String(s.id) === String(currentSurvey.id) ? { ...s, ...merged } : s));
    alert(`公開設定を「${newVisibility}」に変更しました！`);
    // fetchSurveys(user); // 🏎️ リロードを防ぐためにコメントアウトまたは削除
  };

  // 🏷️ カテゴリを変更する（オーナーまたは管理者）
  const handleUpdateCategory = async (newCategory) => {
    if (!currentSurvey || !user || (!isAdmin && currentSurvey.user_id !== user.id)) return;
    manualUpdatesRef.current[String(currentSurvey.id)] = Date.now(); // 🛡️ ガード開始 (15秒)
    setIsActionLoading(true);
    const { data, error } = await supabase.from('surveys').update({ category: newCategory }).eq('id', currentSurvey.id).select();
    setIsActionLoading(false);
    if (error) {
      console.error("Update category error:", error);
      return alert('😿 カテゴリの変更に失敗しました。');
    }
    if (!data || data.length === 0) {
      console.warn("Update category failed: No data returned.", { userId: user.id, surveyId: currentSurvey.id });
      return alert('😿 カテゴリ保存が反映されませんでした。');
    }
    const merged = { ...currentSurvey, ...data[0] };
    setCurrentSurvey(merged);
    setSurveys(prev => prev.map(s => String(s.id) === String(currentSurvey.id) ? { ...s, ...merged } : s));
    setIsEditingCategory(false);
    alert(`🏷️ カテゴリを「${newCategory}」に変更しましたらびっ！`);
    fetchSurveys(user, true); // 🏎️ サイレントに最新化
  };

  // 🏷️ タグを更新する（だれでも編集可能だが、ロックされたタグは保護する）
  const handleUpdateTags = async () => {
    if (!currentSurvey || !user) return;
    manualUpdatesRef.current[String(currentSurvey.id)] = Date.now(); // 🛡️ ガード開始
    setIsActionLoading(true);

    const inputTags = tagEditValue.split(/[,、，\s\n]+/).map(t => t.trim()).filter(t => t !== "");
    // 🎨 スタンプタグを保護（通常の編集では見えないようにしつつ維持するらび！）
    const existingStamps = (currentSurvey.tags || []).filter(t => t.startsWith('_STAMP:'));
    let finalTags = [...inputTags, ...existingStamps];

    // 🔒 ロック管理
    if (!isAdmin && currentSurvey.user_id !== user.id) {
      // 一般ユーザーの場合：
      // 1. 既存のロックタグを強制的に維持する
      const existingLocked = (currentSurvey.tags || []).filter(t => t.startsWith('[L]'));
      existingLocked.forEach(lt => {
        if (!finalTags.includes(lt)) {
          finalTags.push(lt); // 消されてたら戻す
        }
      });
      // 2. 新しく [L] をつけることは禁止（勝手にロックさせない）
      finalTags = finalTags.map(t => t.startsWith('[L]') && !existingLocked.includes(t) ? t.replace(/^\[L\]/, '') : t);
    }

    const { data, error } = await supabase.from('surveys').update({ tags: finalTags }).eq('id', currentSurvey.id).select();
    setIsActionLoading(false);

    if (error) {
      console.error("Update tags error:", error);
      return alert('😿 タグの更新に失敗しました。');
    }
    if (!data || data.length === 0) {
      return alert('😿 タグ保存が反映されませんでした。');
    }

    const merged = { ...currentSurvey, ...data[0] };
    setCurrentSurvey(merged);
    setSurveys(prev => prev.map(s => String(s.id) === String(currentSurvey.id) ? { ...s, ...merged } : s));
    setIsEditingTags(false);
    alert('🏷️ タグを更新しましたらびっ！');
    fetchSurveys(user, true);
  };


  // 📩 お問い合わせをDBに保存する
  const handleSubmitInquiry = async () => {
    if (!contactMessage.trim()) return alert('内容を入力してください');
    setIsSendingInquiry(true);

    try {
      // 1. Supabase DBに保存
      const { error: dbError } = await supabase.from('inquiries').insert([{
        type: contactType,
        email: contactEmail,
        message: contactMessage
      }]);
      if (dbError) throw dbError;

      // 2. EmailJSでGmail通知を送信
      const serviceId = 'service_mkhbkz3';
      const templateId = 'template_4wpor27';
      const publicKey = 'wEjNAL8NrmlxBHc6k';

      // 🚀 動的インポートに変更して初期バンドルサイズを削減らび！
      const emailjsModule = await import('@emailjs/browser');
      const emailjs = emailjsModule.default;
      emailjs.init(publicKey);

      try {
        await emailjs.send(
          serviceId,
          templateId,
          {
            from_name: contactEmail || '匿名ユーザー',
            inquiry_type: contactType,
            message: contactMessage,
            reply_to: contactEmail
          }
        );
      } catch (e) {
        // エラーがあってもDBには保存されているので続行
      }

      alert('お問い合わせありがとうございます！内容を確認次第、順次対応させていただきます。😊');
      setContactMessage('');
      setContactEmail('');
      setShowingContact(false);
    } catch (error) {
      if (window.confirm('システムへの直接送信に失敗しました。従来のメールソフトを起動しますか？')) {
        const subject = encodeURIComponent(`[アンケート広場] ${contactType}`);
        const body = encodeURIComponent(`種別：${contactType}\n返信先：${contactEmail || 'なし'}\n\n${contactMessage}`);
        window.open(`mailto:contact@olipi.dev?subject=${subject}&body=${body}`);
        setShowingContact(false);
      }
    } finally {
      setIsSendingInquiry(false);
    }
  };

  // 📸 結果をテキスト化してシェア（X対応コンパクト版）
  const handleShareResult = (type) => {
    const bar = (perc) => {
      const filled = Math.round(perc / 20); // 5マス
      return '█'.repeat(filled) + '░'.repeat(5 - filled);
    };
    const title = currentSurvey.title.length > 50
      ? currentSurvey.title.substring(0, 50) + '...'
      : currentSurvey.title;
    const lines = options.map((opt, index) => {
      const perc = currentSurvey.total_votes > 0 ? Math.round((opt.votes / currentSurvey.total_votes) * 100) : 0;
      const cleanOptName = (opt.name || '').replace(/^\u200B/, '');
      const name = cleanOptName.length > 8 ? cleanOptName.slice(0, 8) + '…' : cleanOptName;
      return `${index + 1}. ${name} ${bar(perc)} ${perc}%`;
    });
    const url = `${window.location.origin}/s/${currentSurvey.id}`;

    const shareUrl = `${window.location.origin}/s/${currentSurvey.id}`;

    // 🏆 1位の項目を見つける
    const sorted = [...options].sort((a, b) => (b.votes || 0) - (a.votes || 0));
    const topOption = sorted[0];
    const isWinner = topOption && topOption.votes > 0;

    if (type === 'copy') {
      const copyText = [
        `📊「${title}」`,
        '',
        ...lines,
        '',
        `計${currentSurvey.total_votes}票 👉 ${shareUrl}`,
        `#アンケート広場`,
      ].join('\n');
      // 📊 GA4 キーイベント: 結果コピー
      if (window.gtag) {
        window.gtag('event', 'share_result', {
          'method': 'copy',
          'survey_id': currentSurvey.id,
          'survey_title': currentSurvey.title
        });
      }
      navigator.clipboard.writeText(copyText).then(() => alert('コピーしました！'));
    } else if (type === 'x') {
      // 📝 X用テキスト：クリックしたくなる煽り型に改善！🐰✨
      let xText = '';
      const myVoted = votedOption ? options.find(o => String(o.id) === String(votedOption)) : null;
      const hasVotes = currentSurvey.total_votes > 0;

      if (myVoted) {
        const cleanMyName = (myVoted.name || '').replace(/^\u200B/, '');
        // 投票済み：自分の意見を表明して共感を集める！
        const templates = [
          `🐰🥕 みんなに聞いてみた！\n\n「${title}」\n\n私は「${cleanMyName}」派！\nあなたはどっち？👇`,
          `🥕 正直に言うと...\n「${cleanMyName}」だと思う！\n\n（「${title}」）\n\n🐰 あなたの意見も聞かせて！👇`,
          `🐰💬 みんなはどう思う？\n\n「${title}」\n私は「${cleanMyName}」に1票！\n\n🥕 一緒に考えてみよう👇`,
        ];
        xText = templates[Math.floor(Math.random() * templates.length)];
      } else if (hasVotes && isWinner) {
        // 投票あり：意外な結果で好奇心を煽る！
        const topPerc = Math.round(topOption.votes / currentSurvey.total_votes * 100);
        const cleanTopName = (topOption.name || '').replace(/^\u200B/, '');
        const thirdHead = topPerc < 100 ? '🐰 賛否両論！' : '🐰 いま注目のアンケート！';
        const templates = [
          `🐰🥕 みんなに聞いてみたら...\n\n「${title}」\n\nなんと「${cleanTopName}」が${topPerc}%！\n🤔 あなたはどう思う？👇`,
          `🥕✨ ${currentSurvey.total_votes}人の本音がここに...\n\n「${title}」\n\n🐰 結果が気になる人はこちら👇`,
          `${thirdHead}\n「${title}」\n\n現在「${cleanTopName}」が${topPerc}%リード中🥕\nあなたはどっち派？👇`,
        ];
        xText = templates[Math.floor(Math.random() * templates.length)];
      } else {
        // 0票：票数を隠して好奇心で引っ張る！
        const templates = [
          `🐰🥕 気になるニュース発見！\n\n「${title}」\n\nこれ、正直どう思う？\nあなたの本音を教えて👇`,
          `🥕 みんなに聞いてみたい！\n\n「${title}」\n\n🐰 あなたはどっち派？👇`,
          `🐰💭 話題のアレ、どう思う？\n\n「${title}」\n\n🥕 あなたの意見が聞きたい！👇`,
        ];
        xText = templates[Math.floor(Math.random() * templates.length)];
      }

      // 📊 GA4 キーイベント: Xでシェア
      if (window.gtag) {
        window.gtag('event', 'share_result', {
          'method': 'x',
          'survey_id': currentSurvey.id,
          'survey_title': currentSurvey.title
        });
      }

      // 🏷️ ハッシュタグ：ベース + カテゴリ + 記事タグ（最大3つ）
      const baseTags = ['みんアケ', '投票'];
      const categoryTag = currentSurvey.category
        ? [currentSurvey.category.replace(/\s/g, '')]
        : [];
      const articleTags = Array.isArray(currentSurvey.tags)
        ? currentSurvey.tags
          .filter(t => !t.startsWith('_STAMP:') && !t.startsWith('[L]') && t.length >= 2 && t.length <= 15)
          .map(t => t.replace(/\s+/g, ''))
          .slice(0, 3)
        : [];
      const allHashtags = [...baseTags, ...categoryTag, ...articleTags].join(',');

      window.open(
        `https://twitter.com/intent/tweet?text=${encodeURIComponent(xText)}&url=${encodeURIComponent(shareUrl)}&hashtags=${encodeURIComponent(allHashtags)}`,
        '_blank'
      );
    }
  };

  // 🚩 通報機能
  const handleReportContent = async (type, id, contentTitle, extraContext = '') => {
    if (!user) return alert('🚨 通報にはログインが必要です。');
    if (!checkRateLimit()) return; // 🛡️ 通報も連投制限（EmailJS節約のため）
    if (!window.confirm(`「${contentTitle}」を不適切なコンテンツとして通報しますか？🐰💦`)) return;

    setIsActionLoading(true);
    try {
      // 1. Supabase DBに保存 (inquiriesテーブルを再利用)
      const { error: dbError } = await supabase.from('inquiries').insert([{
        type: `通報:${type}`,
        email: user.email,
        message: `【通報】対象ID: ${id}\n内容概要: ${contentTitle}\n${extraContext}\n通報者: ${user.email}`
      }]);
      if (dbError) throw dbError;

      // 2. EmailJSで通知
      const serviceId = 'service_mkhbkz3';
      const templateId = 'template_4wpor27';
      const publicKey = 'wEjNAL8NrmlxBHc6k';

      const emailjsModule = await import('@emailjs/browser');
      const emailjs = emailjsModule.default;
      emailjs.init(publicKey);

      await emailjs.send(serviceId, templateId, {
        from_name: '広場パトロール隊',
        inquiry_type: `🚩 通報 (${type})`,
        message: `対象ID: ${id}\n内容: ${contentTitle}\n${extraContext}\n通報者: ${user.email}`,
        reply_to: user.email
      });

      updateRateLimit(); // 🛡️ 通報時間を記録
      alert('🙏 通報ありがとうございます。運営が内容を確認し、適切に対応させていただきます。😊');
    } catch (error) {
      console.error("Report Error:", error);
      alert('😿 通報の送信に失敗しました。時間をおいて試してみてね。');
    } finally {
      setIsActionLoading(false);
    }
  };

  // 📋 フィルタリング済みアンケートリスト
  const filteredBaseSurveys = useMemo(() => {
    let base = [...surveys];

    // 🛡️ 公開設定による閲覧制限（プライベート等）
    base = base.filter(s => {
      if (s.visibility === 'private') {
        if (!user) return false;
        if (user.id !== s.user_id && !isAdmin) return false;
      }
      return true;
    });

    // 🔍 タグ絞り込み（サイドバーやタグクリック用）
    if (filterTag) {
      base = base.filter(s => s.tags?.includes(filterTag));
    }

    // 🔍 検索ワードによるクライアント側ガード（通信中やフォールバック時でも無関係な記事が残らないようにする）
    if (debouncedSearchQuery.trim()) {
      const qLower = debouncedSearchQuery.trim().toLowerCase();
      base = base.filter(s => {
        const inTitle = (s.title || '').toLowerCase().includes(qLower);
        const inDesc = (s.description || '').toLowerCase().includes(qLower);
        const inTags = Array.isArray(s.tags) && s.tags.some(t => String(t || '').toLowerCase().includes(qLower));
        return inTitle || inDesc || inTags;
      });
    }

    // 🕒 状態別の最終フィルタリング
    base = base.filter(s => {
      const isEnded = (s.deadline && new Date(s.deadline) < new Date()) ||
        (new Date() - new Date(s.created_at) > 30 * 24 * 60 * 60 * 1000);

      // 通常リスト（新着順・今日の話題・人気）では、検索中であっても終了済み（アーカイブ）の記事は混ざらないように非表示（ウォッチ中、マイページ、タグ指定時は除く）
      if (isEnded && sortMode !== 'ended' && !filterTag) {
        if (sortMode === 'latest' || sortMode === 'today' || sortMode === 'popular') {
          return false;
        }
      }

      return true;
    });

    return base;
  }, [surveys, filterTag, sortMode, watchedIds, user, isAdmin, debouncedSearchQuery]);

  // 💎 鮮度重視 ＆ ランダム性のある「あなたへのおすすめ」 🐰✨
  const recommendSeed = useRef(Math.floor(Math.random() * 1e9)).current;
  const recommendedSurveys = useMemo(() => {
    const now = new Date();
    // 💡 タブ切り替えでsurveysが空になった時でもおすすめを表示するため、人気の話題と新着をマージして重複排除するらび！
    const allAvailable = [...surveys, ...popularSurveys, ...liveSurveys];
    const uniqueSurveys = Array.from(new Map(allAvailable.map(s => [s.id, s])).values());

    return uniqueSurveys
      .filter(s => s.visibility === 'public')
      // 💡 期間が終了したものは除外するらび！
      .filter(s => {
        const isEnded = s.deadline && new Date(s.deadline) < now;
        return !isEnded;
      })
      .map(s => {
        // 📈 基本スコア (投票数 + 閲覧数)
        const baseScore = (s.total_votes || 0) * SCORE_VOTE_WEIGHT + (s.view_count || 0);

        // 🕒 鮮度ボーナス (新しいほど高得点！ 48時間以内の投稿に最大ボーナス)
        const ageHours = (now - new Date(s.created_at)) / (1000 * 60 * 60);
        const freshnessBonus = Math.max(0, 150 - ageHours * 3); // 48時間で0になるくらい

        return { ...s, _finalScore: baseScore + freshnessBonus };
      })
      .sort((a, b) => b._finalScore - a._finalScore)
      .slice(0, 24) // 優秀な候補を選んで...
      // 🔀 ページ表示中は並びが変わらないよう、セッション固定の擬似乱数でシャッフルするらび！
      .map(s => {
        const idStr = String(s.id);
        let h = 0;
        for (let i = 0; i < idStr.length; i++) h = (h * 31 + idStr.charCodeAt(i)) >>> 0;
        return { s, k: ((h ^ recommendSeed) >>> 0) % 100000 };
      })
      .sort((a, b) => a.k - b.k)
      .map(x => x.s)
      .slice(0, 12); // 軽量化のため12件を表示
  }, [surveys, popularSurveys, liveSurveys]);

  // 🔥 関連アンケート（同じカテゴリ or 類似タグ）
  const relatedSurveys = useMemo(() => {
    if (!currentSurvey) return [];
    return surveys
      .filter(s => s.id !== currentSurvey.id && s.visibility === 'public')
      .filter(s =>
        s.category === currentSurvey.category ||
        s.tags?.some(t => currentSurvey.tags?.includes(t))
      )
      .sort((a, b) => (b.total_votes || 0) - (a.total_votes || 0))
      .slice(0, 12);
  }, [surveys, currentSurvey?.id]);



  const isCreateFormValid = Boolean(surveyTitle.trim() && surveyCategory && setupOptions.filter(o => o.trim()).length >= 2 && deadline);



  return (
    <div className="survey-main-portal">
      <div className="main-wrap">
        <div className="layout-grid-3">
          <div className="nav-sidebar-left">
            {/* 以前ここにあった「広場へ戻る」ボタンは SurveyDetailView に統合したため削除らび！ */}
          </div>

          <div className="survey-card">
            {view === 'list' && (
              <Suspense fallback={<div className="survey-card" style={{ height: '800px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff' }}>⌛ 広場を読み込み中...</div>}>
                <SurveyListView
                  searchQuery={searchQuery}
                  setSearchQuery={setSearchQuery}
                  sortMode={sortMode}
                  setSortMode={setSortMode}
                  popularMode={popularMode}
                  setPopularMode={setPopularMode}
                  filterCategory={filterCategory}
                  setFilterCategory={setFilterCategory}
                  filterTag={filterTag}
                  setFilterTag={setFilterTag}
                  setView={setView}
                  activeTab={activeTab}
                  setActiveTab={(tab) => {
                    setActiveTab(tab);
                    setCurrentPage(1); // 📄 タブ切り替え時は確実に1ページ目に戻すらび！
                  }}
                  totalOfficialCount={totalOfficialCount}
                  totalUserCount={totalUserCount}
                  totalMineCount={totalMineCount}
                  surveys={filteredBaseSurveys}
                  popularSurveys={popularSurveys}
                  currentPage={currentPage}
                  setCurrentPage={setCurrentPage}
                  navigateTo={navigateTo}
                  watchedIds={watchedIds}
                  toggleWatch={toggleWatch}
                  CATEGORY_ICON_STYLE={CATEGORY_ICON_STYLE}
                  SCORE_VOTE_WEIGHT={SCORE_VOTE_WEIGHT}
                  formatWithDay={formatWithDay}
                  Pagination={Pagination}
                  SiteConceptSection={SiteConceptSection}
                  AdSenseBox={AdSenseBox}
                  user={user}
                  isAuthLoading={isAuthLoading}
                  isAdmin={isAdmin}
                  isLoading={isLoading}
                  debouncedSearchQuery={debouncedSearchQuery}
                  totalVotes={totalVotes}
                  surveyTitle={surveyTitle} setSurveyTitle={setSurveyTitle}
                  surveyDescription={surveyDescription} setSurveyDescription={setSurveyDescription}
                  surveyYoutube={surveyYoutube} setSurveyYoutube={setSurveyYoutube}
                  surveyCategory={surveyCategory} setSurveyCategory={setSurveyCategory}
                  setupOptions={setupOptions} setSetupOptions={setSetupOptions}
                  tempOption={tempOption} setTempOption={setTempOption}
                  surveyVisibility={surveyVisibility} setSurveyVisibility={setSurveyVisibility}
                  deadline={deadline} setDeadline={setDeadline}
                  surveyTags={surveyTags} setSurveyTags={setSurveyTags}
                  tempTag={tempTag} setTempTag={setTempTag}
                  surveyAnswer={surveyAnswer} setSurveyAnswer={setSurveyAnswer}
                  handleStartSurvey={handleStartSurvey}
                  supabase={supabase}
                  recommendedSurveys={recommendedSurveys}
                  searchStats={searchStats}
                  baseCategories={BASE_CATEGORIES}
                  filterCategories={FILTER_CATEGORIES}
                  viewMode={viewMode}
                  setViewMode={setViewMode}
                  equipment={equipment}
                  setEquipment={setEquipment}
                  userExp={userExp}
                  gachaTickets={gachaTickets}
                  addExp={addExp}
                  addTickets={addTickets}
                  levelInfo={levelInfo}
                  globalOnlineCount={globalOnlineCount}
                  listLoadError={listLoadError}
                  listLoadErrorDetail={listLoadErrorDetail}
                  staleListDetail={staleListDetail}
                  onRetryLoad={async () => {
                    window.__EARLY_FETCH_CACHE__ = null;
                    window.__INITIAL_DATA_PROMISE__ = null;
                    setListLoadError(false);
                    setListLoadErrorDetail('');
                    setStaleListDetail('');
                    const isDefaultTop = currentPage === 1 && (!filterCategory || filterCategory === 'すべて') && !debouncedSearchQuery && !filterTag && activeTab === 'official' && sortMode === 'latest';
                    hydratedSidebarFromEdgeRef.current = false;
                    await fetchSurveys(user, false, currentPage, filterCategory, debouncedSearchQuery, activeTab, sortMode, popularMode, filterTag);
                    if (!isDefaultTop || !hydratedSidebarFromEdgeRef.current) {
                      fetchSidebarData();
                    }
                  }}
                  onRefresh={async () => {
                    window.__EARLY_FETCH_CACHE__ = null;
                    window.__INITIAL_DATA_PROMISE__ = null;
                    setStaleListDetail('');
                    const isDefaultTop = currentPage === 1 && (!filterCategory || filterCategory === 'すべて') && !debouncedSearchQuery && !filterTag && activeTab === 'official' && sortMode === 'latest';
                    hydratedSidebarFromEdgeRef.current = false;
                    const listOk = await fetchSurveys(user, true, currentPage, filterCategory, debouncedSearchQuery, activeTab, sortMode, popularMode, filterTag, true);
                    if (!isDefaultTop || !hydratedSidebarFromEdgeRef.current) {
                      fetchSidebarData();
                    }
                    return listOk !== false;
                  }}
                />
              </Suspense>
            )}

            {view === 'create' && (
              <div className="score-card">
                <h2 className="setup-title">📝 新しく作る</h2>
                <div className="create-form">
                  <div className="setting-item-block">
                    <label>お題（タイトル）:</label>
                    <input className="title-input" value={surveyTitle} onChange={e => setSurveyTitle(e.target.value)} placeholder="例：今日のおやつは何がいい？" />
                  </div>
                  <div className="setting-item-block">
                    <label>📝 解説文 / 参考記事URL:</label>
                    <textarea
                      className="title-input"
                      style={{ minHeight: '100px', resize: 'vertical', fontFamily: 'inherit' }}
                      value={surveyDescription}
                      onChange={e => setSurveyDescription(e.target.value)}
                      placeholder="例：このニュースの詳細はここからチェック！ https://...&#10;アンケートの背景などを自由に書いてね 🐰🥕"
                    />
                  </div>
                  <div className="setting-item-block">
                    <label>📺 YouTube/ニコニコ動画（URL）:</label>
                    <input className="title-input" value={surveyYoutube} onChange={e => setSurveyYoutube(e.target.value)} placeholder="例：https://www.youtube.com/watch?v=..." />
                  </div>
                  <div className="setting-item-block">
                    <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input type="checkbox" checked={showAnswerInput} onChange={e => setShowAnswerInput(e.target.checked)} style={{ width: '18px', height: '18px' }} />
                      🧩 正解を設定する（クイズ・なぞなぞ用）
                    </label>
                    {showAnswerInput && (
                      <div style={{ marginTop: '10px' }}>
                        <textarea
                          className="title-input"
                          style={{ minHeight: '80px', resize: 'vertical', fontFamily: 'inherit', border: '2px dashed #7c3aed66', background: '#f5f3ff' }}
                          value={surveyAnswer}
                          onChange={e => setSurveyAnswer(e.target.value)}
                          placeholder="例：正解は「ニンジン」でした！🥕 理由は、らびたんの主食だからです！"
                        />
                        <small style={{ color: '#64748b', marginTop: '5px', display: 'block' }}>※ ここに書いた内容は、アンケート締切後に自動で公開されますらび！🐰✨</small>
                      </div>
                    )}
                  </div>
                  <div className="setting-item-block">
                    <label>カテゴリ:</label>
                    <div className="category-selector">
                      {BASE_CATEGORIES.filter(cat => isAdmin || cat !== 'らび').map(cat => (
                        <button key={cat} className={`cat-btn ${surveyCategory === cat ? 'active' : ''}`} onClick={() => setSurveyCategory(cat)}>{cat}</button>
                      ))}
                    </div>
                  </div>
                  <div className="setting-item-block">
                    <label className="setting-label">🗳️ 投票項目を決める：</label>
                    {setupOptions.map((opt, i) => (
                      <div key={i} className="setup-option-item" style={{ display: 'flex', alignItems: 'center', marginBottom: '8px', gap: '8px' }}>
                        <span style={{ fontWeight: 'bold', color: '#64748b' }}>{i + 1}.</span>
                        <input className="title-input" value={opt} onChange={e => {
                          const newOpts = [...setupOptions];
                          newOpts[i] = e.target.value;
                          setSetupOptions(newOpts);
                        }} placeholder={`選択肢 ${i + 1}`} style={{ flex: 1, margin: 0 }} />
                        {setupOptions.length > 2 && (
                          <button onClick={() => setSetupOptions(setupOptions.filter((_, idx) => idx !== i))} style={{ background: 'none', border: 'none', fontSize: '1.2rem', color: '#cbd5e1', cursor: 'pointer', padding: '0 5px' }}>×</button>
                        )}
                      </div>
                    ))}
                    <button onClick={() => setSetupOptions([...setupOptions, ''])} style={{ marginTop: '10px', background: '#f8fafc', color: '#64748b', border: '2px dashed #cbd5e1', width: '100%', padding: '14px', borderRadius: '12px', cursor: 'pointer', fontWeight: 'bold' }}>＋ 選択肢を追加</button>
                  </div>
                  <div className="setting-item-block">
                    <label>🔒 公開設定:</label>
                    <div className="visibility-selector">
                      {[{ val: 'public', label: '🌐 公開' }, { val: 'limited', label: '🔗 限定公開' }, { val: 'private', label: '🔒 非公開' }].map(v => (
                        <button key={v.val} className={`vis-btn ${surveyVisibility === v.val ? 'active' : ''}`} onClick={() => setSurveyVisibility(v.val)}>{v.label}</button>
                      ))}
                    </div>
                  </div>
                  <div className="setting-item-block">
                    <label>⏰ 締切日時 <span style={{ color: '#e11d48', fontWeight: 'bold' }}>（必須）</span>:</label>
                    <input className="title-input" type="datetime-local" value={deadline} onChange={e => setDeadline(e.target.value)} />
                    <div className="deadline-quick-btns">
                      {[1, 3, 7].map(days => (
                        <button key={days} className="deadline-add-btn" onClick={() => {
                          const base = deadline ? new Date(deadline) : new Date();
                          base.setDate(base.getDate() + days);
                          const local = new Date(base.getTime() - base.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
                          setDeadline(local);
                        }}>+{days === 7 ? '1週間' : `${days}日`}後</button>
                      ))}
                      {deadline && <button className="deadline-clear-btn" onClick={() => setDeadline('')}>✕ クリア</button>}
                    </div>
                  </div>
                  <div className="setting-item-block">
                    <label>🏷️ タグ（アンケートのキーワード）:</label>
                    <div className="setup-add-container">
                      <input className="add-input" value={tempTag} onChange={e => setTempTag(e.target.value)}
                        onKeyPress={e => { if (e.key === 'Enter' && tempTag.trim()) { setSurveyTags([...surveyTags, tempTag.trim().replace(/^#/, '')]); setTempTag(''); } }}
                        placeholder="例：推し、お昼ごはん、習慣..." />
                      <button className="add-button" onClick={() => { if (tempTag.trim()) { setSurveyTags([...surveyTags, tempTag.trim().replace(/^#/, '')]); setTempTag(''); } }}>追加</button>
                    </div>
                    {surveyTags.length > 0 && (
                      <div className="tag-bubble-row">
                        {surveyTags.map((tag, i) => (
                          <span key={i} className="tag-bubble" onClick={() => setSurveyTags(surveyTags.filter((_, idx) => idx !== i))} style={{ cursor: 'pointer' }}>#{tag} ×</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <button className="start-button" onClick={handleStartSurvey} style={{ marginTop: '20px', background: isCreateFormValid ? '#10b981' : '#cbd5e1', cursor: isCreateFormValid ? 'pointer' : 'not-allowed' }}>{isCreateFormValid ? '世界に公開する！🚀' : '必須項目を入力して公開🚀'}</button>
                  <p style={{ fontSize: '0.85rem', color: '#64748b', textAlign: 'center', marginTop: '12px' }}>
                    ※ 終了したアンケートは、広場の歴史として<span style={{ fontWeight: 'bold', color: '#7c3aed' }}>アーカイブ（永久保存）</span>されます。🐰💎
                  </p>
                </div>
              </div>
            )}

            {view === 'details' && !currentSurvey && (
              <div className="survey-card" style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '16px', padding: '32px 20px', background: '#fff', textAlign: 'center' }}>
                {detailLoadError ? (
                  <>
                    <div style={{ fontSize: '2.2rem' }}>🐰💦</div>
                    <p style={{ margin: 0, fontSize: '0.96rem', fontWeight: '700', color: '#475569', lineHeight: 1.7 }}>
                      アンケートの読み込みに少し時間がかかっています。<br />下のボタンからもう一度お試しください。
                    </p>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
                      <button
                        type="button"
                        onClick={() => loadFromUrl()}
                        style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff', border: 'none', borderRadius: '999px', padding: '10px 22px', fontSize: '0.9rem', fontWeight: '800', cursor: 'pointer', boxShadow: '0 4px 12px rgba(99, 102, 241, 0.25)' }}
                      >
                        🔄 もう一度読み込む
                      </button>
                      <button
                        type="button"
                        onClick={() => navigateTo('list')}
                        style={{ background: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '999px', padding: '10px 20px', fontSize: '0.9rem', fontWeight: '700', cursor: 'pointer' }}
                      >
                        🏠 トップページへ
                      </button>
                    </div>
                  </>
                ) : (
                  <div style={{ color: '#64748b', fontSize: '0.95rem', fontWeight: '700' }}>⌛ アンケートを読み込み中...</div>
                )}
              </div>
            )}

            {view === 'details' && currentSurvey && (
              <Suspense fallback={<div className="survey-card" style={{ height: '800px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff' }}>⌛ 詳細を読み込み中...</div>}>
                <SurveyDetailView
                  currentSurvey={currentSurvey}
                  setCurrentSurvey={setCurrentSurvey}
                  surveyOnlineCount={surveyOnlineCount}
                  isTimeUp={isTimeUp}
                  setIsTimeUp={setIsTimeUp}
                  votedOption={votedOption}
                  options={options}
                  setOptions={setOptions}
                  isTotalVotes={options.reduce((sum, o) => sum + (o.votes || 0), 0)}
                  handleVote={handleVote}
                  handleAddCustomOption={handleAddCustomOption}
                  handleDeleteCustomOption={handleDeleteCustomOption}
                  handleLikeSurvey={handleLikeSurvey}
                  handleShareResult={handleShareResult}
                  likedSurveys={likedSurveys}
                  user={user}
                  isAuthLoading={isAuthLoading}
                  isAdmin={isAdmin}
                  isEditingCategory={isEditingCategory}
                  setIsEditingCategory={setIsEditingCategory}
                  isEditingTags={isEditingTags}
                  setIsEditingTags={setIsEditingTags}
                  tagEditValue={tagEditValue}
                  setTagEditValue={setTagEditValue}
                  handleUpdateCategory={handleUpdateCategory}
                  handleUpdateTags={handleUpdateTags}
                  handleUpdateVisibility={handleUpdateVisibility}
                  handleDeleteSurvey={handleDeleteSurvey}
                  handleUpdateContent={handleUpdateContent}
                  handleReportContent={handleReportContent}
                  navigateTo={navigateTo}
                  comments={comments}
                  commentName={commentName}
                  setCommentName={setCommentName}
                  commentContent={commentContent}
                  setCommentContent={setCommentContent}
                  handlePostComment={handlePostComment}
                  isPostingComment={isPostingComment}
                  currentCommentPage={currentCommentPage}
                  setCurrentCommentPage={setCurrentCommentPage}
                  editingCommentId={editingCommentId}
                  setEditingCommentId={setEditingCommentId}
                  editContent={editContent}
                  setEditContent={setEditContent}
                  handleUpdateComment={handleUpdateComment}
                  handleDeleteComment={handleDeleteComment}
                  isActionLoading={isActionLoading}
                  startEditComment={startEditComment}
                  myCommentKeys={myCommentKeys}
                  myReactions={myReactions}
                  handleReaction={handleReaction}
                  renderCommentContent={renderCommentContent}
                  formatWithDay={formatWithDay}
                  CountdownTimer={CountdownTimer}
                  AnimatedCounter={AnimatedCounter}
                  Pagination={Pagination}
                  AdSenseBox={AdSenseBox}
                  CATEGORY_ICON_STYLE={CATEGORY_ICON_STYLE}
                  supabase={supabase}
                  surveys={surveys}
                  recommendedSurveys={recommendedSurveys}
                  setSurveys={setSurveys}
                  relatedSurveys={relatedSurveys}
                  baseCategories={BASE_CATEGORIES}
                  adjacentSurveys={adjacentSurveys}
                  handleSurveyReaction={handleSurveyReaction}
                  lastReactionEvent={lastReactionEvent}
                  STAMPS={STAMPS}
                  COMMENT_EMOJIS={COMMENT_EMOJIS}
                  optionsLoadError={optionsLoadError}
                  onRetryOptions={async () => {
                    if (!currentSurvey?.id) return;
                    const targetId = currentSurvey.id;
                    setOptionsLoadError(false);
                    const { options: cleanOpts, error: optError } = await fetchOptionsWithRetry(targetId);
                    if (currentSurveyIdRef.current !== String(targetId)) return;
                    if (!optError && Array.isArray(cleanOpts)) {
                      setOptions(cleanOpts);
                    } else {
                      setOptionsLoadError(true);
                    }
                  }}
                />
              </Suspense>
            )}
          </div>

          <Suspense fallback={<div className="live-feed-sidebar" style={{ minWidth: 0, width: '100%', background: 'rgba(255,255,255,0.5)', borderRadius: '24px', height: '100vh' }}></div>}>
            <Sidebar
              liveSurveys={liveSurveys}
              popularSurveys={popularSurveys}
              endingSoonSurveys={endingSoonSurveys}
              showAllEndingSoon={showAllEndingSoon}
              setShowAllEndingSoon={setShowAllEndingSoon}
              navigateTo={navigateTo}
              globalOnlineCount={globalOnlineCount}
              formatWithDay={formatWithDay}
              AnimatedCounter={AnimatedCounter}
              userExp={userExp}
              levelInfo={levelInfo}
              user={user}
              addExp={addExp}
              addTickets={addTickets}
              equipment={equipment}
              setEquipment={setEquipment}
              gachaTickets={gachaTickets}
              inventory={inventory}
              setInventory={setInventory}
              acquiredItems={acquiredItems}
              setAcquiredItems={setAcquiredItems}
              encounteredEnemies={encounteredEnemies}
              setEncounteredEnemies={setEncounteredEnemies}
            />
          </Suspense>
        </div>
      </div>

      <footer className="main-footer" style={{
        padding: '56px 20px',
        background: 'linear-gradient(180deg, #faf5ff 0%, #fdf2f8 50%, #f8fafc 100%)',
        borderTop: '2px solid #e9d5ff'
      }}>
        <div className="footer-content" style={{ maxWidth: '1100px', margin: '0 auto', display: 'flex', flexWrap: 'wrap', gap: '40px' }}>
          <div className="footer-about" style={{ flex: '2 1 400px' }}>
            <h4 style={{ fontSize: '1.22rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <img
                src="/favicon-144x144.png"
                alt="らびたん"
                style={{ width: '36px', height: '36px', borderRadius: '50%', border: '2px solid #f472b6', objectFit: 'cover', boxShadow: '0 2px 8px rgba(244, 114, 182, 0.25)' }}
              />
              <span style={{
                background: 'linear-gradient(135deg, #7c3aed, #ec4899)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                fontWeight: '900'
              }}>
                みんなのアンケート広場
              </span>
              <span>🥕</span>
            </h4>
            <p style={{ color: '#475569', lineHeight: '1.8', fontSize: '0.95rem' }}>
              ここは、匿名で集まる本音が明日の世界を少しだけ面白くする場所です。<br />
              最新ニュースから趣味の話題まで、AI守護霊「らびたん」と一緒に、安心して意見を共有できるコミュニティを目指しています。
            </p>
          </div>

          <div className="footer-links" style={{ flex: '3 1 500px', display: 'flex', flexWrap: 'wrap', gap: '30px' }}>
            <div className="footer-link-group" style={{ flex: '1 1 150px' }}>
              <h5 style={{ color: '#4c1d95', marginBottom: '15px', fontWeight: '900' }}>📚 コンテンツ</h5>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                <li style={{ marginBottom: '10px' }}><a href="/about.html" style={{ color: '#475569', textDecoration: 'none', fontWeight: '600' }}>🌟 当サイトについて</a></li>
                <li onClick={() => setShowingTerms(true)} style={{ marginBottom: '10px', color: '#475569', cursor: 'pointer', fontWeight: '600' }}>📖 利用規約</li>
                <li onClick={() => setShowingPrivacy(true)} style={{ marginBottom: '10px', color: '#475569', cursor: 'pointer', fontWeight: '600' }}>📄 プライバシーポリシー</li>
                <li onClick={() => setShowingContact(true)} style={{ marginBottom: '10px', color: '#475569', cursor: 'pointer', fontWeight: '600' }}>📩 お問い合わせ</li>
              </ul>
            </div>

            <div className="footer-link-group" style={{ flex: '1 1 150px' }}>
              <h5 style={{ color: '#4c1d95', marginBottom: '15px', fontWeight: '900' }}>🧭 ナビゲート</h5>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                <li onClick={() => { navigateTo('list'); setSortMode('latest'); }} style={{ marginBottom: '10px', color: '#475569', cursor: 'pointer', fontWeight: '600' }}>🆕 新着アンケート</li>
                <li onClick={() => { navigateTo('list'); setSortMode('popular'); }} style={{ marginBottom: '10px', color: '#475569', cursor: 'pointer', fontWeight: '600' }}>🔥 人気の話題</li>
                <li style={{ marginBottom: '10px' }}><a href="/sitemap.xml" target="_blank" style={{ color: '#475569', textDecoration: 'none', fontWeight: '600' }}>🗺️ サイトマップ</a></li>
                <li style={{ marginBottom: '10px' }}><a href="https://x.com/minna_no_vote" target="_blank" rel="noopener noreferrer" style={{ color: '#64748b', textDecoration: 'none', fontWeight: '700' }}>🐦 公式X（@minna_no_vote）</a></li>
              </ul>
            </div>
          </div>
        </div>

        {/* 🥕 クリエイター支援 ＆ らびの応援コーナー */}
        <div className="footer-support-section" style={{
          maxWidth: '800px', margin: '40px auto 0 auto', padding: '28px',
          borderRadius: '28px', background: 'linear-gradient(135deg, #ffffff 0%, #fdf2f8 50%, #faf5ff 100%)',
          border: '2px solid #fbcfe8', textAlign: 'center',
          boxShadow: '0 8px 24px rgba(236, 72, 153, 0.08)'
        }}>
          <div style={{
            display: 'inline-block', marginBottom: '10px', padding: '4px 12px',
            borderRadius: '999px', background: '#fce7f3', border: '1px solid #f9a8d4',
            color: '#be185d', fontSize: '0.76rem', fontWeight: '900', letterSpacing: '0.04em'
          }}>
            💌 応援プロジェクト案内
          </div>
          <p style={{
            margin: '0 0 10px 0', fontSize: '1.05rem', color: '#db2777', fontWeight: '900',
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', flexWrap: 'wrap'
          }}>
            <img
              src="/favicon-144x144.png"
              alt="らびたん"
              style={{
                width: '28px', height: '28px', borderRadius: '50%',
                border: '2px solid #f472b6', objectFit: 'cover',
                background: '#fff', boxShadow: '0 2px 6px rgba(236, 72, 153, 0.22)',
                flexShrink: 0
              }}
            />
            <span>うさぎのらびたん ＆ おりぴプロジェクトを応援！ 🥕</span>
          </p>
          <p style={{
            margin: '0 auto 18px auto', maxWidth: '600px', fontSize: '0.88rem',
            lineHeight: '1.7', color: '#64748b', fontWeight: '600'
          }}>
            いつも「みんアケ」に遊びにきてくれてありがとうらび！いただいた応援レターは、AI要約のサーバー運営費やらびたんのにんじん代（新機能開発）として大切に使わせていただきます🥕✨
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <a href="https://ofuse.me/olipi" target="_blank" rel="noopener noreferrer" style={{
              display: 'inline-block', padding: '12px 28px', background: 'linear-gradient(135deg, #f43f5e, #ec4899)', color: '#fff',
              borderWidth: '2px 2px 4px 2px', borderStyle: 'solid', borderColor: '#ec4899 #ec4899 #be185d #ec4899',
              borderRadius: '999px', textDecoration: 'none', fontWeight: '900', fontSize: '0.98rem',
              boxShadow: '0 4px 14px rgba(236, 72, 153, 0.28)', transition: 'transform 0.18s ease'
            }} onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}>
              💗 OFUSEで応援を送る ✨
            </a>
            <button onClick={() => setShowingAbout(true)} style={{
              padding: '12px 28px', background: 'linear-gradient(180deg, #ffffff 0%, #faf5ff 100%)', color: '#6d28d9',
              borderWidth: '2px 2px 4px 2px', borderStyle: 'solid', borderColor: '#c4b5fd #c4b5fd #8b5cf6 #c4b5fd',
              borderRadius: '999px', fontWeight: '900', fontSize: '0.98rem',
              cursor: 'pointer', transition: 'transform 0.18s ease',
              boxShadow: '0 4px 12px rgba(124, 58, 237, 0.12)'
            }} onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}>
              もっと詳しく知る 🥕
            </button>
          </div>
        </div>

        <div className="footer-bottom" style={{ textAlign: 'center', marginTop: '40px', color: '#94a3b8', fontSize: '0.85rem' }}>
          <div style={{ marginBottom: '15px' }}>
            <a id='wot-badge0' className='wot-badge' href='https://www.mywot.com/scorecard/minna-no-vote-square.com?wot_badge=0_white' target='_blank' rel="noopener noreferrer">
              <div className='wot-logo'></div>
              <div className='wot-shield'></div>
              <p className='wot-secured'>Verified Website</p>
              <div className='wot-vertical'></div>
              <p className='wot-report'>See Report</p>
            </a>
          </div>
          © 2026 みんなのアンケート広場 / Produced by OLIPI-dot Project
        </div>
      </footer>

      <Suspense fallback={null}>
        <FooterModals
          showingTerms={showingTerms} setShowingTerms={setShowingTerms}
          showingPrivacy={showingPrivacy} setShowingPrivacy={setShowingPrivacy}
          showingAbout={showingAbout} setShowingAbout={setShowingAbout}
          showingContact={showingContact} setShowingContact={setShowingContact}
          contactType={contactType} setContactType={setContactType}
          contactEmail={contactEmail} setContactEmail={setContactEmail}
          contactMessage={contactMessage} setContactMessage={setContactMessage}
          isSendingInquiry={isSendingInquiry} handleSubmitInquiry={handleSubmitInquiry}
        />
      </Suspense>

      {/* 🐰 左下追従の「みんアケ」透かしロゴ (クリックでトップへ + キラキラ) */}
      <WatermarkLogo
        onClick={() => {
          navigateTo('list');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* 報酬ポップアップ */}
      {rewardPopups.map((popup, i) => (
        <div key={popup.id} style={{
          position: 'fixed',
          top: `calc(50% - ${i * 50}px)`,
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(255, 255, 255, 0.95)',
          padding: '12px 32px',
          borderRadius: '50px',
          boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.2)',
          border: `2px solid ${popup.color}`,
          color: popup.color,
          fontWeight: '900',
          fontSize: '1.5rem',
          pointerEvents: 'none',
          animation: 'popUp 2s ease-out forwards',
          zIndex: 999999
        }}>
          {popup.text}
        </div>
      ))}

    </div>
  );
}

export default App;
