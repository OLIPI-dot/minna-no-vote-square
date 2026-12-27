const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// 1. 環境変数の読み込み (GitHub Actions または Local)
const envPath = path.join(process.cwd(), '.env');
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

if (!supabaseUrl || !supabaseKey) {
    console.error('❌ 環境変数が設定されていません。(VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// バッチ削除ヘルパー
async function batchDelete(table, column, ids) {
    let totalDeleted = 0;
    for (let i = 0; i < ids.length; i += 200) {
        const chunk = ids.slice(i, i + 200);
        const { error: dErr } = await supabase.from(table).delete().in(column, chunk);
        if (dErr) {
            console.error(`❌ ${table} の削除エラー:`, dErr);
        } else {
            totalDeleted += chunk.length;
        }
    }
    return totalDeleted;
}

// 1000件上限を超えて全件取得するページングヘルパー
async function fetchAll(table, cols) {
    const all = [];
    for (let from = 0; ; from += 1000) {
        const { data, error } = await supabase.from(table).select(cols).range(from, from + 999);
        if (error) throw error;
        if (!data || data.length === 0) break;
        all.push(...data);
        if (data.length < 1000) break;
    }
    return all;
}

async function cleanupOldOfficialSurveys() {
    // 365日（1年）前の日付を計算
    const oneYearAgo = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString();
    console.log(`📅 基準日: ${oneYearAgo} 以前の公式ニュースを検索します。`);

    // 1. 削除対象の公式ニュースを取得
    // 🛡️ ユーザーの投稿を絶対に消さないために eq('is_official', true) を必須にする！
    const { data: oldSurveys, error: fetchErr } = await supabase
        .from('surveys')
        .select('id, title, created_at')
        .eq('is_official', true)
        .lt('created_at', oneYearAgo)
        .limit(200); // 🛡️ 1回あたりの削除量を抑えて Disk IO を守る（残りは次回に少しずつ）

    if (fetchErr) {
        // 🛡️ DBが混み合っているときは無理せず次回に回す（ワークフロー全体を失敗させない）
        console.warn('⚠️ 削除対象の検索がうまくいかなかったため、今回はお掃除をスキップします:', fetchErr.message || fetchErr);
        return;
    }

    if (!oldSurveys || oldSurveys.length === 0) {
        console.log('✨ 365日（1年）以上経過した古い公式ニュースはありませんでした。');
        return;
    }

    console.log(`🗑️ 削除対象の公式ニュースを ${oldSurveys.length} 件発見しました！`);
    const targetIds = oldSurveys.map(s => s.id);

    // 2. 関連する「選択肢(options)」を削除（ゴミデータ迷子防止）
    console.log('🧹 関連する選択肢を削除中...');
    await batchDelete('options', 'survey_id', targetIds);

    // 3. 関連する「コメント(comments)」を削除
    console.log('🧹 関連するコメントを削除中...');
    await batchDelete('comments', 'survey_id', targetIds);

    // 4. アンケート本体(surveys)を削除
    console.log('🧹 アンケート本体を削除中...');
    const deletedSurveysCount = await batchDelete('surveys', 'id', targetIds);

    console.log(`✅ お掃除完了！ ${deletedSurveysCount} 件の古い公式ニュースを完全に消去しましたらびっ！🥕`);
}

/**
 * 親アンケートがすでに存在しない「迷子の選択肢」を安全ガード付きで自動削除する
 */
async function cleanupOrphanedOptions() {
    // 🛡️ 安全ガード1: サービスロールキーがない場合は RLS で非公開記事が隠れて誤判定する恐れがあるためスキップ
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
        console.log('🛡️ SUPABASE_SERVICE_ROLE_KEY 未設定のため、迷子の選択肢チェックを安全のためスキップしました。');
        return;
    }

    const surveys = await fetchAll('surveys', 'id');
    const surveyIdSet = new Set(surveys.map(s => String(s.id)));

    // 🛡️ 安全ガード2: 記事一覧の取得件数が極端に少ない場合は通信異常とみなして削除しない
    if (surveyIdSet.size < 50) {
        console.warn(`🛡️ 取得できた記事数(${surveyIdSet.size}件)が少なすぎるため、安全のため迷子の選択肢お掃除をスキップしました。`);
        return;
    }

    const opts = await fetchAll('options', 'id, survey_id');
    const orphanIds = opts.filter(o => !surveyIdSet.has(String(o.survey_id))).map(o => o.id);

    if (orphanIds.length === 0) {
        console.log('✨ 迷子の選択肢はありませんでした。');
        return;
    }

    console.log(`🧹 親記事のない迷子の選択肢を ${orphanIds.length} 件お掃除中...`);
    const deletedOrphans = await batchDelete('options', 'id', orphanIds);
    console.log(`✅ 迷子の選択肢 ${deletedOrphans} 件をお掃除しましたらびっ！🥕`);
}

async function autoCleanupOfficial() {
    console.log('🧹 公式ニュース＆迷子データのお掃除スクリプトを開始しますらび！');
    await cleanupOldOfficialSurveys();

    // 🛡️ 迷子の選択肢チェックは全件を読み直す重い処理のため、1日4回の自動実行では行わない。
    //    必要なときだけ `node scripts/auto_cleanup_official.cjs --full` で手動実行する。
    const isFull = process.argv.includes('--full') || process.env.CLEANUP_FULL === '1';
    if (isFull) {
        await cleanupOrphanedOptions();
    } else {
        console.log('💤 迷子の選択肢チェックは Disk IO 節約のためスキップしました（--full で手動実行できます）。');
    }
}

autoCleanupOfficial().catch(err => {
    // 🛡️ お掃除の失敗でサイトマップ・予備ファイル更新まで止まらないよう、警告だけ出して正常終了する
    console.warn('⚠️ お掃除中にエラーが発生したため、今回はスキップします:', err?.message || err);
});
