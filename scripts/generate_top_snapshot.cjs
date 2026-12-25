const fs = require('fs');
const path = require('path');

const getEnv = (key) => {
  if (process.env[key]) return process.env[key];
  const locations = [
    path.join(__dirname, '../.env.local'),
    path.join(__dirname, '../.env'),
    path.join(__dirname, '.env.local'),
    path.join(__dirname, '.env')
  ];
  for (const loc of locations) {
    if (fs.existsSync(loc)) {
      const envFile = fs.readFileSync(loc, 'utf8');
      const match = envFile.split('\n').find(line => line.trim().startsWith(`${key}=`));
      if (match) return match.split('=')[1].trim().replace(/^["'](.*)["']$/, '$1');
    }
  }
  return null;
};

const supabaseUrl = getEnv('VITE_SUPABASE_URL');
const supabaseAnonKey = getEnv('VITE_SUPABASE_ANON_KEY');

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const LIST_COLS = 'id,title,description,category,tags,visibility,image_url,likes_count,total_votes,is_official,created_at,deadline,source_published_at,view_count,comment_count';
const SIDEBAR_COLS = 'id,title,category,tags,visibility,image_url,likes_count,total_votes,is_official,created_at,deadline,source_published_at,view_count,comment_count';

const headers = {
  apikey: supabaseAnonKey,
  Authorization: `Bearer ${supabaseAnonKey}`
};

function parseContentRangeTotal(headerVal) {
  if (!headerVal) return null;
  const parts = String(headerVal).split('/');
  if (parts.length !== 2) return null;
  const n = Number(parts[1]);
  return Number.isFinite(n) ? n : null;
}

async function fetchJson(url, extraHeaders = {}, method = 'GET') {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(url, {
      method,
      headers: { ...headers, ...extraHeaders },
      signal: ctrl.signal
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} for ${url}`);
    }
    const data = await res.json();
    return { data, headers: res.headers };
  } finally {
    clearTimeout(timer);
  }
}

async function generateTopSnapshot() {
  const now = new Date();
  const nowIso = now.toISOString();
  const thirtyDaysAgoIso = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const next24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const orActive = encodeURIComponent(`(deadline.is.null,deadline.gt.${nowIso})`);
  const gte30 = encodeURIComponent(thirtyDaysAgoIso);

  const topUrl = `${supabaseUrl}/rest/v1/surveys?select=${LIST_COLS}&visibility=eq.public&is_official=eq.true&created_at=gte.${gte30}&or=${orActive}&order=created_at.desc&limit=20`;
  const userCountUrl = `${supabaseUrl}/rest/v1/surveys?select=id&visibility=eq.public&is_official=eq.false&created_at=gte.${gte30}&or=${orActive}&limit=1`;
  const sidebarUrl = `${supabaseUrl}/rest/v1/surveys?select=${SIDEBAR_COLS}&visibility=eq.public&tags=not.cs.${encodeURIComponent('{"お知らせ"}')}&created_at=gte.${gte30}&or=${orActive}&order=created_at.desc&limit=150`;
  const totalVotesUrl = `${supabaseUrl}/rest/v1/rpc/get_total_votes`;

  try {
    const [topRes, userCountRes, sidebarRes, totalVotesRes] = await Promise.all([
      fetchJson(topUrl, { Prefer: 'count=exact' }),
      fetchJson(userCountUrl, { Prefer: 'count=exact' }),
      fetchJson(sidebarUrl),
      fetchJson(totalVotesUrl, { 'Content-Type': 'application/json' }, 'POST').catch(() => ({ data: null }))
    ]);

    const topSurveys = Array.isArray(topRes.data) ? topRes.data : [];
    if (topSurveys.length === 0) {
      console.warn('No active official surveys returned; keeping existing top-snapshot.json untouched.');
      return;
    }

    const sidebarList = Array.isArray(sidebarRes.data) ? sidebarRes.data : [];
    const liveSurveys = sidebarList.slice(0, 10);
    const calcTotalScore = (item) => {
      const votes = Number(item.total_votes || 0);
      const views = Number(item.view_count || item.views || 0);
      const likes = Number(item.likes_count || item.likes || 0);
      return (votes * 10) + (likes * 5) + views;
    };
    const popularSurveys = [...sidebarList]
      .sort((a, b) => calcTotalScore(b) - calcTotalScore(a))
      .slice(0, 10);
    const endingSoonSurveys = sidebarList
      .filter((s) => s.deadline && new Date(s.deadline) > now && new Date(s.deadline) <= next24h)
      .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

    const officialCount = parseContentRangeTotal(topRes.headers.get('content-range')) ?? topSurveys.length;
    const userCount = parseContentRangeTotal(userCountRes.headers.get('content-range')) ?? 0;
    const totalVotes = typeof totalVotesRes?.data === 'number' ? totalVotesRes.data : null;

    const corePayload = {
      surveys: topSurveys,
      officialCount,
      userCount,
      liveSurveys,
      popularSurveys,
      endingSoonSurveys,
      totalVotes
    };

    const outputPath = path.join(__dirname, '../public/top-snapshot.json');
    const forceWrite = process.argv.includes('--force');

    if (!forceWrite && fs.existsSync(outputPath)) {
      try {
        const existing = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
        const existingCore = {
          surveys: existing.surveys,
          officialCount: existing.officialCount,
          userCount: existing.userCount,
          liveSurveys: existing.liveSurveys,
          popularSurveys: existing.popularSurveys,
          endingSoonSurveys: existing.endingSoonSurveys,
          totalVotes: existing.totalVotes
        };
        if (JSON.stringify(existingCore) === JSON.stringify(corePayload)) {
          console.log('No meaningful changes in top-snapshot.json; skipping write.');
          return;
        }
      } catch {}
    }

    const finalPayload = {
      ...corePayload,
      fetchedAt: nowIso,
      source: 'static'
    };

    fs.writeFileSync(outputPath, JSON.stringify(finalPayload), 'utf8');
    console.log(`✅ Generated public/top-snapshot.json (${topSurveys.length} surveys, official=${officialCount}, votes=${totalVotes}, ${(Buffer.byteLength(JSON.stringify(finalPayload)) / 1024).toFixed(1)} KB)`);
  } catch (err) {
    console.error('⚠️ generate_top_snapshot failed (keeping previous file if present):', err.message || err);
  }
}

generateTopSnapshot();
