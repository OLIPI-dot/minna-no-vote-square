const axios = require('axios');
const cheerio = require('cheerio');
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
const { GoogleGenerativeAI } = require('@google/generative-ai');

// .env から環境変数を手動で読み込むらび！
const envPath = path.join(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    envContent.split('\n').forEach(line => {
        const [key, ...value] = line.split('=');
        if (key && value) {
            process.env[key.trim()] = value.join('=').trim().replace(/^['"]|['"]$/g, '');
        }
    });
}

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

const IS_DRY_RUN = process.argv.includes('--dry-run');
const LOG_FILE = path.join(__dirname, '..', 'labi_auto_post.log');
const BOT_STATUS_NAME = '[[LABI_AUTO_POST_STATUS_実況]]';

function log(msg) {
    const timestamp = new Date().toLocaleString('ja-JP');
    const logMsg = `[${timestamp}] ${msg}\n`;
    console.log(msg);
    fs.appendFileSync(LOG_FILE, logMsg);
}

async function recordBotStatus({ status, postedCount, reason, titles = [] }) {
    if (IS_DRY_RUN) return;
    try {
        const payload = {
            ran_at: new Date().toISOString(),
            status,
            posted_count: postedCount,
            reason,
            model: 'gemini-3.6-flash',
            titles: Array.isArray(titles) ? titles.slice(0, 5) : []
        };
        const { error } = await supabase.from('timeline_posts').insert([{
            name: BOT_STATUS_NAME,
            avatar: '🤖',
            content: JSON.stringify(payload)
        }]);
        if (error) {
            log(`⚠️ 実行メモの記録をスキップ: ${error.message}`);
        }
    } catch (e) {
        log(`⚠️ 実行メモの記録エラー: ${e.message}`);
    }
}

const RSS_FEEDS = [
    // 🥇 配信・YouTube・VTuber・ネットトレンド（最優先らび！）
    { url: 'https://panora.tokyo/feed/', source: 'PANORA' },
    { url: 'https://logtube.jp/feed/', source: 'LogTube' },
    { url: 'https://kai-you.net/contents/feed.rss', source: 'KAI-YOU' },
    { url: 'https://news.denfaminicogamer.jp/feed', source: '電ファミニコゲーマー' },

    // 🥈 ストリーマー・ゲーム配信・サブカル
    { url: 'https://automaton-media.com/feed/', source: 'AUTOMATON' },
    { url: 'https://www.gamespark.jp/rss20/index.rdf', source: 'Game*Spark' },
    { url: 'https://animeanime.jp/rss/index.rdf', source: 'アニメ！アニメ！' },
    { url: 'https://www.4gamer.net/rss/news_topics.xml', source: '4Gamer' },

    // 🥉 エンタメ・ネット話題
    { url: 'https://news.yahoo.co.jp/rss/categories/entertainment.xml', source: 'Yahoo!エンタメ' },
    { url: 'https://news.yahoo.co.jp/rss/media/natalien/all.xml', source: 'ナタリー' },
    { url: 'https://gigazine.net/news/rss_2.0/', source: 'GIGAZINE' }
];

/**
 * 🎥 ユーチュラ（YouTube・Kick・配信者・VTuber専門ニュース）から最新記事一覧を取得するらび！
 */
async function fetchYuturaLatest() {
    try {
        const res = await axios.get('https://yutura.net/', {
            timeout: 20000,
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36' }
        });
        const $ = cheerio.load(res.data);
        const list = [];
        $('a[href*="/news/archives/"]').each((_, el) => {
            const href = $(el).attr('href');
            if (!href) return;
            const link = href.startsWith('http') ? href : `https://yutura.net${href}`;
            const title = $(el).text().trim().replace(/\s+/g, ' ').replace(/\d{4}年\d{1,2}月\d{1,2}日.*$/, '').trim();
            if (title.length >= 12 && !list.some(item => item.link === link)) {
                list.push({
                    title,
                    link,
                    pubDateStr: new Date().toISOString(),
                    sourceName: 'ユーチュラ'
                });
            }
        });
        log(`🎥 ユーチュラから最新の配信・YouTubeニュースを ${list.length} 件取得しました！`);
        return list.slice(0, 15);
    } catch (e) {
        log(`⚠️ ユーチュラ取得エラー: ${e.message}`);
        return [];
    }
}

/**
 * 🕵️ YouTube検索（確信度チェック付き）
 */
async function searchYouTubeVideo(query) {
    try {
        let cleanQuery = query
            .replace(/\(.*?\)|（.*?）|【.*?】|\[.*?\]/g, '')
            .replace(/ - .*?$/g, '')
            .replace(/[、。・]/g, ' ')
            .trim();

        const refined = `${cleanQuery} ニュース`;
        log(`🔎 YouTube検索: [${refined}]`);
        const res = await axios.get(`https://www.youtube.com/results?search_query=${encodeURIComponent(refined)}`, {
            headers: { 'User-Agent': 'Mozilla/5.0' }
        });
        const html = res.data;
        const videoMatches = [...html.matchAll(/"videoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})".*?"title":\{"runs":\[\{"text":"(.*?)"\}\]/g)];

        if (videoMatches.length > 0) {
            const firstVideo = videoMatches[0];
            const videoId = firstVideo[1];
            const videoTitle = firstVideo[2].replace(/\\u([0-9a-fA-F]{4})/g, (m, p1) => String.fromCharCode(parseInt(p1, 16)));

            const mainKeywords = cleanQuery.split(/\s+/).filter(w => w.length >= 2);
            const matchCount = mainKeywords.filter(k => videoTitle.includes(k)).length;
            const matchRate = matchCount / (mainKeywords.length || 1);

            if (matchRate >= 0.4 || videoTitle.includes(mainKeywords[0])) {
                return `yt:${videoId}`;
            }
        }
    } catch (e) {
        log(`❌ YouTube検索エラー: ${e.message}`);
    }
    return null;
}

function stripHtml(str) {
    if (!str) return '';
    let text = str
        .replace(/<!\[CDATA\[|\]\]>/g, '')
        .replace(/<[^>]*>?/gm, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, ' ');

    // 🧹 より強力なノイズフィルターらびっ！
    const noisePatterns = [
        /【この記事に関する別の画像を見る】.*/g,
        /\[関連記事\].*/g,
        /【関連記事\].*/g,
        /\[ 続きを読む \].*/g,
        /…続きを[読よ]む.*/g,
        /\[Photo\].*/g,
        /■[ 　]*詳細はこちら.*/g,
        /（[^）]*編集部）/g,
        /（取材協力：[^）]*）/g,
        /^\d+コメント\d+件/g,
        /◆.*?はこちら/g,
        /📌.*?はこちら/g,
        /【おすすめ記事】.*/g,
        /【写真】.*/g,
        // 📸 「=本人提供朝日新聞社」「=撮影」など画像クレジット行を除去
        /=[^。\n]{0,30}(提供|撮影|新聞社|通信社|ロイター|AFP|AP)/g,
        /写真・図版/g,
        /^\s*（?[^。\n]{0,20}(編集部|記者)[）]?\s*$/gm
    ];
    noisePatterns.forEach(p => text = text.replace(p, ''));

    return text.trim();
}



// 🤖 AI自動要約・タグ生成用の標準プロンプト定義（JSONフォーマット＆十分なmax_tokens）
const AI_SUMMARY_OPTIONS = {
    max_tokens: 4096, // 文章が途中で途切れないよう十分に確保（上限であり、使った分だけ課金）
    thinkingConfig: { thinkingLevel: 'low' } // 思考トークンを抑えてコスト削減（要約品質は計測で同等を確認済み）
};
let useThinkingConfig = true; // APIが設定を拒否した場合は自動で外す

const AI_SUMMARY_PROMPT = (articleContent) => `
以下のフォーマットのJSON形式のみを出力してください。余計な解説文やマークダウンの枠組みは不要です。

{
  "category": "ニュース, 芸能, 話題, エンタメ, ゲーム, その他のいずれか",
  "point1_title": "要点見出し1（15字以内）",
  "point1_desc": "要点説明1（80〜100字）",
  "point2_title": "要点見出し2（15字以内）",
  "point2_desc": "要点説明2（80〜100字）",
  "point3_title": "要点見出し3（15字以内）",
  "point3_desc": "要点説明3（80〜100字）",
  "rabi_comment": "記事の具体名に触れたらびの長めの感想（80〜120字）",
  "keyword_title": "専門用語（なければ空文字）",
  "keyword_desc": "用語の1行解説（なければ空文字）",
  "tags": ["固有名詞1", "固有名詞2", "トピック"],
  "survey_question": "記事の核心を突いた投票の問いかけ（30字以内）",
  "survey_options": [
    "選択肢1（前向き・期待・賛成の意見）",
    "選択肢2（別の視点やこだわり）",
    "選択肢3（慎重・懸念・反対・様子見の意見）",
    "選択肢4（あまり関心がない・様子見）"
  ],
  "netizen_comments": [
    "ネット民の反応1（短め、2ch風の口調で）",
    "ネット民の反応2（短め、2ch風の口調で）",
    "ネット民の反応3（短め、2ch風の口調で）"
  ]
}

【必須ルール（絶対遵守）】
・category は必ず指定された6つのうち1つを選んでください。
・point1_title から point3_desc、rabi_comment, tags, survey_question, survey_options, netizen_comments のキーは【いかなる場合も省略せず、必ず全て】出力してください。
・要約（desc）は必ず指定の文字数（80〜100文字程度）で、読者にニュースの詳細がしっかり伝わるボリュームにしてください。本文の冒頭の丸写しは厳禁です。
・rabi_comment に関する禁止事項：「話題のニュースだね！」のような汎用的な定型文は【厳禁】です。必ず記事の核心に触れ、80文字以上のしっかりとした感想にしてください。
・keyword_title と keyword_desc は原則必須です。
・検索SEOルール（最重要）：英語・ローマ字・横文字のユニット名・新企画名・イベント名・作品名（例：ATELIER FLOS、SUMMON TAPEなど）が登場する場合は、「〇〇 読み方」「〇〇 意味（どんなグループ・企画？）」で検索した人に検索結果スニペットだけで答えが伝わるよう、**必ず point1_desc（要約1）の冒頭付近に『英語名（読み方：カタカナ読み）』と『どんな意味・どんなグループ/企画か』を明記**し、keyword_title / keyword_desc にも詳しく解説を入れてください（確かな読み方が記事内にない場合のみ推測は避けてください）。
・tags の最優先ルール：記事タイトルに含まれる「作品名」「製品名」「企業名」「人物名」は【必ず最優先で1〜2個目にタグとして抽出】してください。英語名にカタカナ読みがある場合は、カタカナ表記もタグに含めてください。
・tags に「ニュース」「まとめ」「注目」「話題」などの抽象的で無意味なワードは出力禁止です。記事から直接、固有名詞を中心に3〜4個抽出してください。
・survey_options は必ず4つの文字列の配列として出力してください。
・要約（desc）や感想の文末に、「（89文字）」のような文字数の表記は【絶対に付けないでください】。文字数は内部の目安であり、出力には含めません。
・途中で文章が切れないよう、必ず完全なJSON形式で最後まで出力してください。

【記事テキスト】
${articleContent}
`.trim();



// ⏱️ GitHub Actions のジョブは10分で強制終了されるため、時間に余裕をもって切り上げるらび！
const SCRIPT_START_TIME = Date.now();
const elapsedMs = () => Date.now() - SCRIPT_START_TIME;
const NEW_ARTICLE_CUTOFF_MS = 5 * 60 * 1000;   // 5分を過ぎたら新しい記事には取りかからない
const AI_RETRY_CUTOFF_MS = 6.5 * 60 * 1000;   // 6.5分を過ぎたらAIのリトライもしない
const GEMINI_TIMEOUT_MS = 90 * 1000;          // AIの返事を待つのは最大90秒まで

// 🤖 Gemini APIクライアントの初期化（APIキーがない場合はnull → フォールバック処理へ）
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
let geminiModel = null;
if (GEMINI_API_KEY) {
    try {
        const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
        // 🛡️ Google側が混雑して返事が来ないとき、いつまでも固まらないよう待ち時間に上限を付ける
        geminiModel = genAI.getGenerativeModel({ model: 'gemini-3.6-flash' }, { timeout: GEMINI_TIMEOUT_MS });
        log('🤖 Gemini AI モデル初期化完了らび！');
    } catch (e) {
        log(`⚠️ Gemini初期化エラー: ${e.message}（フォールバック処理を使用します）`);
    }
} else {
    log('⚠️ GEMINI_API_KEY が設定されていません。AI要約はフォールバック処理を使用します。');
}

let consecutive503Count = 0;

/**
 * 🤖 Gemini APIで要約を生成（JSON形式・最大2回、混雑時は枠を温存）
 */
async function generateAISummary(articleContent) {
    if (!geminiModel || !articleContent || articleContent.length < 80) return null;
    if (global.isQuotaExceeded || global.isServiceOverloaded || global.isTimeBudgetHit) return null;

    let lastError = null;
    let alreadyWaited = false;
    for (let attempt = 1; attempt <= 2; attempt++) {
        if (attempt > 1) {
            if (elapsedMs() > AI_RETRY_CUTOFF_MS) {
                global.isTimeBudgetHit = true;
                log('⏱️ 実行時間が長くなってきたため、この記事のリトライはやめておきます。');
                break;
            }
            if (!alreadyWaited) {
                log(`⏳ リトライ待機します... (試行 ${attempt}/2)`);
                await new Promise(r => setTimeout(r, 2000));
            }
        }
        alreadyWaited = false;
        try {
            const truncated = articleContent.substring(0, 2500); // 少し増やして情報量を確保
            const result = await geminiModel.generateContent({
                contents: [{ role: 'user', parts: [{ text: AI_SUMMARY_PROMPT(truncated) }] }],
                generationConfig: {
                    maxOutputTokens: AI_SUMMARY_OPTIONS.max_tokens,
                    responseMimeType: "application/json",
                    ...(useThinkingConfig ? { thinkingConfig: AI_SUMMARY_OPTIONS.thinkingConfig } : {})
                }
            });
            const u = result.response.usageMetadata;
            if (u) log(`📊 トークン使用量: 入力${u.promptTokenCount} / 思考${u.thoughtsTokenCount || 0} / 出力${u.candidatesTokenCount} / 合計${u.totalTokenCount}`);
            const responseText = result.response.text().trim();
            const jsonMatch = responseText.match(/```json\s*([\s\S]*?)\s*```/) || responseText.match(/(\{[\s\S]*\})/);
            const jsonString = jsonMatch ? jsonMatch[1].trim() : responseText;
            
            if (jsonString) {
                const parsed = JSON.parse(jsonString);
                // 全ての必須キーが存在し、かつ空文字でないことを厳格にチェック
                if (
                    parsed && 
                    parsed.point1_title?.trim() && parsed.point1_desc?.trim() && 
                    parsed.point2_title?.trim() && parsed.point2_desc?.trim() && 
                    parsed.rabi_comment?.trim() &&
                    Array.isArray(parsed.tags) &&
                    parsed.survey_question?.trim() &&
                    Array.isArray(parsed.survey_options) &&
                    parsed.survey_options.length === 4 &&
                    Array.isArray(parsed.netizen_comments)
                ) {
                    consecutive503Count = 0;
                    log(`✨ AI要約＆タグ生成成功！(試行 ${attempt}回目)`);
                    // 🧹 万一AIが文末に「（89文字）」を付けてしまっても、保存前に除去する
                    const stripCount = (v) => typeof v === 'string' ? v.replace(/\s*[（(]\s*\d+\s*(?:文字|字)\s*[）)]/g, '').trim() : v;
                    Object.keys(parsed).forEach(k => {
                        if (Array.isArray(parsed[k])) parsed[k] = parsed[k].map(stripCount);
                        else parsed[k] = stripCount(parsed[k]);
                    });
                    return parsed;
                } else {
                    throw new Error("必須フィールド（point2_descやrabi_commentなど）が欠落しています");
                }
            } else {
                throw new Error("JSONフォーマットとしてパースできませんでした");
            }
        } catch (e) {
            const msg = e.message || '';
            lastError = msg;
            log(`⚠️ AI要約エラー (試行 ${attempt}/2): ${msg}`);

            // 503（混雑）時は連続発生で早期撤退して無料枠を温存する
            if (/503 Service Unavailable|high demand|overloaded/i.test(msg)) {
                consecutive503Count++;
                if (consecutive503Count >= 2) {
                    global.isServiceOverloaded = true;
                    log('🛑 Gemini側が混雑（503）しているため、無料枠を温存してこの回は早期終了します。');
                    return null;
                }
                if (attempt < 2 && elapsedMs() + 15000 <= AI_RETRY_CUTOFF_MS) {
                    log('⏳ Gemini側が混雑中のため、15秒待ってから1回だけ再試行します...');
                    await new Promise(r => setTimeout(r, 15000));
                    alreadyWaited = true;
                    continue;
                }
                global.isTimeBudgetHit = true;
                return null;
            }

            // 429（1分上限 vs 1日上限）の切り分け
            if (/per minute|PerMinute/i.test(msg)) {
                const delayMatch = msg.match(/"retryDelay"\s*:\s*"(\d+)s"/i) || msg.match(/retry in\s+(\d+(?:\.\d+)?)s/i);
                const waitSec = (delayMatch ? Math.ceil(Number(delayMatch[1])) : 60) + 2;
                const waitMs = waitSec * 1000;
                if (attempt < 2 && elapsedMs() + waitMs <= AI_RETRY_CUTOFF_MS) {
                    log(`⏳ 1分間のリクエスト上限（RPM）のため、${waitSec}秒待ってから再試行します...`);
                    await new Promise(r => setTimeout(r, waitMs));
                    alreadyWaited = true;
                    continue;
                }
                global.isTimeBudgetHit = true;
                return null;
            } else if (/quota exceeded|per day|PerDay|429 Too Many Requests/i.test(msg)) {
                global.isQuotaExceeded = true;
                log('🛑 本日のGemini API無料枠の上限に達したため、これ以上のリトライを停止します。');
                return null;
            }

            // 思考設定そのものが拒否された場合は、設定を外して次の試行へ
            if (useThinkingConfig && /thinking/i.test(msg)) {
                useThinkingConfig = false;
                log('ℹ️ thinkingConfigを無効化して再試行します。');
            }
        }
    }
    
    log(`❌ AI要約、2回の試行でも失敗しました: ${lastError}`);
    return null;
}



// 🚫 古いブラックリストやタグフィルター（filterTags）は完全撤廃されました

/**
 * 📖 Cheerioを使ってHTMLから不要なナビや広告を除去し、メイン本文を抽出するらび！
 */
function extractMainContent(html) {
    if (!html) return { mainText: '', paragraphs: [] };
    const $ = cheerio.load(html);

    // 1. 関連記事、サイドバー、ナビゲーション、広告、スクリプトなどの不要タグを完全削除
    $('aside, footer, header, nav, iframe, script, style, noscript, svg, form').remove();
    $('.related-articles, .related_articles, .recommend-box, .recommend, .ad-container, .ad, .sidebar, .menu, .tags-list, .category-list, .sns-share, .comments-area, .comment-box, .author-profile').remove();
    $('[class*="related"], [class*="recommend"], [class*="banner"], [class*="footer"], [class*="header"]').remove();
    // 追加の強力なノイズ除去（他記事の混入を防止！）
    $('[class*="pickup"], [id*="pickup"], [class*="ranking"], [id*="ranking"], [class*="popular"], [id*="popular"], [class*="readmore"], [id*="readmore"], [class*="list"], [id*="list"], [class*="link"], [id*="link"]').remove();
    $('.article-list, .article_list, .post-list, .p-pickup, .c-pickup, .c-article_list, .related-links, .new-articles').remove();

    // 2. メイン本文エリア（articleやmain、主要コンテナ）を特定
    let $body = $('article');
    if ($body.length === 0) $body = $('[class*="articleBody"], [class*="article-body"], [class*="entry-content"], main');
    if ($body.length === 0) $body = $('body');

    // 2.5 画像キャプション・クレジット・figcaptionを完全除去
    $body.find('figure, figcaption, .caption, .credit, .photo-caption, [class*="caption"], [class*="credit"], [class*="photo"], .image-credit, .photo-desc, [class*="img-caption"], [class*="figure"]').remove();
    // 「写真・図版」という文字列を含む要素も除去
    $body.find('p, span, div').each((_, el) => {
        const t = $(el).text().trim();
        if (t.length < 80 && (t.includes('写真・図版') || t.match(/=[^。]{0,20}(提供|撮影|新聞社)/))) {
            $(el).remove();
        }
    });

    // 3. 本文中の段落（<p>）を抽出
    const paragraphs = [];
    $body.find('br').replaceWith('\n');
    $body.find('p, div.article-body-inner, div.paragraph, .highLightSearchTarget, div[class*="ArticleBody"]').each((_, el) => {
        const rawText = $(el).text().trim();
        const lines = rawText.split('\n').map(l => l.trim().replace(/\s+/g, ' ')).filter(Boolean);
        lines.forEach(txt => {
            const isCaption = txt.length < 150 && (
                txt.includes('撮影') || txt.includes('REUTERS') || txt.includes('Reuters') || 
                txt.includes('Photo') || txt.includes('Getty') || txt.includes('AP') || 
                txt.includes('AFP') || txt.includes('写真：') || txt.includes('提供：') ||
                txt.includes('©') || txt.includes('(C)') || txt.includes('（C）') ||
                txt.match(/[（(][^）)]*(?:通信|新聞|ロイター|写真|撮影)[^）)]*[）)]/) ||
                txt.match(/=[^。]{0,20}(提供|撮影|朝日新聞|読売新聞|毎日新聞|産経新聞|共同通信|時事通信|ロイター|AFP)/) ||
                txt.match(/^[^。]{0,30}(新聞社|通信社|写真部)$/) ||
                txt.match(/^（?[^。]{0,20}(編集部|記者)[）]?$/)
            );
            
            if (!isCaption && 
                txt.length >= 20 &&
                !txt.includes('JavaScript') &&
                !txt.includes('利用規約') &&
                !txt.includes('プライバシー') &&
                !txt.includes('Cookie') &&
                !txt.match(/^[Cc]opyright/) &&
                !txt.match(/^All rights/) &&
                !txt.includes('関連記事：') &&
                !txt.includes('関連リンク：')) {
                paragraphs.push(txt);
            }
        });
    });

    // フォールバック: もしノイズ除去が効きすぎて段落が少なすぎる場合は、シンプルに記事段落を救出するらび！
    if (paragraphs.join('').length < 200) {
        const $fallback = cheerio.load(html);
        $fallback('script, style, aside, nav, footer, .related, .ranking, .ad, figure, figcaption').remove();
        $fallback('article p, .entry-content p, .article-body p, .post-content p, main p').each((_, p) => {
            const t = $fallback(p).text().trim().replace(/\s+/g, ' ');
            if (t.length >= 20 && !paragraphs.includes(t)) {
                paragraphs.push(t);
            }
        });
    }

    const mainText = paragraphs.join('\n\n').trim();
    return { mainText, paragraphs };
}

