import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

const LIST_COLS = 'id,title,description,category,tags,visibility,image_url,likes_count,total_votes,is_official,created_at,deadline,source_published_at,view_count,comment_count';
const SIDEBAR_COLS = 'id,title,category,tags,visibility,image_url,likes_count,total_votes,is_official,created_at,deadline,source_published_at,view_count,comment_count';

/**
 * Serves an Edge-cacheable top-page snapshot (official list, tab counts, sidebar lists, total votes)
 * so workplace networks and slow mobile connections avoid multi-query Supabase stalls.
 */
export default async function handler(req, res) {
  if (!supabaseUrl || !supabaseAnonKey) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({ error: 'upstream_unavailable' });
  }

  const isFresh = req.query?.fresh === '1' || req.query?.fresh === 'true';
  const supabase = createClient(supabaseUrl, supabaseAnonKey);
  const now = new Date();
  const nowIso = now.toISOString();
  const thirtyDaysAgoIso = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const next24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  try {
    const [topRes, userCountRes, sidebarRes, totalVotesRes] = await Promise.all([
      supabase
        .from('surveys')
        .select(LIST_COLS, { count: 'exact' })
        .eq('visibility', 'public')
        .eq('is_official', true)
        .gte('created_at', thirtyDaysAgoIso)
        .or(`deadline.is.null,deadline.gt.${nowIso}`)
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('surveys')
        .select('id', { count: 'exact' })
        .eq('visibility', 'public')
        .eq('is_official', false)
        .gte('created_at', thirtyDaysAgoIso)
        .or(`deadline.is.null,deadline.gt.${nowIso}`)
        .limit(1),
      supabase
        .from('surveys')
        .select(SIDEBAR_COLS)
        .eq('visibility', 'public')
        .not('tags', 'cs', '{"お知らせ"}')
        .gte('created_at', thirtyDaysAgoIso)
        .or(`deadline.is.null,deadline.gt.${nowIso}`)
        .order('created_at', { ascending: false })
        .limit(150),
      Promise.race([
        supabase.rpc('get_total_votes').then((r) => r, () => ({ data: null })),
        new Promise((resolve) => setTimeout(() => resolve({ data: null }), 2000))
      ])
    ]);

    const topSurveys = topRes?.data;
    if (topRes?.error || !Array.isArray(topSurveys) || topSurveys.length === 0) {
      res.setHeader('Cache-Control', 'no-store');
      return res.status(503).json({ error: 'upstream_unavailable' });
    }

    const sidebarList = Array.isArray(sidebarRes?.data) ? sidebarRes.data : [];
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

    const totalVotesData = totalVotesRes?.data;

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (isFresh) {
      res.setHeader('Cache-Control', 'no-store');
    } else {
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate, s-maxage=60, stale-while-revalidate=3600');
    }
    return res.status(200).json({
      surveys: topSurveys,
      officialCount: topRes?.count ?? topSurveys.length,
      userCount: userCountRes?.count ?? 0,
      liveSurveys,
      popularSurveys,
      endingSoonSurveys,
      totalVotes: typeof totalVotesData === 'number' ? totalVotesData : null,
      fetchedAt: nowIso
    });
  } catch (err) {
    console.error('top-surveys error:', err);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({ error: 'upstream_unavailable' });
  }
}