/**
 * 📖 ニュースサイトからリッチな解説文と画像を取得するらび！
 */
async function fetchRichData(url, newsTitle = '') {
    try {
        let res = await axios.get(url, { timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36' } });
        let html = res.data;

        // 🛡️ Yahoo!ニュースの「あっちへ行って」対策（PickUPページから記事本体へ）
        if (url.includes('news.yahoo.co.jp/pickup/')) {
            const articleUrl = html.match(/href="(https:\/\/news\.yahoo\.co\.jp\/articles\/[^"]+)"/)?.[1];
            if (articleUrl) {
                log(`🔗 Yahoo本体へジャンプ中: ${articleUrl}`);
                res = await axios.get(articleUrl, { timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36' } });
                html = res.data;
            }
        }

        // 1. OGP系の基本情報を取得
        const ogDesc = html.match(/<meta property="og:description" content="([^"]+)"/i)?.[1];
        const ogImage = html.match(/<meta property="og:image" content="([^"]+)"/i)?.[1];

        // 2. Cheerioを使ってクリーンな本文と段落を抽出
        const { mainText, paragraphs } = extractMainContent(html);
        // アコーディオン表示用に、3行でカットせず十分な長さを取得するらび！
        const mainParagraphs = paragraphs.slice(0, 20); 

        let richDescription = '';
        mainParagraphs.forEach(para => {
            richDescription += `${para}\n\n`;
        });
        richDescription = richDescription.trim();

        // ⚡ 要約カード用: Gemini AIで高品質な要約を生成！
        let summaryObj = null;

        // 🤖 Gemini APIで要約を生成（APIキーがある場合）
        let fullText = mainText;
        if (!fullText || fullText.length < 80) {
            log(`⚠️ 警告: 抽出された本文が極端に短いです (${fullText?.length || 0}文字)。写真のキャプションのみを誤取得した等のパース漏れの可能性があります。`);
            // 本文が短すぎる場合、ogDescの方が充実していれば代替または結合してAIの文脈崩壊（ムンバイ事件等）を防ぐ
            if (ogDesc && ogDesc.length > (fullText?.length || 0)) {
                fullText = ogDesc + (fullText ? '\n\n' + fullText : '');
                log(`💡 og:description のテキストで本文を補完しました。補完後の長さ: ${fullText.length}文字`);
                if (!richDescription || richDescription.length < 50) {
                    richDescription = fullText;
                }
            }
        } else if (!fullText) {
            fullText = richDescription || ogDesc || '';
        }

        log(`📄 最終的に抽出された本文の長さ: ${fullText.length}文字`);
        
        if (fullText.length < 80) {
            log(`⚠️ 本文が短すぎます（80文字未満）。AIのハルシネーション（嘘の生成や意味不明な選択肢）を防ぐため、このニュースをスキップします。`);
            return { description: null, image: null, summaryObj: null };
        }

        if (geminiModel && fullText.length >= 80) {
            summaryObj = await generateAISummary(fullText);
            
            // 🤖 有料枠なので待機時間を短縮（少しだけサーバーに優しく）
            await new Promise(r => setTimeout(r, 2000));
        }

        // 🚫 従来の手抜きフォールバック（タイトルのコピペ代用など）は完全撤廃。
        // AI生成に失敗した場合は、summaryObjはnullのままとなり、正しい要約データのみがDBに保存されます。

        if (summaryObj) {
            richDescription = `[[SUMMARY:\n${JSON.stringify(summaryObj, null, 2)}\n]]\n\n${richDescription}`;
        }

        return { description: richDescription, image: ogImage, mainText: fullText, summaryObj };
    } catch (e) {
        log(`[Rich Fetch Error] ${url} -> ${e.message}`);
    }
    return { description: null, image: null, summaryObj: null };
}

function classifyNews(title, description) {
    const textLower = (title + ' ' + (description || '')).toLowerCase();
    const scores = { 'エンタメ': 20, '話題': 15, 'ゲーム': 0, '芸能': 0, 'ニュース': 0 }; // 配信・エンタメ・話題を優先らび！🎥✨
    const keywords = {
        'エンタメ': ['映画', 'ドラマ', 'アニメ', '音楽', 'アイドル', '漫画', 'コミック', '声優', 'youtube', 'youtuber', 'vtuber', 'kick', 'twitch', '配信', 'ストリーマー', '実況', 'チャンネル', '登録者', 'にじさんじ', 'ホロライブ'],
        '芸能': ['芸能', '不倫', '結婚', '熱愛', '退所', 'スター', '俳優', '女優', 'タレント', '芸人'],
        '話題': ['sns', 'ネットで', 'バズ', '炎上', '流行', 'x', 'twitter', 'tiktok', 'インスタ', 'ban', '謝罪', '批判', '物議'],
        'ニュース': ['政治', '経済', '社会', '事件', '事故', '科学', '国際', '物価'],
        'ゲーム': ['ps5', 'switch', 'steam', 'ゲーム', 'プレイステーション', 'ニンテンドー', 'esports', 'rpg', 'fps', 'インディー', 'mod', 'pcゲーム', 'xbox', 'オープンワールド', '新作タイトル', 'スプラ', 'ポケカ', 'マイクラ', 'スト6', 'valorant', 'apex']
    };
    for (const [cat, words] of Object.entries(keywords)) {
        words.forEach(w => { if (textLower.includes(w)) scores[cat] += 20; });
    }
    // 🎬 出典サイトによる優先度調整
    if (textLower.includes('mdpr.jp')) scores['芸能'] += 30;
    if (textLower.includes('kai-you.net')) scores['話題'] += 30;
    if (textLower.includes('denfaminicogamer')) scores['ゲーム'] += 30;

    const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
    return sorted[0][1] === 0 ? 'その他' : sorted[0][0];
}

const STOP_WORDS = new Set([
    'ニュース', '今日', '最新', '発表', '更新', '情報', '話題', '日本', '世界', '速報', '記事', '公開', '解説', 'まとめ', '決定', '対応', '注意', '登場', '開始', '開催', '変更', '追加', '一部', '無料', '配信', '発売', '時間', '今回', '内容', '確認', '可能', '予定', '影響', '警戒', '現在', '今後', '理由', '原因', '結果', '過去', '今年', '来年', '時代', '最高', '最大', '注目', '期待', '人気', 'ファン', 'イベント', 'キャンペーン', 'アップデート', 'リリース', '詳細', '紹介', '特集', '映像', '動画', '写真', '画像',
    'ゲーム', 'アニメ', '映画', '漫画', '音楽', 'スマホ', 'アプリ', 'アイドル', 'テレビ', 'ドラマ', 'キャラクター', 'キャラ', 'コラボ', 'シリーズ', 'プレイ', '主人公', 'グッズ', '作品'
]);

function extractKeywords(title) {
    const clean = (title || '').replace(/[「」『』【】（）()！？!?]/g, ' ');
    const matches = clean.match(/[一-龥]{2,}|[ァ-ヴー]{2,}|[a-zA-Z0-9]{3,}/g) || [];
    return matches.filter(w => !STOP_WORDS.has(w));
}

function hasDuplicateTopic(title, postedTitles) {
    const k1 = extractKeywords(title);
    if (k1.length === 0) return null;
    for (const pTitle of postedTitles) {
        const k2 = extractKeywords(pTitle);
        const intersection = k1.filter(w => k2.includes(w));
        if (intersection.length > 0) {
            return intersection[0];
        }
    }
    return null;
}

async function startAutoPosting() {
    log('🚀 プレミアム自動投稿エンジン 起動らびっ！！ (長文リッチ＆エンタメ強化版) ' + (IS_DRY_RUN ? ' (DRY RUN)' : ''));

    // 🎥 1. まずユーチュラ（YouTube・Kick・配信者・VTuber）の最新記事を取得！
    const yuturaNews = await fetchYuturaLatest();

    // 🎲 2. 配信・VTuber・ゲーム・サブカル系RSSフィードを取得（上位4件を優先し残りをシャッフル）
    const priorityFeeds = RSS_FEEDS.slice(0, 4);
    const otherFeeds = RSS_FEEDS.slice(4).sort(() => Math.random() - 0.5);
    const orderedFeeds = [...priorityFeeds, ...otherFeeds];

    let rssNews = [];
    for (const feedObj of orderedFeeds) {
        const feedUrl = typeof feedObj === 'string' ? feedObj : feedObj.url;
        const feedSource = typeof feedObj === 'string' ? 'ニュース' : feedObj.source;
        try {
            const response = await axios.get(feedUrl, { timeout: 30000, headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36' } });
            const feedData = response.data;
            const items = feedData.match(/<item>([\s\S]*?)<\/item>/g) || [];
            for (const item of items) {
                const title = stripHtml(item.match(/<title>([\s\S]*?)<\/title>/)?.[1]);
                const link = stripHtml(item.match(/<link>([\s\S]*?)<\/link>/)?.[1]);
                const pubDateStr = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || item.match(/<dc:date>([\s\S]*?)<\/dc:date>/)?.[1];

                if (!title || !link) continue;

                // 🕒 鮮度チェック: 24時間以内の記事だけを採用するらび！
                if (pubDateStr) {
                    const pubDate = new Date(pubDateStr);
                    const now = new Date();
                    const diffMs = now - pubDate;
                    if (diffMs > 24 * 60 * 60 * 1000) {
                        continue;
                    }
                } else {
                    continue;
                }

                rssNews.push({ title, link, pubDateStr, sourceName: feedSource });
            }
        } catch (e) {
            log(`❌ フィード取得失敗: ${feedUrl} -> ${e.message}`);
        }
    }

    // 🎶 ユーチュラ（配信・YouTube・Kick）の記事と、VTuber・ゲーム・トレンドRSSの記事をバランスよく交互に並べるらび！
    let allNews = [];
    const maxLen = Math.max(yuturaNews.length, rssNews.length);
    for (let i = 0; i < maxLen; i++) {
        if (i < yuturaNews.length) allNews.push(yuturaNews[i]);
        if (i < rssNews.length) allNews.push(rssNews[i]);
    }

    const { data: recentSurveys } = await supabase.from('surveys').select('title, description, category').order('created_at', { ascending: false }).limit(500);
    const normalize = (t) => (t || '').replace(/[\s、。！？「」『』]/g, '').toLowerCase();
    const recentNormTitles = new Set(recentSurveys?.map(s => normalize(s.title)) || []);

    let count = 0;
    const runPostedTitles = [];
    let attemptCount = 0;
    const POST_LIMIT = 5; // 1回5件へ増量！ (1日4回実行で合計最大20本/日) 🥕
    const MAX_ATTEMPTS = 25; // 5件確実に確保できるよう試行回数上限を25回に拡張
    
    // 🎲 カテゴリの偏りを防ぐための記録用（1回の実行の中でカテゴリをバラバラにする）
    const postedCategories = new Set();

    // 📝 話題の重複を防ぐために採用されたタイトルを記録（直近12件＝約3日分を初期値としてセット）
    const recent12Titles = recentSurveys?.slice(0, 12).map(s => s.title) || [];
    const postedTitles = [...recent12Titles];

    for (const news of allNews) {
        if (count >= POST_LIMIT) break;
        if (elapsedMs() > NEW_ARTICLE_CUTOFF_MS) {
            global.isTimeBudgetHit = true;
            log(`⏱️ 実行開始から5分が経ったため、今回はここまでにします（${count}件投稿済み）。`);
            break;
        }
        if (attemptCount >= MAX_ATTEMPTS) {
            log(`⚠️ 最大試行回数（${MAX_ATTEMPTS}回）に達したため、処理を打ち切ります。`);
            break;
        }
        if (recentNormTitles.has(normalize(news.title))) continue;

        // 🎲 類似話題の重複ブロック！
        const dupKeyword = hasDuplicateTopic(news.title, postedTitles);
        if (dupKeyword) {
            log(`⏭️ 類似話題（キーワード: ${dupKeyword}）のため事前スキップ: ${news.title}`);
            continue;
        }

        // 🎲 API呼び出し前にタイトルだけで簡易判定し、同一カテゴリの連続をなるべく防ぐ（ただし完全に枯渇しないよう今回はブロックを解除）
        // const preCat = classifyNews(news.title, '');
        // if (postedCategories.has(preCat) && preCat !== 'その他') { ... }

        attemptCount++;
        log(`🔍 リード文をリッチ化中 (${attemptCount}/${MAX_ATTEMPTS}): ${news.title}`);
        const richData = await fetchRichData(news.link);

        if (global.isQuotaExceeded || global.isServiceOverloaded || global.isTimeBudgetHit) {
            if (global.isQuotaExceeded) {
                log(`🛑 APIリミットに達したため、本日の自動投稿バッチを早期終了します。`);
            } else if (global.isServiceOverloaded) {
                log(`🛑 Gemini側の混雑（503）が続いているため、無料枠を温存してこの回を早期終了します。`);
            } else {
                log(`⏱️ 実行時間の安全上限に達したため、この回を早期終了します。`);
            }
            break; // ニュース取得ループ自体を抜けて処理終了
        }

        if (!richData.description || richData.description.length < 50) continue;

        try {
            // ⚠️ AI要約が生成できなかった場合は、YouTube検索や投稿処理を行わず即スキップ！
            if (!richData.summaryObj) {
                log(`⚠️ 警告: AI要約の生成に失敗したため、投稿を強制スキップします: ${news.title}`);
                continue;
            }

            let cat = richData.summaryObj?.category;
            const validCategories = ['ニュース', '芸能', '話題', 'エンタメ', 'ゲーム', 'その他'];
            if (!cat || !validCategories.includes(cat)) {
                cat = classifyNews(news.title, richData.description);
            }
            let imageUrl = await searchYouTubeVideo(news.title);
            if (!imageUrl) imageUrl = richData.image || 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?auto=format&fit=crop&q=80&w=1000';

            // 🚫 Yahoo画像の保存を完全ブロック（期限切れによる白画像化を防ぎ、フロント側で「🐰 No Image」を表示させるため）
            if (imageUrl && imageUrl.includes('yimg.jp')) {
                imageUrl = null;
            }

            // 🏷️ 要約AIが生成したタグをそのまま使用（フォールバック完全撤廃）
            let tags = [];
            if (richData.summaryObj && Array.isArray(richData.summaryObj.tags)) {
                tags = richData.summaryObj.tags.map(t => String(t).trim()).filter(t => t.length > 0);
            }
            if (richData.summaryObj && Array.isArray(richData.summaryObj.netizen_comments)) {
                richData.summaryObj.netizen_comments.forEach(comment => {
                    if (comment && String(comment).trim()) {
                        tags.push(`comment:${String(comment).trim()}`);
                    }
                });
            }
            let options = ['とても興味がある！', '普通に気になる・知りたい', 'あまり関心がない', '正直、どうでもいいかな'];
            if (richData.summaryObj && Array.isArray(richData.summaryObj.survey_options) && richData.summaryObj.survey_options.length >= 4) {
                options = richData.summaryObj.survey_options.slice(0, 4);
            }

            // 🏷️ 出典元をタイトルから抜き出すらび！
            const sourceMatch = news.title.match(/[（\(](.*?)[）\)]$/);
            const sourceName = sourceMatch ? sourceMatch[1] : (news.sourceName || 'ニュース');

            const finalDesc = `${richData.description}\n\n（出典：${sourceName}）\n\n[続きを読む](${news.link})`;

            log(`🚀 プレミアム投稿準備OK: ${news.title} (${cat}) [Options: ${options.slice(0, 2).join(',')}...]`);
            if (!IS_DRY_RUN) {
                const deadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
                const { data: sData, error: sErr } = await supabase.from('surveys').insert([{
                    title: news.title,
                    description: finalDesc,
                    category: cat,
                    image_url: imageUrl,
                    user_id: '86819a93-5182-4299-906d-74d3202996e3',
                    is_official: true,
                    visibility: 'public',
                    tags: tags,
                    deadline,
                    source_published_at: news.pubDateStr ? new Date(news.pubDateStr).toISOString() : null
                }]).select();
                if (sErr) throw sErr;
                const surveyId = sData[0].id;

                // 🌸 サクラ票（初期票）を解除：すべて0票スタートにして本物の投票だけを集計するらび！
                const totalSeedVotes = 0;
                const optionVotes = options.map(() => 0);

                await supabase.from('options').insert(options.map((name, idx) => ({ 
                    survey_id: surveyId, 
                    name, 
                    votes: optionVotes[idx] 
                })));
                
                // 🌸 アンケートの総投票数も更新しておく
                await supabase.from('surveys').update({ total_votes: totalSeedVotes }).eq('id', surveyId);

                log(`✅ プレミアム投稿成功らび！(初期票:${totalSeedVotes}票): ${news.title}`);
            }
            
            postedCategories.add(cat);
            postedTitles.push(news.title); // 今回採用したタイトルを話題ブロック用に追加
            runPostedTitles.push(news.title);
            count++;
            
            // 🛡️ API制限(429/RPM=5)を確実に回避するため、次の記事に行く前に13秒間待機する
            if (count < POST_LIMIT) {
                log(`⏳ ${count}件目完了！APIレートリミット回避のため、13秒間待機（スリープ）します...`);
                await new Promise(r => setTimeout(r, 13000));
            }
        } catch (e) { log(`❌ 投稿失敗: ${e.message}`); }
    }
    let finalStatus = 'posted';
    let finalReason = `${count}件投稿しました✨`;

    if (count > 0) {
        if (global.isServiceOverloaded) {
            finalReason = `${count}件投稿（途中でGemini混雑のため終了）`;
        } else if (global.isQuotaExceeded) {
            finalReason = `${count}件投稿（途中で無料枠上限のため終了）`;
        } else if (global.isTimeBudgetHit) {
            finalReason = `${count}件投稿（時間上限のため終了）`;
        }
    } else {
        if (global.isQuotaExceeded) {
            finalStatus = 'quota';
            finalReason = '本日のAPI無料枠（20回）到達のためお休み';
            log(`🍵 本日のAPI無料枠（20回）を使い切っているため、この回はお休みして正常終了しますらび！`);
        } else if (global.isServiceOverloaded) {
            finalStatus = 'overloaded';
            finalReason = 'Gemini混雑（503）のため温存してお休み';
            log(`🍵 Gemini側が混雑（503）していたため、無料枠を温存してお休みしましたらび！`);
        } else if (global.isTimeBudgetHit) {
            finalStatus = 'timeout';
            finalReason = 'Gemini応答待ち上限のためお休み';
            log(`🍵 Gemini側が混み合っていて時間内に投稿できなかったため、この回はお休みして正常終了しますらび！`);
        } else {
            finalStatus = 'empty';
            finalReason = '新規の投稿対象なし・スキップ（0件）';
            log(`❌ 投稿件数が0件だったため、エラーとして異常終了します。`);
        }
    }

    await recordBotStatus({
        status: finalStatus,
        postedCount: count,
        reason: finalReason,
        titles: runPostedTitles
    });

    if (count === 0 && !global.isQuotaExceeded && !global.isServiceOverloaded && !global.isTimeBudgetHit) {
        process.exit(1);
    }
    log(`✨ 自動投稿完了らび！`);
}

startAutoPosting().catch(console.error);
