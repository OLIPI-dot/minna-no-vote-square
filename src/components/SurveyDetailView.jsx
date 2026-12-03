import React from 'react';
import AnimatedCounter from './AnimatedCounter';
import SurveyDescription from './SurveyDescription';
import CategoryEyecatch from './CategoryEyecatch';
import RecommendedSection from './RecommendedSection';
import NinjaAdMaxBox from './NinjaAdMaxBox';

const VideoPlayer = ({ entry, idx }) => {
  const [isPlaying, setIsPlaying] = React.useState(false);
  const isNico = entry.startsWith('nico:');
  const videoId = isNico ? entry.substring(5) : entry.substring(3);

  if (isPlaying) {
    return (
      <div key={`vid-${idx}`} style={{ width: '100%', aspectRatio: '16/9', borderRadius: '24px', overflow: 'hidden', background: '#000', boxShadow: '0 15px 45px rgba(0,0,0,0.15)' }}>
        <iframe
          src={isNico ? `https://embed.nicovideo.jp/watch/${videoId}?jsapi=1` : `https://www.youtube.com/embed/${videoId}?rel=0&autoplay=1`}
          style={{ width: '100%', height: '100%', border: 'none' }}
          allowFullScreen
          allow="autoplay; encrypted-media"
          title={`video-${idx}`}
        ></iframe>
      </div>
    );
  }

  const thumbUrl = isNico
    ? `https://snapshot.cdn.nicovideo.jp/snapshots/i/${videoId}`
    : `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

  return (
    <div
      key={`vid-${idx}`}
      onClick={() => setIsPlaying(true)}
      className="video-facade-container"
      style={{
        width: '100%',
        aspectRatio: '16/9',
        borderRadius: '24px',
        overflow: 'hidden',
        background: '#000',
        boxShadow: '0 15px 45px rgba(0,0,0,0.15)',
        position: 'relative',
        cursor: 'pointer'
      }}
    >
      <img src={thumbUrl} alt="video thumbnail" style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.8 }} />
      <div className="play-button-overlay" style={{
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: '80px',
        height: '80px',
        background: 'rgba(239, 68, 68, 0.9)',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 0 30px rgba(239, 68, 68, 0.5)',
        transition: 'all 0.2s'
      }}>
        <svg viewBox="0 0 24 24" style={{ width: '40px', height: '40px', fill: 'white', marginLeft: '4px' }}>
          <path d="M8 5v14l11-7z" />
        </svg>
      </div>
      <div style={{
        position: 'absolute',
        bottom: '20px',
        left: '20px',
        background: 'rgba(0,0,0,0.6)',
        color: 'white',
        padding: '4px 12px',
        borderRadius: '20px',
        fontSize: '0.8rem',
        backdropFilter: 'blur(4px)',
        fontWeight: 'bold'
      }}>
        {isNico ? '📺 ニコニコ動画を再生' : '📺 YouTubeを再生'}
      </div>
    </div>
  );
};

const SurveyDetailView = ({
  currentSurvey,
  surveyOnlineCount,
  isTimeUp,
  votedOption,
  isTotalVotes,
  options,
  setOptions,
  handleVote,
  handleAddCustomOption,
  handleDeleteCustomOption,
  handleLikeSurvey,
  handleShareResult,
  likedSurveys,
  user,
  isAdmin,
  setIsEditingCategory,
  setIsEditingTags,
  handleDeleteSurvey,
  isEditingCategory,
  handleUpdateCategory,
  isEditingTags,
  tagEditValue,
  setTagEditValue,
  handleUpdateTags,
  handleUpdateContent,
  navigateTo,
  comments,
  commentName,
  setCommentName,
  commentContent,
  setCommentContent,
  handlePostComment,
  isPostingComment,
  currentCommentPage,
  setCurrentCommentPage,
  renderCommentContent,
  formatWithDay,
  CountdownTimer,
  Pagination,
  editingCommentId,
  setEditingCommentId,
  editContent,
  setEditContent,
  handleUpdateComment,
  handleDeleteComment,
  isActionLoading,
  startEditComment,
  myCommentKeys,
  myReactions,
  handleReaction,
  handleReportContent,
  relatedSurveys,
  AdSenseBox,
  CATEGORY_ICON_STYLE,
  supabase,
  setFilterTag,
  setActiveTab,
  handleSurveyReaction,
  STAMPS,
  COMMENT_EMOJIS,
  surveys,
  recommendedSurveys,
  setSurveys,
  lastReactionEvent,
  adjacentSurveys = { prev: null, next: null },
  baseCategories = [],
  optionsLoadError = false,
  onRetryOptions
}) => {
  const [brokenImages, setBrokenImages] = React.useState(new Set());
  const [isEditingContent, setIsEditingContent] = React.useState(false);
  const [editTitle, setEditTitle] = React.useState('');
  const [editDescription, setEditDescription] = React.useState('');
  const [isConfirmingPost, setIsConfirmingPost] = React.useState(false);
  const [activeStampPicker, setActiveStampPicker] = React.useState(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = React.useState(null);
  const [showEmbedModal, setShowEmbedModal] = React.useState(false);
  const [isAddingOption, setIsAddingOption] = React.useState(false);
  const [customOptionText, setCustomOptionText] = React.useState('');
  const [isSubmittingCustomOption, setIsSubmittingCustomOption] = React.useState(false);
  const [showFloatingPresence, setShowFloatingPresence] = React.useState(false);
  const [floatingJumpMode, setFloatingJumpMode] = React.useState('none'); // 'none' | 'vote' | 'summary'
  const embedCode = `<iframe src="${window.location.origin}/embed/${currentSurvey?.id}" width="100%" height="400" frameborder="0" style="border:1px solid #e2e8f0; border-radius:12px; max-width:600px; display:block; margin: 0 auto;"></iframe>`;

  React.useEffect(() => {
    const handleScroll = () => {
      const scrolled = window.scrollY > 200;
      setShowFloatingPresence(window.scrollY > 260);
      if (!scrolled) {
        setFloatingJumpMode('none');
        return;
      }
      const voteTarget = document.getElementById('survey-vote-section') || document.getElementById('survey-options-anchor');
      const summaryTarget = document.getElementById('survey-summary-section');
      if (voteTarget && voteTarget.getBoundingClientRect().top > window.innerHeight * 0.92) {
        setFloatingJumpMode('vote');
      } else if (summaryTarget && summaryTarget.getBoundingClientRect().bottom < 120) {
        setFloatingJumpMode('summary');
      } else {
        setFloatingJumpMode('none');
      }
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [currentSurvey?.id, options.length]);

  React.useEffect(() => {
    setIsAddingOption(false);
    setCustomOptionText('');
    setIsSubmittingCustomOption(false);
  }, [currentSurvey?.id]);

  React.useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('.stamp-picker-container')) {
        setActiveStampPicker(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  
  if (!currentSurvey) return <div className="empty-msg">読み込み中...</div>;

  // 🎨 スタンプリアクションの集計ロジックらび！
  const stampReactions = React.useMemo(() => {
    const counts = {};
    (STAMPS || []).forEach(s => counts[s.id] = 0);

    (currentSurvey.tags || []).forEach(t => {
      if (t.startsWith('_STAMP:')) {
        const parts = t.split(':');
        if (parts.length >= 3) {
          const sId = parts[1];
          const count = parseInt(parts[2]) || 0;
          if (counts.hasOwnProperty(sId)) {
            counts[sId] = count;
          }
        }
      }
    });
    return counts;
  }, [currentSurvey.tags, STAMPS]);

  // 🪄 「ボワッ」とエフェクト用の状態管理らび！
  const [effects, setEffects] = React.useState([]);
  const lastEventRef = React.useRef(null);

  React.useEffect(() => {
    if (lastReactionEvent && lastReactionEvent !== lastEventRef.current) {
      lastEventRef.current = lastReactionEvent;
      const stamp = (STAMPS || []).find(s => s.id === lastReactionEvent.stampId);
      if (stamp) {
        const id = Math.random().toString(36).substring(2, 9);
        const newEffect = {
          id,
          src: stamp.src,
          label: stamp.label,
          left: 30 + Math.random() * 40, // 中央付近からランダムに
          bottom: 20 + Math.random() * 20
        };
        setEffects(prev => [...prev, newEffect]);
        setTimeout(() => {
          setEffects(prev => prev.filter(e => e.id !== id));
        }, 2000); // 2秒で消える魔法らび！
      }
    }
  }, [lastReactionEvent, STAMPS]);

  const titlePart = (currentSurvey.tags?.includes('お知らせ') && currentSurvey.title?.includes('||'))
    ? currentSurvey.title.split('||')[0].trim()
    : currentSurvey.title;

  const descPart = (currentSurvey.tags?.includes('お知らせ') && currentSurvey.title?.includes('||'))
    ? currentSurvey.title.split('||')[1].trim()
    : (currentSurvey.description || '');

  // 🏆 多数派・少数派ジャッジ（投票後にあなたの立ち位置を診断！）
  const voteJudgment = (() => {
    if (!votedOption || !Array.isArray(options) || options.length === 0) return null;
    const myOpt = options.find(o => String(o.id) === String(votedOption));
    const totalV = Math.max(Number(isTotalVotes) || 0, options.reduce((acc, o) => acc + (Number(o.votes) || 0), 0));
    const myVotes = Number(myOpt?.votes) || 0;
    const maxVotes = options.reduce((max, o) => Math.max(max, Number(o.votes) || 0), 0);
    const myPerc = totalV > 0 ? Math.round((myVotes / totalV) * 100) : 100;

    if (totalV <= 1) {
      return {
        title: '👑 診断結果：記念すべき【最初の1票（基準をつくる人）】！',
        desc: 'あなたの1票が最初の基準になりました！あとから来るみんなが同じ意見になるか楽しみらび🐰✨',
        bg: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
        border: '#f59e0b',
        color: '#b45309'
      };
    }
    if (myVotes === maxVotes && myPerc >= 40) {
      return {
        title: `🎉 診断結果：あなたは【多数派（全体の${myPerc}%）】でした！`,
        desc: 'みんなと息ぴったり！いま一番多くの人があなたと同じ意見を選んでいるらび🐰✨',
        bg: 'linear-gradient(135deg, #fdf2f8 0%, #fce7f3 100%)',
        border: '#ec4899',
        color: '#be185d'
      };
    }
    if (myVotes === maxVotes || myPerc >= 25) {
      return {
        title: `⚡ 診断結果：意見が割れる【大接戦派（全体の${myPerc}%）】！`,
        desc: 'みんなが迷う注目ポイントをチョイス！これからどっちが多数派になるか目が離せないらび🐰✨',
        bg: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
        border: '#8b5cf6',
        color: '#6d28d9'
      };
    }
    return {
      title: `🌟 診断結果：あなたは【少数派のレア視点（全体の${myPerc}%）】！`,
      desc: 'みんなとはひと味ちがう独自の視点！こういう貴重な本音が集まるのがみんアケの面白いところらび🐰✨',
      bg: 'linear-gradient(135deg, #ecfeff 0%, #e0f2fe 100%)',
      border: '#0ea5e9',
      color: '#0369a1'
    };
  })();

  // 💬 ガヤ（コメント）タグを探す
  const commentTags = currentSurvey.tags?.filter(t => String(t).startsWith('comment:')) || [];
  const pickupComments = commentTags.map(t => t.replace('comment:', ''));

  return (
    <div className="score-card">
      <div className="detail-header">
        <div style={{ marginBottom: '16px' }}>
          <button
            type="button"
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); navigateTo('list', null, { restoreScroll: true }); }}
            className="back-to-list-btn-compact"
            style={{
              background: 'linear-gradient(180deg, #ffffff 0%, #faf5ff 100%)',
              borderWidth: '1.5px 1.5px 4px 1.5px',
              borderStyle: 'solid',
              borderColor: '#c4b5fd #c4b5fd #8b5cf6 #c4b5fd',
              borderRadius: '999px',
              padding: '6px 16px 6px 10px',
              fontSize: '0.88rem',
              fontWeight: '900',
              color: '#5b21b6',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 4px 12px rgba(139, 92, 246, 0.12)',
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.background = 'linear-gradient(180deg, #fdf2f8 0%, #f5f3ff 100%)';
              e.currentTarget.style.borderColor = '#f472b6 #f472b6 #db2777 #f472b6';
              e.currentTarget.style.color = '#be185d';
              e.currentTarget.style.boxShadow = '0 6px 16px rgba(236, 72, 153, 0.2)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.background = 'linear-gradient(180deg, #ffffff 0%, #faf5ff 100%)';
              e.currentTarget.style.borderColor = '#c4b5fd #c4b5fd #8b5cf6 #c4b5fd';
              e.currentTarget.style.color = '#5b21b6';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(139, 92, 246, 0.12)';
            }}
          >
            <img
              src="/favicon-144x144.png"
              alt="らびたん"
              style={{
                width: '22px',
                height: '22px',
                borderRadius: '50%',
                objectFit: 'cover',
                border: '1.5px solid #f472b6',
                background: '#fff',
                flexShrink: 0
              }}
            />
            <span>← 一覧に戻る</span>
          </button>
        </div>
        <h1 className="survey-title">{titlePart}</h1>

        {/* 📺 メディア表示（動画・画像） */}
        {(() => {
          if (!currentSurvey.image_url) return null;
          const entries = currentSurvey.image_url.split(',').map(s => s.trim()).filter(Boolean);
          const videoEntries = entries.filter(e => e.startsWith('yt:') || e.startsWith('nico:'));
          const imageEntries = entries.filter(e => !e.startsWith('yt:') && !e.startsWith('nico:'));

          // YouTubeの直接リンク用IDを抽出（最初のYouTube動画があれば）
          const firstYT = videoEntries.find(e => e.startsWith('yt:'));
          const youtubeId = firstYT ? firstYT.substring(3) : null;

          return (
            <div className="media-container" style={{ margin: '30px auto', width: '100%', maxWidth: '900px' }}>
              {/* 動画がある場合は動画を表示 */}
              {videoEntries.length > 0 && (
                <div className="video-multi-container" style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: imageEntries.length > 0 ? '20px' : '0' }}>
                  {videoEntries.map((entry, idx) => (
                    <VideoPlayer key={`vid-${idx}`} entry={entry} idx={idx} />
                  ))}
                </div>
              )}
              {/* 動画がない、あるいは画像も表示したい場合（現在は動画優先で、動画がない時のみ画像を表示する構成が一般的ですが、複数対応） */}
              {videoEntries.length === 0 && imageEntries.length > 0 && (
                <div className="image-display-container" style={{ textAlign: 'center' }}>
                  <img
                    src={imageEntries[0]}
                    alt="survey-visual"
                    fetchpriority="high"
                    loading="eager"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                      e.target.onerror = null;
                      e.target.src = '/ogp-image.png';
                    }}
                    style={{
                      width: '100%',
                      maxHeight: '450px', // 高さを制限しつつ縦長画像全体を表示
                      objectFit: 'contain', // 見切れを完全に防ぐ
                      borderRadius: '12px',
                      boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                      backgroundColor: '#f9fafb', // bg-gray-50 で余白を自然に
                      margin: '0 auto',
                      display: 'block'
                    }}
                  />
                </div>
              )}

              {youtubeId && (
                <div style={{ textAlign: 'center', marginTop: '24px', marginBottom: '24px' }}>
                  <a
                    href={`https://www.youtube.com/watch?v=${youtubeId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '12px 24px',
                      background: '#ef4444',
                      color: 'white',
                      borderRadius: '30px',
                      textDecoration: 'none',
                      fontWeight: '900',
                      fontSize: '1rem',
                      boxShadow: '0 8px 20px rgba(239, 68, 68, 0.3)',
                      transition: 'all 0.2s'
                    }}
                    onMouseOver={e => e.currentTarget.style.transform = 'scale(1.05)'}
                    onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
                  >
                    📺 YouTubeで直接見る (再生できない場合)
                  </a>
                </div>
              )}
            </div>
          );
        })()}

        <div className="detail-meta-bar" style={{ marginBottom: '22px', display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center', alignItems: 'center' }}>
          <span style={{
            color: '#059669', fontWeight: '800',
            background: 'linear-gradient(180deg, #ecfdf5 0%, #d1fae5 100%)',
            border: '1.5px solid #a7f3d0',
            padding: '5px 14px', borderRadius: '999px',
            display: 'inline-flex', alignItems: 'center', gap: '5px',
            fontSize: '0.86rem',
            boxShadow: '0 2px 8px rgba(16, 185, 129, 0.08)'
          }}>👀 いま {surveyOnlineCount} 人がチェック中！</span>
          <span style={{
            background: 'linear-gradient(180deg, #ffffff 0%, #faf5ff 100%)',
            border: '1.5px solid #e9d5ff',
            padding: '5px 14px', borderRadius: '999px',
            color: '#5b21b6', fontWeight: '700', fontSize: '0.86rem',
            display: 'inline-flex', alignItems: 'center', gap: '5px',
            boxShadow: '0 2px 8px rgba(139, 92, 246, 0.07)'
          }}>👁️ {currentSurvey.view_count || 0} 閲覧</span>
          <span style={{
            background: 'linear-gradient(180deg, #ffffff 0%, #faf5ff 100%)',
            border: '1.5px solid #e9d5ff',
            padding: '5px 14px', borderRadius: '999px',
            color: '#5b21b6', fontWeight: '700', fontSize: '0.86rem',
            display: 'inline-flex', alignItems: 'center', gap: '5px',
            boxShadow: '0 2px 8px rgba(139, 92, 246, 0.07)'
          }}>👍 {currentSurvey.likes_count || 0} いいね</span>
          <span style={{
            background: 'linear-gradient(180deg, #ffffff 0%, #faf5ff 100%)',
            border: '1.5px solid #e9d5ff',
            padding: '5px 14px', borderRadius: '999px',
            color: '#5b21b6', fontWeight: '800', fontSize: '0.86rem',
            display: 'inline-flex', alignItems: 'center', gap: '5px',
            boxShadow: '0 2px 8px rgba(139, 92, 246, 0.07)'
          }}>
            🗳️ <AnimatedCounter value={isTotalVotes || 0} /> 票
          </span>
          {currentSurvey.category && (
            <span style={{
              background: (CATEGORY_ICON_STYLE[currentSurvey.category]?.color || '#3b82f6') + '15',
              padding: '5px 16px',
              borderRadius: '999px',
              color: CATEGORY_ICON_STYLE[currentSurvey.category]?.color || '#3b82f6',
              fontWeight: '900',
              fontSize: '0.88rem',
              border: `2px solid ${CATEGORY_ICON_STYLE[currentSurvey.category]?.color || '#3b82f6'}33`,
              boxShadow: '0 3px 10px rgba(0,0,0,0.04)'
            }}>
              {CATEGORY_ICON_STYLE[currentSurvey.category]?.icon || '🏷️'} {currentSurvey.category}
            </span>
          )}
        </div>
        {currentSurvey.tags && currentSurvey.tags.length > 0 && (
          <div className="detail-tags-row" style={{ marginTop: '18px', marginBottom: '16px', display: 'flex', flexWrap: 'wrap', gap: '10px', justifyContent: 'center' }}>
            {currentSurvey.tags
              .filter(t => !t.startsWith('_STAMP:'))
              .map(t => {
                const isLocked = t.startsWith('[L]');
                const tagName = isLocked ? t.substring(3) : t;
                return { isLocked, tagName };
              })
              .filter(item => item.tagName.length > 0 && item.tagName.length <= 20) // 20文字を超える記事タイトル化けタグを除外！
              .map(({ isLocked, tagName }, i) => {
                return (
                  <span key={i} className="tag-bubble clickable" onClick={() => { setFilterTag(tagName); setActiveTab('all'); navigateTo('list'); }}
                    style={{
                      cursor: 'pointer',
                      background: isLocked ? '#fef2f2' : 'linear-gradient(180deg, #ffffff 0%, #f5f3ff 100%)',
                      color: isLocked ? '#b91c1c' : '#6d28d9',
                      padding: '5px 15px',
                      borderRadius: '999px',
                      fontSize: '0.84rem',
                      fontWeight: '800',
                      borderWidth: isLocked ? '1.5px' : '1.5px 1.5px 3px 1.5px',
                      borderStyle: 'solid',
                      borderColor: isLocked ? '#fecaca' : '#ddd6fe #ddd6fe #c4b5fd #ddd6fe',
                      boxShadow: isLocked ? 'none' : '0 2px 6px rgba(124, 58, 237, 0.08)',
                      transition: 'all 0.18s ease',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                    onMouseOver={e => {
                      if (!isLocked) {
                        e.currentTarget.style.transform = 'translateY(-1px)';
                        e.currentTarget.style.background = 'linear-gradient(180deg, #fdf2f8 0%, #f5f3ff 100%)';
                        e.currentTarget.style.borderColor = '#f472b6 #f472b6 #db2777 #f472b6';
                        e.currentTarget.style.color = '#be185d';
                      }
                    }}
                    onMouseOut={e => {
                      if (!isLocked) {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.background = 'linear-gradient(180deg, #ffffff 0%, #f5f3ff 100%)';
                        e.currentTarget.style.borderColor = '#ddd6fe #ddd6fe #c4b5fd #ddd6fe';
                        e.currentTarget.style.color = '#6d28d9';
                      }
                    }}>
                    #{tagName}{isLocked && <span title="ロックされています (編集不可)" style={{ fontSize: '0.75rem' }}>🔒</span>}
                  </span>
                );
              })}
          </div>
        )}
        <div className="deadline-info-block" style={{ marginTop: '22px' }}>
          <div className="absolute-deadline" style={{
            marginBottom: '6px', fontSize: '0.86rem', color: '#6d28d9', fontWeight: '700',
            background: 'linear-gradient(180deg, #ffffff 0%, #faf5ff 100%)',
            border: '1.5px solid #e9d5ff', borderRadius: '999px', padding: '5px 16px',
            boxShadow: '0 2px 6px rgba(139, 92, 246, 0.06)'
          }}>
            {(() => {
              const isSource = !!currentSurvey.source_published_at;
              const dateToUse = currentSurvey.source_published_at || currentSurvey.created_at;
              const d = new Date(dateToUse);
              const yyyy = d.getFullYear();
              const mm = String(d.getMonth() + 1).padStart(2, '0');
              const dd = String(d.getDate()).padStart(2, '0');
              const day = ['日','月','火','水','木','金','土'][d.getDay()];
              const hh = String(d.getHours()).padStart(2, '0');
              const min = String(d.getMinutes()).padStart(2, '0');
              const formatted = `${yyyy}/${mm}/${dd}(${day}) ${hh}:${min}`;
              return isSource ? `📰 配信日：${formatted}` : `🕒 投稿日：${formatted}`;
            })()}
          </div>
          {currentSurvey.deadline && (
            <>
              <div className="absolute-deadline" style={{
                marginBottom: '10px', fontSize: '0.86rem', color: '#6d28d9', fontWeight: '700',
                background: 'linear-gradient(180deg, #ffffff 0%, #faf5ff 100%)',
                border: '1.5px solid #e9d5ff', borderRadius: '999px', padding: '5px 16px',
                boxShadow: '0 2px 6px rgba(139, 92, 246, 0.06)'
              }}>
                🏁 締切日：{(() => {
                  const d = new Date(currentSurvey.deadline);
                  const yyyy = d.getFullYear();
                  const mm = String(d.getMonth() + 1).padStart(2, '0');
                  const dd = String(d.getDate()).padStart(2, '0');
                  const day = ['日','月','火','水','木','金','土'][d.getDay()];
                  const hh = String(d.getHours()).padStart(2, '0');
                  const min = String(d.getMinutes()).padStart(2, '0');
                  return `${yyyy}/${mm}/${dd}(${day}) ${hh}:${min}`;
                })()}
              </div>
              {!isTimeUp ? <CountdownTimer deadline={currentSurvey.deadline} onTimeUp={() => { }} /> : <div className="countdown-display ended">投票受付終了</div>}
            </>
          )}
        </div>
      </div>

      <SurveyDescription
        description={descPart}
        renderCommentContent={renderCommentContent}
        isTimeUp={isTimeUp}
      >
      {/* 💬 みんなのガヤ（ピックアップコメント複数表示 - やさしいパステルカード版） */}
      {pickupComments.length > 0 && (
        <div style={{
          background: 'linear-gradient(135deg, #faf5ff 0%, #f8fafc 100%)',
          border: '2px solid #e9d5ff',
          borderRadius: '20px',
          padding: '18px 18px',
          margin: '0 0 30px 0',
          position: 'relative',
          boxShadow: '0 6px 18px rgba(168, 85, 247, 0.07)'
        }}>
          <div style={{ 
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '14px',
            borderBottom: '1px dashed #d8b4fe',
            paddingBottom: '10px'
          }}>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
              color: '#ffffff',
              padding: '4px 14px',
              borderRadius: '999px',
              fontSize: '0.85rem',
              fontWeight: '900',
              boxShadow: '0 3px 10px rgba(236, 72, 153, 0.25)'
            }}>
              💬 ネット民の反応
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {pickupComments.map((comment, i) => {
              const d = new Date(currentSurvey.created_at || Date.now());
              d.setMinutes(d.getMinutes() + i * 3 + 2);
              const yyyy = d.getFullYear();
              const mm = String(d.getMonth() + 1).padStart(2, '0');
              const dd = String(d.getDate()).padStart(2, '0');
              const day = ['日','月','火','水','木','金','土'][d.getDay()];
              const hh = String(d.getHours()).padStart(2, '0');
              const min = String(d.getMinutes()).padStart(2, '0');
              const ss = String(d.getSeconds()).padStart(2, '0');
              const ms = String(d.getMilliseconds()).padStart(2, '0').substring(0, 2);
              
              const isNum = typeof currentSurvey.id === 'number';
              const idVal = isNum ? currentSurvey.id : (String(currentSurvey.id).charCodeAt(0) || 123);
              const hash = (idVal * 9876543) ^ (i * 123456789) ^ (i * 777777);
              const idBase = Math.abs(hash).toString(36).padEnd(8, 'X') + 'A1B2C3D4';
              const chId = 'ID:' + idBase.substring(0, 8).toUpperCase();

              return (
                <div key={i} style={{
                  fontSize: '15px',
                  color: '#1e293b',
                  lineHeight: '1.55',
                  textAlign: 'left',
                  wordBreak: 'break-all',
                  background: '#ffffff',
                  borderRadius: '14px',
                  padding: '12px 14px',
                  border: '1px solid #ede9fe',
                  boxShadow: '0 2px 6px rgba(15, 23, 42, 0.03)'
                }}>
                  <div style={{ marginBottom: '6px', fontSize: '0.84rem', color: '#64748b' }}>
                    {i + 1} 名前：<span style={{ color: '#15803d', fontWeight: 'bold' }}>名無しの広場民</span> ：{yyyy}/{mm}/{dd}({day}) {hh}:{min}:{ss}.{ms} <br className="mobile-only-br" />{chId}
                  </div>
                  <div style={{ marginLeft: '2em', wordBreak: 'break-word', whiteSpace: 'pre-wrap', letterSpacing: 'normal', textAlign: 'left', color: '#0f172a' }}>
                    {comment}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      {/* ❓ 投票の問いかけ（選択肢だけだと何のアンケートか分からないため、選択肢の上に表示） */}
      {(() => {
        const m = String(descPart || currentSurvey.description || '').match(/\[\[SUMMARY:([\s\S]*?)\]\]/);
        let question = '';
        if (m) {
          try {
            question = String(JSON.parse(m[1].trim()).survey_question || '')
              .replace(/\s*[（(]\s*\d+\s*(?:文字|字)\s*[）)]/g, '')
              .trim();
          } catch {}
        }
        if (!question) {
          question = String(titlePart || currentSurvey.title || '').trim();
        }
        if (!question) return null;
        return (
          <div id="survey-vote-section" className="survey-question-banner-wrap" style={{ position: 'relative', margin: '28px 0 22px 0' }}>
            <div className="survey-question-banner" style={{
              position: 'relative',
              overflow: 'hidden',
              padding: '16px 18px 15px 18px',
              background: 'linear-gradient(135deg, #faf5ff 0%, #fdf2f8 50%, #eff6ff 100%)',
              border: '2px solid #c084fc',
              borderRadius: '18px',
              textAlign: 'center',
              boxShadow: '0 8px 22px rgba(168, 85, 247, 0.16)'
            }}>
              <div className="survey-question-shimmer" />
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                background: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                color: '#ffffff',
                fontSize: '0.74rem',
                fontWeight: 900,
                padding: '3px 12px',
                borderRadius: '999px',
                marginBottom: '8px',
                letterSpacing: '0.04em',
                boxShadow: '0 2px 8px rgba(236, 72, 153, 0.3)'
              }}>
                <span>🐰 みんなに質問！あなたはどう思う？👇</span>
              </div>
              <div style={{
                fontWeight: 900,
                fontSize: '1.12rem',
                lineHeight: 1.5,
                color: '#4c1d95',
                wordBreak: 'break-word',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}>
                <span className="survey-question-icon" style={{ display: 'inline-block', fontSize: '1.3rem', flexShrink: 0 }}>🗳️</span>
                <span>{question}</span>
              </div>
              {!votedOption && !isTimeUp && (
                <div style={{
                  marginTop: '10px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  background: 'rgba(255, 255, 255, 0.88)',
                  border: '1.5px solid #e9d5ff',
                  color: '#6d28d9',
                  fontSize: '0.78rem',
                  fontWeight: '800',
                  padding: '4px 12px',
                  borderRadius: '999px',
                  boxShadow: '0 2px 6px rgba(124, 58, 237, 0.08)'
                }}>
                  <span>🔍 あなたの意見は多数派？少数派？1タップで診断！（匿名・ログイン不要）</span>
                </div>
              )}
              {votedOption && voteJudgment && (
                <div style={{
                  marginTop: '12px',
                  padding: '10px 14px',
                  background: voteJudgment.bg,
                  border: `2px solid ${voteJudgment.border}`,
                  borderRadius: '14px',
                  color: voteJudgment.color,
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.06)',
                  animation: 'fadeInUp 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
                }}>
                  <div style={{ fontWeight: '900', fontSize: '0.94rem', lineHeight: 1.4, marginBottom: '4px' }}>
                    {voteJudgment.title}
                  </div>
                  <div style={{ fontWeight: '700', fontSize: '0.8rem', lineHeight: 1.45, color: '#334155' }}>
                    {voteJudgment.desc}
                  </div>
                </div>
              )}
            </div>
            {/* 吹き出しの下向き三角しっぽ */}
            <div style={{
              width: '14px',
              height: '14px',
              background: '#fdf2f8',
              borderRight: '2px solid #c084fc',
              borderBottom: '2px solid #c084fc',
              transform: 'rotate(45deg)',
              margin: '-8px auto 0 auto',
              position: 'relative',
              zIndex: 2
            }} />
          </div>
        );
      })()}

      <div id="survey-options-anchor" className="options-container" style={{ margin: '20px 0 40px 0' }}>
        {options.length > 0 ? (() => {
          const uniquePositiveVotes = [...new Set(options.map(o => Number(o.votes) || 0).filter(v => v > 0))].sort((a, b) => b - a);
          const RANK_PALETTES = {
            1: { medal: '👑', accent: '#ec4899', barBg: 'linear-gradient(90deg, #f43f5e, #ec4899, #8b5cf6)', badgeBg: 'linear-gradient(135deg, #f43f5e, #ec4899)', textColor: '#be185d', cardBorder: '#fbcfe8' },
            2: { medal: '🥈', accent: '#0ea5e9', barBg: 'linear-gradient(90deg, #0ea5e9, #6366f1)', badgeBg: 'linear-gradient(135deg, #0ea5e9, #6366f1)', textColor: '#0369a1', cardBorder: '#bae6fd' },
            3: { medal: '🥉', accent: '#10b981', barBg: 'linear-gradient(90deg, #10b981, #0d9488)', badgeBg: 'linear-gradient(135deg, #10b981, #0d9488)', textColor: '#047857', cardBorder: '#a7f3d0' },
          };
          const DEFAULT_PALETTE = { medal: null, accent: '#cbd5e1', barBg: 'linear-gradient(90deg, #a78bfa, #c4b5fd)', badgeBg: '#94a3b8', textColor: '#475569', cardBorder: '#e2e8f0' };
          const OPTION_COLOR_THEMES = [
            {
              border: '#f9a8d4',
              borderBottom: '#ec4899',
              hoverBorder: '#ec4899',
              hoverBorderBottom: '#be185d',
              bg: 'linear-gradient(180deg, #ffffff 0%, #fdf2f8 100%)',
              hoverBg: 'linear-gradient(180deg, #fdf2f8 0%, #fce7f3 100%)',
              shadow: '0 4px 12px rgba(236, 72, 153, 0.12)',
              hoverShadow: '0 8px 18px rgba(236, 72, 153, 0.22)',
              hoverText: '#be185d',
              badgeBg: 'linear-gradient(135deg, #f43f5e, #ec4899)',
              btnBg: 'linear-gradient(135deg, #f43f5e, #ec4899)',
              badgeShadow: '0 2px 6px rgba(236, 72, 153, 0.28)'
            },
            {
              border: '#c4b5fd',
              borderBottom: '#7c3aed',
              hoverBorder: '#7c3aed',
              hoverBorderBottom: '#5b21b6',
              bg: 'linear-gradient(180deg, #ffffff 0%, #f5f3ff 100%)',
              hoverBg: 'linear-gradient(180deg, #f5f3ff 0%, #ede9fe 100%)',
              shadow: '0 4px 12px rgba(124, 58, 237, 0.12)',
              hoverShadow: '0 8px 18px rgba(124, 58, 237, 0.22)',
              hoverText: '#5b21b6',
              badgeBg: 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
              btnBg: 'linear-gradient(135deg, #8b5cf6, #7c3aed)',
              badgeShadow: '0 2px 6px rgba(124, 58, 237, 0.28)'
            },
            {
              border: '#7dd3fc',
              borderBottom: '#0284c7',
              hoverBorder: '#0284c7',
              hoverBorderBottom: '#0369a1',
              bg: 'linear-gradient(180deg, #ffffff 0%, #ecfeff 100%)',
              hoverBg: 'linear-gradient(180deg, #f0f9ff 0%, #e0f2fe 100%)',
              shadow: '0 4px 12px rgba(2, 132, 199, 0.12)',
              hoverShadow: '0 8px 18px rgba(2, 132, 199, 0.22)',
              hoverText: '#0369a1',
              badgeBg: 'linear-gradient(135deg, #0ea5e9, #0284c7)',
              btnBg: 'linear-gradient(135deg, #0ea5e9, #0284c7)',
              badgeShadow: '0 2px 6px rgba(2, 132, 199, 0.28)'
            },
            {
              border: '#fcd34d',
              borderBottom: '#d97706',
              hoverBorder: '#d97706',
              hoverBorderBottom: '#b45309',
              bg: 'linear-gradient(180deg, #ffffff 0%, #fffbeb 100%)',
              hoverBg: 'linear-gradient(180deg, #fffbeb 0%, #fef3c7 100%)',
              shadow: '0 4px 12px rgba(217, 119, 6, 0.13)',
              hoverShadow: '0 8px 18px rgba(217, 119, 6, 0.22)',
              hoverText: '#92400e',
              badgeBg: 'linear-gradient(135deg, #f59e0b, #ea580c)',
              btnBg: 'linear-gradient(135deg, #f59e0b, #ea580c)',
              badgeShadow: '0 2px 6px rgba(217, 119, 6, 0.28)'
            }
          ];

          return options.filter(o => o && o.name !== '[[DELETED]]' && !String(o.name).startsWith('[[')).map((opt, index) => {
            const perc = isTotalVotes > 0 ? Math.round((opt.votes / isTotalVotes) * 100) : 0;
            const voteCount = Number(opt.votes) || 0;
            const voteRank = voteCount > 0 ? uniquePositiveVotes.indexOf(voteCount) + 1 : 0;
            const palette = RANK_PALETTES[voteRank] || DEFAULT_PALETTE;
            const isMyVote = String(votedOption) === String(opt.id);
            const isUserAdded = (opt.name || '').startsWith('\u200B') || (currentSurvey.is_official && index >= 4);
            const cleanName = (opt.name || '').replace(/^\u200B/, '');
            const strippedLabel = cleanName.replace(/^\d+\.\s*/, '');
            let isMyAdded = false;
            try {
              const myAddedIds = JSON.parse(localStorage.getItem('my_added_options') || '[]');
              isMyAdded = myAddedIds.includes(opt.id);
            } catch {}

            const canDeleteCustomOption = isUserAdded && Boolean(isMyAdded || isAdmin || (user && currentSurvey?.user_id === user.id)) && typeof handleDeleteCustomOption === 'function';
            const showResult = Boolean(votedOption || isTimeUp);
            const borderEdge = isMyVote ? '2px solid #8b5cf6' : `1px solid ${palette.cardBorder}`;

            return (
              <div
                key={opt.id}
                className={showResult ? "result-bar-container" : "option-button-wrapper"}
                style={showResult ? {
                  marginBottom: '18px',
                  background: isMyVote ? 'linear-gradient(180deg, #ffffff 0%, #faf5ff 100%)' : '#ffffff',
                  padding: '14px 16px',
                  borderRadius: '16px',
                  borderTop: borderEdge,
                  borderRight: borderEdge,
                  borderBottom: borderEdge,
                  borderLeft: `5px solid ${palette.accent}`,
                  boxShadow: isMyVote ? '0 6px 18px rgba(124, 58, 237, 0.14)' : '0 4px 12px rgba(15, 23, 42, 0.04)'
                } : { marginBottom: '22px' }}
              >
                {showResult ? (
                  <>
                    <div className="result-info" style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span className="choice-name" style={{ fontWeight: voteRank === 1 || isMyVote ? '800' : '700', color: voteRank === 1 ? palette.textColor : '#1e293b', fontSize: '1rem', display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                        <span style={{
                          flex: '0 0 auto',
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          background: palette.badgeBg,
                          color: '#ffffff',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.78rem',
                          fontWeight: '900'
                        }}>
                          {index + 1}
                        </span>
                        {palette.medal && <span style={{ fontSize: '1.1rem', lineHeight: 1 }}>{palette.medal}</span>}
                        <span style={{ lineHeight: 1.4 }}>{strippedLabel}</span>
                        {isMyVote && (
                          <span style={{
                            fontSize: '0.72rem',
                            background: '#ede9fe',
                            color: '#6d28d9',
                            border: '1px solid #c4b5fd',
                            padding: '2px 8px',
                            borderRadius: '999px',
                            fontWeight: '900',
                            lineHeight: 1.2
                          }}>
                            ✅ あなたの投票
                          </span>
                        )}
                        {isUserAdded && (
                          <span style={{
                            fontSize: '0.72rem',
                            background: isMyAdded ? '#ede9fe' : '#fef3c7',
                            color: isMyAdded ? '#6d28d9' : '#d97706',
                            border: `1px solid ${isMyAdded ? '#ddd6fe' : '#fde68a'}`,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            fontWeight: '800',
                            lineHeight: 1.2
                          }}>
                            {isMyAdded ? '✨ あなたが追加' : '🙋 みんなが追加'}
                          </span>
                        )}
                        {canDeleteCustomOption && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteCustomOption(opt);
                            }}
                            title="この追加選択肢を削除"
                            style={{
                              fontSize: '0.72rem',
                              background: '#fef2f2',
                              color: '#dc2626',
                              border: '1px solid #fecaca',
                              padding: '2px 8px',
                              borderRadius: '999px',
                              fontWeight: '800',
                              cursor: 'pointer',
                              lineHeight: 1.2
                            }}
                          >
                            🗑️ 削除
                          </button>
                        )}
                      </span>
                      <span className="vote-count-meta" style={{ display: 'inline-flex', flexDirection: 'row', alignItems: 'baseline', gap: '5px', color: '#64748b', marginLeft: 'auto' }}>
                        <span className="vote-count-perc" style={{ fontSize: '1.2rem', fontWeight: '900', color: palette.textColor, opacity: 1 }}>
                          {perc}%
                        </span>
                        <span className="vote-count-num" style={{ fontSize: '0.82rem', fontWeight: '700', color: '#64748b' }}>
                          (<AnimatedCounter value={voteCount} />票)
                        </span>
                      </span>
                    </div>
                    <div className="result-bar-bg" style={{ height: '16px', background: '#f1f5f9', borderRadius: '999px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                      <div className="result-bar-fill" style={{
                        width: `${perc}%`,
                        minWidth: voteCount > 0 ? '8px' : '0',
                        height: '100%',
                        background: palette.barBg,
                        borderRadius: '999px',
                        transition: 'width 0.9s cubic-bezier(0.34, 1.56, 0.64, 1)',
                        boxShadow: voteRank === 1 ? '0 0 10px rgba(236, 72, 153, 0.35)' : 'none'
                      }}></div>
                    </div>
                  </>
                ) : (() => {
                  const optTheme = isUserAdded
                    ? OPTION_COLOR_THEMES[3]
                    : OPTION_COLOR_THEMES[index % OPTION_COLOR_THEMES.length];
                  return (
                <button className="option-button" onClick={() => handleVote(opt)} style={{
                  width: '100%',
                  padding: '15px 18px',
                  marginBottom: 0,
                  borderRadius: '18px',
                  borderWidth: '2px 2px 5px 2px',
                  borderStyle: 'solid',
                  borderColor: `${optTheme.border} ${optTheme.border} ${optTheme.borderBottom} ${optTheme.border}`,
                  background: optTheme.bg,
                  boxShadow: optTheme.shadow,
                  fontSize: '1.05rem',
                  fontWeight: '800',
                  color: '#1e293b',
                  cursor: 'pointer',
                  transition: 'all 0.18s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                  textAlign: 'left',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  flexWrap: 'wrap'
                }} onMouseOver={e => {
                  e.currentTarget.style.transform = 'translateY(-2px)';
                  e.currentTarget.style.borderColor = optTheme.hoverBorder;
                  e.currentTarget.style.borderBottomColor = optTheme.hoverBorderBottom;
                  e.currentTarget.style.color = optTheme.hoverText;
                  e.currentTarget.style.background = optTheme.hoverBg;
                  e.currentTarget.style.boxShadow = optTheme.hoverShadow;
                }} onMouseOut={e => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.borderColor = optTheme.border;
                  e.currentTarget.style.borderBottomColor = optTheme.borderBottom;
                  e.currentTarget.style.color = '#1e293b';
                  e.currentTarget.style.background = optTheme.bg;
                  e.currentTarget.style.boxShadow = optTheme.shadow;
                }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: '1 1 200px', minWidth: 0 }}>
                    <span style={{
                      flex: '0 0 auto',
                      width: '28px',
                      height: '28px',
                      borderRadius: '50%',
                      background: optTheme.badgeBg,
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.88rem',
                      fontWeight: '900',
                      boxShadow: optTheme.badgeShadow
                    }}>
                      {index + 1}
                    </span>
                    <span style={{ lineHeight: 1.45, wordBreak: 'break-word' }}>{strippedLabel}</span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexShrink: 0, marginLeft: 'auto' }}>
                    {isUserAdded && (
                      <span style={{
                        fontSize: '0.72rem',
                        background: isMyAdded ? '#f3e8ff' : '#fef3c7',
                        color: isMyAdded ? '#6d28d9' : '#b45309',
                        border: isMyAdded ? '1px solid #d8b4fe' : '1px solid #fcd34d',
                        padding: '3px 8px',
                        borderRadius: '999px',
                        fontWeight: '800',
                        flexShrink: 0
                      }}>
                        {isMyAdded ? '✨ あなたが追加' : '🙋 みんなが追加'}
                      </span>
                    )}
                    {canDeleteCustomOption && (
                      <span
                        role="button"
                        tabIndex={0}
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleDeleteCustomOption(opt);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            e.stopPropagation();
                            handleDeleteCustomOption(opt);
                          }
                        }}
                        title="この追加選択肢を削除"
                        style={{
                          fontSize: '0.72rem',
                          background: '#fef2f2',
                          color: '#dc2626',
                          border: '1px solid #fecaca',
                          padding: '3px 8px',
                          borderRadius: '999px',
                          fontWeight: '800',
                          cursor: 'pointer',
                          flexShrink: 0
                        }}
                      >
                        🗑️ 削除
                      </span>
                    )}
                    <span style={{
                      background: optTheme.btnBg,
                      color: '#ffffff',
                      padding: '6px 12px',
                      borderRadius: '999px',
                      fontSize: '0.78rem',
                      fontWeight: '900',
                      letterSpacing: '0.03em',
                      boxShadow: optTheme.badgeShadow,
                      whiteSpace: 'nowrap',
                      flexShrink: 0
                    }}>
                      投票 ▶
                    </span>
                  </span>
                </button>
                  );
                })()}
              </div>
            );
          });
        })() : optionsLoadError ? (
          <div className="options-loading" style={{ textAlign: 'center', padding: '24px 16px', background: '#fff7ed', border: '1.5px solid #fed7aa', borderRadius: '16px', color: '#9a3412' }}>
            <p style={{ margin: '0 0 12px 0', fontSize: '0.92rem', fontWeight: '700' }}>
              投票項目の読み込みに少し時間がかかっています🐰💦
            </p>
            {typeof onRetryOptions === 'function' && (
              <button
                type="button"
                onClick={onRetryOptions}
                style={{
                  background: 'linear-gradient(135deg, #f97316, #ec4899)',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '999px',
                  padding: '10px 20px',
                  fontSize: '0.88rem',
                  fontWeight: '800',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(236, 72, 153, 0.25)'
                }}
              >
                🔄 投票項目を再読み込み
              </button>
            )}
          </div>
        ) : (
          <div className="options-loading" style={{ textAlign: 'center', padding: '30px', color: '#94a3b8', fontStyle: 'italic' }}>
            🗳️ 投票項目を読み込み中らび...✨
          </div>
        )}

        {/* ➕ 自分の選択肢を追加する参加型フォーム（受付中 ＆ 24枠未満） */}
        {!isTimeUp && options.length > 0 && options.length < 24 && typeof handleAddCustomOption === 'function' && (
          <div style={{ marginTop: '18px' }}>
            {!isAddingOption ? (
              <button
                type="button"
                onClick={() => setIsAddingOption(true)}
                style={{
                  width: '100%',
                  padding: '14px 20px',
                  borderRadius: '18px',
                  border: '2px dashed #c084fc',
                  background: 'linear-gradient(135deg, #faf5ff 0%, #fdf2f8 100%)',
                  color: '#6d28d9',
                  fontSize: '0.95rem',
                  fontWeight: '800',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '4px',
                  boxShadow: '0 4px 12px rgba(168, 85, 247, 0.08)',
                  transition: 'all 0.2s'
                }}
                onMouseOver={e => {
                  e.currentTarget.style.borderColor = '#9333ea';
                  e.currentTarget.style.color = '#6d28d9';
                  e.currentTarget.style.background = 'linear-gradient(135deg, #f3e8ff 0%, #fce7f3 100%)';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseOut={e => {
                  e.currentTarget.style.borderColor = '#c084fc';
                  e.currentTarget.style.color = '#6d28d9';
                  e.currentTarget.style.background = 'linear-gradient(135deg, #faf5ff 0%, #fdf2f8 100%)';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <span>💡 おもしろい項目や第5の本音を選択肢に追加する！（あと{24 - options.length}枠）</span>
                <span style={{ fontSize: '0.78rem', fontWeight: '700', color: '#9333ea' }}>✨ 追加した項目は上のリストに並んで、あなたやみんなが投票できるようになるよ！</span>
              </button>
            ) : (
              <div style={{
                padding: '18px 20px',
                borderRadius: '18px',
                border: '2px solid #ddd6fe',
                background: 'linear-gradient(135deg, #f5f3ff, #faf5ff)',
                boxShadow: '0 8px 20px rgba(124, 58, 237, 0.08)'
              }}>
                <div style={{ fontSize: '0.9rem', fontWeight: '800', color: '#5b21b6', marginBottom: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span>🙋 おもしろい項目や第5の本音を選択肢に追加しよう！（最大35文字）</span>
                  <span style={{ fontSize: '0.78rem', color: '#7c3aed', fontWeight: 'bold' }}>残り {24 - options.length} 枠</span>
                </div>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    value={customOptionText}
                    onChange={e => setCustomOptionText(e.target.value)}
                    maxLength={35}
                    placeholder="例: いや、〇〇だと思う！／斜め上の第5の選択肢✨"
                    disabled={isSubmittingCustomOption}
                    onKeyDown={async e => {
                      if (e.key === 'Enter' && !isSubmittingCustomOption) {
                        e.preventDefault();
                        setIsSubmittingCustomOption(true);
                        const ok = await handleAddCustomOption(customOptionText);
                        setIsSubmittingCustomOption(false);
                        if (ok) {
                          setCustomOptionText('');
                          setIsAddingOption(false);
                        }
                      }
                    }}
                    style={{
                      flex: '1 1 220px',
                      padding: '12px 16px',
                      borderRadius: '12px',
                      border: '2px solid #c4b5fd',
                      fontSize: '0.98rem',
                      background: '#fff',
                      color: '#1e293b',
                      outline: 'none'
                    }}
                  />
                  <button
                    type="button"
                    disabled={isSubmittingCustomOption || !customOptionText.trim()}
                    onClick={async () => {
                      setIsSubmittingCustomOption(true);
                      const ok = await handleAddCustomOption(customOptionText);
                      setIsSubmittingCustomOption(false);
                      if (ok) {
                        setCustomOptionText('');
                        setIsAddingOption(false);
                      }
                    }}
                    style={{
                      padding: '12px 20px',
                      borderRadius: '12px',
                      border: 'none',
                      background: (!customOptionText.trim() || isSubmittingCustomOption) ? '#cbd5e1' : 'linear-gradient(135deg, #7c3aed, #ec4899)',
                      color: '#fff',
                      fontWeight: '900',
                      fontSize: '0.95rem',
                      cursor: (!customOptionText.trim() || isSubmittingCustomOption) ? 'not-allowed' : 'pointer',
                      boxShadow: (!customOptionText.trim() || isSubmittingCustomOption) ? 'none' : '0 4px 12px rgba(124, 58, 237, 0.25)',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {isSubmittingCustomOption ? '追加中...' : '➕ 選択肢を追加する'}
                  </button>
                  <button
                    type="button"
                    disabled={isSubmittingCustomOption}
                    onClick={() => {
                      setIsAddingOption(false);
                      setCustomOptionText('');
                    }}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '12px',
                      border: '1px solid #cbd5e1',
                      background: '#fff',
                      color: '#64748b',
                      fontWeight: 'bold',
                      fontSize: '0.85rem',
                      cursor: 'pointer'
                    }}
                  >
                    閉じる
                  </button>
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '8px' }}>
                  💡 追加すると上の選択肢リストに並ぶよ！追加したあとに好きな項目へポチッと投票してね（追加ボーナス＋5 EXP✨）
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      </SurveyDescription>

      {/* 🚀 投票直後のシェア導線（新機能！） */}
      {votedOption && (() => {
        const nextSurveyCandidate = adjacentSurveys?.next || adjacentSurveys?.prev || (Array.isArray(relatedSurveys) && relatedSurveys[0]) || null;
        return (
        <div className="vote-success-share-banner" style={{
          marginTop: '24px',
          padding: '24px',
          background: 'linear-gradient(135deg, #f8fafc, #f1f5f9)',
          borderRadius: '24px',
          border: '2px solid #e2e8f0',
          textAlign: 'center',
          animation: 'fadeInUp 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
        }}>
          {voteJudgment && (
            <div style={{
              display: 'inline-block',
              marginBottom: '12px',
              padding: '6px 14px',
              borderRadius: '999px',
              background: voteJudgment.bg,
              border: `1.5px solid ${voteJudgment.border}`,
              color: voteJudgment.color,
              fontSize: '0.84rem',
              fontWeight: '900',
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)'
            }}>
              {voteJudgment.title}
            </div>
          )}
          <h4 style={{ fontSize: '1.2rem', fontWeight: '900', color: '#0f172a', marginBottom: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <span>🎉</span> 投票ありがとう！結果をみんなにシェアしよう！
          </h4>
          <div style={{ fontSize: '0.88rem', color: '#475569', marginBottom: '16px', background: '#ffffff', display: 'inline-block', padding: '8px 16px', borderRadius: '20px', border: '1px solid #cbd5e1', fontWeight: 'bold' }}>
            ⭐ トップ画面の<span style={{ color: '#7c3aed' }}>「ウォッチ中」</span>に自動保存したよ！あとでまたみんなの結果を見に来てね🐰
          </div>

          {nextSurveyCandidate && (
            <button
              type="button"
              onClick={() => navigateTo('details', nextSurveyCandidate)}
              style={{
                width: '100%',
                maxWidth: '520px',
                margin: '0 auto 18px auto',
                padding: '15px 18px',
                background: 'linear-gradient(135deg, #faf5ff 0%, #fdf2f8 50%, #eff6ff 100%)',
                borderWidth: '2px 2px 5px 2px',
                borderStyle: 'solid',
                borderColor: '#c084fc #c084fc #7c3aed #c084fc',
                borderRadius: '20px',
                boxShadow: '0 8px 20px rgba(124, 58, 237, 0.14)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '8px',
                textAlign: 'center',
                transition: 'transform 0.18s cubic-bezier(0.175, 0.885, 0.32, 1.275), box-shadow 0.18s ease'
              }}
              onMouseOver={e => {
                e.currentTarget.style.transform = 'translateY(-3px)';
                e.currentTarget.style.boxShadow = '0 12px 26px rgba(124, 58, 237, 0.22)';
              }}
              onMouseOut={e => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 8px 20px rgba(124, 58, 237, 0.14)';
              }}
            >
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                background: 'linear-gradient(135deg, #7c3aed, #ec4899)',
                color: '#ffffff',
                fontSize: '0.76rem',
                fontWeight: '900',
                padding: '4px 12px',
                borderRadius: '999px',
                letterSpacing: '0.02em',
                boxShadow: '0 2px 8px rgba(124, 58, 237, 0.25)'
              }}>
                🐰 続けてもう1問！次のアンケートにも投票してみない？
              </span>
              <span style={{
                fontSize: '1.02rem',
                fontWeight: '900',
                color: '#1e293b',
                lineHeight: 1.45,
                wordBreak: 'break-word',
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden'
              }}>
                {nextSurveyCandidate.title}
              </span>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: '#ffffff',
                color: '#6d28d9',
                border: '1.5px solid #c4b5fd',
                fontSize: '0.84rem',
                fontWeight: '900',
                padding: '5px 14px',
                borderRadius: '999px',
                boxShadow: '0 2px 6px rgba(124, 58, 237, 0.10)'
              }}>
                👉 この記事に投票しにいく ▶
              </span>
            </button>
          )}

          <button onClick={() => handleShareResult('x')} style={{
            background: '#000000',
            color: 'white',
            padding: '16px 32px',
            borderRadius: '30px',
            fontWeight: 'bold',
            fontSize: '1.1rem',
            border: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '10px',
            margin: '0 auto',
            cursor: 'pointer',
            transition: 'transform 0.2s, boxShadow 0.2s',
            boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
          }} onMouseOver={e => { e.currentTarget.style.transform = 'scale(1.05)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,0,0,0.3)'; }} onMouseOut={e => { e.currentTarget.style.transform = 'scale(1)'; e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.2)'; }}>
            <svg viewBox="0 0 24 24" style={{ width: '22px', height: '22px', fill: 'white' }}>
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
            Xでシェアする
          </button>
          
          <button onClick={() => setShowEmbedModal(true)} style={{
            background: 'white',
            color: '#3b82f6',
            padding: '12px 24px',
            borderRadius: '30px',
            fontWeight: 'bold',
            fontSize: '1rem',
            border: '2px solid #3b82f6',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            margin: '16px auto 0 auto',
            cursor: 'pointer',
            transition: 'all 0.2s',
          }}>
            🔗 ブログに埋め込む
          </button>
        </div>
        );
      })()}

      {/* 埋め込みコードモーダル */}
      {showEmbedModal && (
        <div style={{
          position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
          background: 'rgba(0,0,0,0.5)', zIndex: 10000, display: 'flex', justifyContent: 'center', alignItems: 'center'
        }}>
          <div style={{ background: 'white', padding: '24px', borderRadius: '16px', maxWidth: '500px', width: '90%', boxShadow: '0 10px 25px rgba(0,0,0,0.2)' }}>
            <h3 style={{ marginTop: 0, color: '#1e293b' }}>🔗 サイトに埋め込む</h3>
            <p style={{ fontSize: '0.9rem', color: '#64748b', marginBottom: '16px' }}>
              以下のコードをコピーして、ご自身のブログ（WordPressなど）のHTML編集画面に貼り付けてください。
            </p>
            <textarea 
              readOnly 
              value={embedCode}
              style={{ width: '100%', height: '100px', padding: '12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', color: '#334155', fontFamily: 'monospace', resize: 'none', marginBottom: '16px', boxSizing: 'border-box' }}
              onClick={e => e.target.select()}
            />
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowEmbedModal(false)} style={{ padding: '8px 16px', background: '#f1f5f9', color: '#64748b', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                閉じる
              </button>
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(embedCode);
                  alert('コピーしました！🐰');
                  setShowEmbedModal(false);
                }} 
                style={{ padding: '8px 16px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
              >
                コードをコピー
              </button>
            </div>
          </div>
        </div>
      )}




      {/* 🛡️ 管理パネル (チャッピー・アルゴリズム) */}
      {user && (
        <div className="admin-actions">
          <span style={{ fontWeight: 'bold', color: '#64748b' }}>🏷️ タグ機能</span>
          <div className="admin-btn-group">
            <button
              onClick={() => {
                setIsEditingTags(true);
                if (setTagEditValue) {
                  setTagEditValue((currentSurvey?.tags || []).filter(t => !t.startsWith('_STAMP:')).join(', '));
                }
              }}
              className="admin-btn"
            >
              # タグ編集
            </button>
            {(isAdmin || currentSurvey.user_id === user.id) && (
              <>
                <button onClick={() => {
                  setIsEditingContent(true);
                  setIsEditingCategory(false);
                  setIsEditingTags(false);
                  setEditTitle(currentSurvey.title || '');
                  setEditDescription(currentSurvey.description || '');
                }} className="admin-btn">📝 内容編集</button>
                <button onClick={() => {
                  setIsEditingCategory(true);
                  setIsEditingContent(false);
                  setIsEditingTags(false);
                }} className="admin-btn">🏷️ カテゴリ変更</button>
                <button onClick={() => handleDeleteSurvey(currentSurvey.id)} className="admin-btn delete">🗑️ 削除</button>
              </>
            )}
          </div>

          {isEditingCategory && (
            <div className="edit-panel" style={{ width: '100%', marginTop: '15px', padding: '15px', background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center' }}>
                {baseCategories.filter(cat => isAdmin || cat !== 'らび').map(cat => (
                  <button key={cat} onClick={() => handleUpdateCategory(cat)} className={`cat-btn ${currentSurvey.category === cat ? 'active' : ''}`}>{cat}</button>
                ))}
              </div>
              <button onClick={() => setIsEditingCategory(false)} style={{ marginTop: '10px', width: '100%', padding: '8px', background: 'none', border: 'none', color: '#94a3b8' }}>キャンセル</button>
            </div>
          )}

          {isEditingContent && (
            <div className="edit-panel" style={{ width: '100%', marginTop: '15px', padding: '15px', background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
              <div style={{ marginBottom: '10px', fontSize: '0.9rem', color: '#64748b', fontWeight: 'bold' }}>アンケート内容の編集</div>
              <input
                className="admin-textarea"
                value={editTitle}
                onChange={e => setEditTitle(e.target.value)}
                placeholder="タイトル"
                style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '2px solid #e2e8f0', marginBottom: '10px', fontSize: '1rem', outline: 'none' }}
              />
              <textarea
                className="admin-textarea"
                value={editDescription}
                onChange={e => setEditDescription(e.target.value)}
                placeholder="説明文"
                style={{ width: '100%', minHeight: '150px', padding: '12px', borderRadius: '12px', border: '2px solid #e2e8f0', marginBottom: '10px', fontSize: '1rem', outline: 'none' }}
              />
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={() => setIsEditingContent(false)} style={{ flex: 1, padding: '10px', background: '#f1f5f9', color: '#475569', borderRadius: '10px', border: 'none' }}>中止</button>
                <button onClick={() => { handleUpdateContent(editTitle, editDescription); setIsEditingContent(false); }} style={{ flex: 2, padding: '10px', background: '#3b82f6', color: '#fff', borderRadius: '10px', border: 'none', fontWeight: 'bold' }}>保存する</button>
              </div>
            </div>
          )}

          {isEditingTags && (
            <div className="edit-panel" style={{ width: '100%', marginTop: '15px', padding: '15px', background: '#fff', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
              <div style={{ marginBottom: '10px', fontSize: '0.9rem', color: '#64748b', lineHeight: '1.4' }}>
                タグを入力してね（カンマ、スペース、改行区切り）<br />
                {(isAdmin || currentSurvey.user_id === user.id) ? (
                  <span style={{ color: '#ef4444', fontWeight: 'bold' }}>※ロックしたいタグには [L] を先頭につけてね（例: [L]ニュース）</span>
                ) : (
                  <span>※🔒マークのタグは削除・変更できないよ</span>
                )}
              </div>
              <textarea
                className="admin-textarea"
                value={tagEditValue}
                onChange={e => setTagEditValue(e.target.value)}
                placeholder="例: アニメ, ニュース, [L]公式"
                style={{ width: '100%', minHeight: '100px', padding: '12px', borderRadius: '12px', border: '2px solid #e2e8f0', marginBottom: '10px', fontSize: '1rem', outline: 'none' }}
              />
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={() => setIsEditingTags(false)} style={{ flex: 1, padding: '10px', background: '#f1f5f9', color: '#475569', borderRadius: '10px', border: 'none' }}>中止</button>
                <button onClick={handleUpdateTags} style={{ flex: 2, padding: '10px', background: '#7c3aed', color: '#fff', borderRadius: '10px', border: 'none', fontWeight: 'bold' }}>タグを保存する</button>
              </div>
            </div>
          )}

        </div>
      )}

      {/* 🎨 スタンプペタペタエリアらび！ (機能保留のため非表示) */}
      {false && (
        <div className="stamp-peta-peta-area" style={{
          marginTop: '30px',
          textAlign: 'center',
          background: 'rgba(248, 250, 252, 0.5)',
          padding: '20px',
          borderRadius: '24px',
          border: '1px solid #f1f5f9',
          position: 'relative', // 🚩 エフェクトの基準にするらび！
          overflow: 'visible'
        }}>
          {/* 🪄 浮き出るエフェクトたち */}
          {effects.map(eff => (
            <div key={eff.id} className="floating-stamp-effect" style={{
              position: 'absolute',
              left: `${eff.left}%`,
              bottom: `${eff.bottom}%`,
              pointerEvents: 'none',
              zIndex: 100,
              transform: 'translate(-50%, 0)'
            }}>
              {eff.src ? (
                <img src={eff.src} alt="effect" style={{ width: '60px', height: '60px', objectFit: 'contain' }} />
              ) : (
                <span style={{ fontSize: '3rem' }}>{eff.label}</span>
              )}
            </div>
          ))}

          <p style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: '900', marginBottom: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <span>✨</span> みんなでスタンプをペタペタするらび！
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '10px' }}>
            {(STAMPS || []).map(stamp => (
              <button
                key={stamp.id}
                onClick={() => handleSurveyReaction(stamp.id)}
                className="stamp-btn"
                title={stamp.label}
                aria-label={stamp.label}
                style={{
                  background: '#fff',
                  border: '2px solid #f1f5f9',
                  borderRadius: '50px',
                  padding: stamp.src ? '6px 14px' : '8px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  transition: 'all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                  userSelect: 'none',
                  WebkitTapHighlightColor: 'transparent',
                  position: 'relative',
                  zIndex: 1
                }}
                onMouseOver={e => { e.currentTarget.style.transform = 'scale(1.1) translateY(-2px)'; e.currentTarget.style.borderColor = '#7c3aed'; e.currentTarget.style.boxShadow = '0 8px 20px rgba(124, 58, 237, 0.15)'; }}
                onMouseOut={e => { e.currentTarget.style.transform = 'scale(1) translateY(0)'; e.currentTarget.style.borderColor = '#f1f5f9'; e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.03)'; }}
              >
                {stamp.src ? (
                  <img src={stamp.src} alt={stamp.label} style={{ width: '28px', height: '28px', objectFit: 'contain' }} />
                ) : (
                  <span style={{ fontSize: '1.4rem' }}>{stamp.label}</span>
                )}
                <span style={{ fontSize: '0.9rem', fontWeight: '900', color: '#475569' }}>
                  <AnimatedCounter value={stampReactions[stamp.id] || 0} />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="share-result-area" style={{ marginTop: '40px', display: 'flex', justifyContent: 'center', gap: '12px', flexWrap: 'wrap' }}>
        {(() => {
          const isLiked = likedSurveys.some(id => String(id) === String(currentSurvey.id));
          return (
            <button
              className={`like-survey-btn ${isLiked ? 'liked' : ''}`}
              onClick={handleLikeSurvey}
              style={{
                background: isLiked ? 'linear-gradient(180deg, #f43f5e 0%, #ec4899 100%)' : 'linear-gradient(180deg, #ffffff 0%, #fdf2f8 100%)',
                color: isLiked ? '#ffffff' : '#be185d',
                padding: '11px 26px',
                borderRadius: '999px',
                fontWeight: '900',
                fontSize: '0.96rem',
                borderWidth: '2px 2px 4px 2px',
                borderStyle: 'solid',
                borderColor: isLiked ? '#ec4899 #ec4899 #be185d #ec4899' : '#f9a8d4 #f9a8d4 #f472b6 #f9a8d4',
                boxShadow: isLiked ? '0 4px 12px rgba(236, 72, 153, 0.28)' : '0 4px 10px rgba(244, 114, 182, 0.14)',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'transform 0.16s ease'
              }}
            >
              {isLiked ? '💖 いいね済' : '💗 いいね！'} <AnimatedCounter value={currentSurvey.likes_count || 0} />
            </button>
          );
        })()}
        <button
          className="share-x-btn"
          onClick={() => handleShareResult('x')}
          style={{
            background: '#0f172a',
            color: '#ffffff',
            padding: '11px 26px',
            borderRadius: '999px',
            fontWeight: '900',
            fontSize: '0.96rem',
            borderWidth: '2px 2px 4px 2px',
            borderStyle: 'solid',
            borderColor: '#334155 #334155 #000000 #334155',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            transition: 'transform 0.18s',
            boxShadow: '0 4px 12px rgba(15, 23, 42, 0.18)'
          }}
          onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'}
          onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
        >
          <svg viewBox="0 0 24 24" style={{ width: '18px', height: '18px', fill: 'white' }}>
            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
          </svg>
          シェア
        </button>
        <button
          className="share-copy-btn"
          onClick={() => handleShareResult('copy')}
          style={{
            background: '#ffffff',
            color: '#334155',
            padding: '11px 22px',
            borderRadius: '999px',
            fontWeight: '900',
            fontSize: '0.96rem',
            borderWidth: '2px 2px 4px 2px',
            borderStyle: 'solid',
            borderColor: '#cbd5e1 #cbd5e1 #94a3b8 #cbd5e1',
            boxShadow: '0 4px 10px rgba(15, 23, 42, 0.06)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            transition: 'transform 0.16s, background 0.16s'
          }}
          onMouseOver={e => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
          onMouseOut={e => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.transform = 'translateY(0)'; }}
        >
          📋 コピー
        </button>
      </div>

      {/* 🥷 スポンサーPR枠（投票・シェアボタン下 ／ コメント欄の上） */}
      <div style={{ marginTop: '28px' }}>
        <NinjaAdMaxBox
          key={`detail_admax_${currentSurvey.id}`}
          slotId={`detail_${currentSurvey.id}`}
          variant="infeed"
        />
      </div>

      {/* 💬 コメント（掲示板）セクション */}
      <div className="comment-section-area" id="comments" style={{ 
        marginTop: '32px', 
        padding: '24px 20px', 
        background: 'linear-gradient(135deg, #faf5ff 0%, #fdf2f8 50%, #f8fafc 100%)', 
        border: '2px solid #e9d5ff', 
        borderRadius: '24px',
        boxShadow: '0 8px 24px rgba(168, 85, 247, 0.07)'
      }}>
        <h3 className="comments-title" style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          borderBottom: '1px dashed #d8b4fe',
          paddingBottom: '12px',
          marginBottom: '20px',
          marginTop: 0
        }}>
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'linear-gradient(135deg, #7c3aed, #ec4899)',
            color: '#ffffff',
            padding: '4px 14px',
            borderRadius: '999px',
            fontSize: '0.9rem',
            fontWeight: '900',
            boxShadow: '0 3px 10px rgba(124, 58, 237, 0.25)'
          }}>
            💬 みんなの書き込み
          </span>
          <span style={{
            fontSize: '0.84rem',
            fontWeight: '800',
            color: '#6b21a8',
            background: '#ffffff',
            border: '1px solid #e9d5ff',
            padding: '2px 10px',
            borderRadius: '999px'
          }}>
            {comments.length}件
          </span>
        </h3>

        {isConfirmingPost ? (
          <div style={{ marginBottom: '28px', padding: '18px', background: '#ffffff', border: '2px solid #f43f5e', borderRadius: '18px', boxShadow: '0 4px 14px rgba(244, 63, 94, 0.08)' }}>
            <div style={{ fontSize: '1.05rem', fontWeight: '900', color: '#be123c', marginBottom: '10px' }}>
              ⚠️ 書き込み確認
            </div>
            <div style={{ fontSize: '0.9rem', color: '#334155', marginBottom: '16px', lineHeight: '1.65' }}>
              ・書き込む前に、他の人が読んで不快にならないか確認してください。<br />
              ・誹謗中傷、個人情報の特定、脅迫など、法的に問題のある書き込みは通報の対象となり、警察への情報提供を行う場合があります。<br />
              <br />
              <strong>本当に書き込みますか？</strong>
            </div>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button 
                onClick={() => {
                  handlePostComment();
                  setIsConfirmingPost(false);
                }}
                disabled={isPostingComment}
                style={{
                  padding: '10px 22px',
                  background: 'linear-gradient(135deg, #f43f5e, #ec4899)',
                  color: '#fff',
                  border: 'none',
                  borderBottom: '3px solid #be123c',
                  borderRadius: '12px',
                  cursor: isPostingComment ? 'not-allowed' : 'pointer',
                  fontWeight: '900'
                }}
              >
                {isPostingComment ? '送信中...' : '本当に書き込む'}
              </button>
              <button 
                onClick={() => setIsConfirmingPost(false)}
                style={{
                  padding: '10px 20px',
                  background: '#f1f5f9',
                  color: '#475569',
                  border: '1px solid #cbd5e1',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  fontWeight: 'bold'
                }}
              >
                修正する
              </button>
            </div>
          </div>
        ) : (
          <div style={{ marginBottom: '28px', padding: '16px', background: '#ffffff', border: '2px solid #e9d5ff', borderRadius: '18px', boxShadow: '0 4px 12px rgba(15, 23, 42, 0.03)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', fontSize: '0.9rem', fontWeight: '800', color: '#475569' }}>
              <span>名前：</span>
              <input 
                type="text" 
                placeholder="名無しの広場民" 
                value={commentName} 
                onChange={e => setCommentName(e.target.value)} 
                style={{ padding: '6px 12px', border: '1.5px solid #cbd5e1', borderRadius: '12px', width: '210px', maxWidth: '100%', fontSize: '0.92rem' }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'stretch', gap: '10px', flexWrap: 'wrap' }}>
              <textarea 
                placeholder="記事の感想やあなたの意見を書いてみてね🐰✨" 
                value={commentContent} 
                onChange={e => setCommentContent(e.target.value)} 
                style={{ flex: '1 1 220px', minHeight: '82px', padding: '10px 12px', border: '1.5px solid #cbd5e1', borderRadius: '12px', resize: 'vertical', fontFamily: 'inherit', fontSize: '0.95rem' }}
              />
              <button 
                onClick={() => setIsConfirmingPost(true)} 
                disabled={isPostingComment || !commentContent.trim()}
                style={{ 
                  padding: '10px 20px', 
                  background: (isPostingComment || !commentContent.trim()) ? '#e2e8f0' : 'linear-gradient(135deg, #7c3aed, #ec4899)',
                  color: (isPostingComment || !commentContent.trim()) ? '#94a3b8' : '#ffffff',
                  border: 'none',
                  borderBottom: (isPostingComment || !commentContent.trim()) ? '3px solid #cbd5e1' : '4px solid #6d28d9',
                  borderRadius: '14px',
                  cursor: (isPostingComment || !commentContent.trim()) ? 'not-allowed' : 'pointer',
                  fontWeight: '900',
                  fontSize: '0.95rem',
                  boxShadow: (isPostingComment || !commentContent.trim()) ? 'none' : '0 4px 12px rgba(124, 58, 237, 0.25)',
                  transition: 'all 0.16s ease'
                }}
              >
                💬 書き込む
              </button>
            </div>
          </div>
        )}
        
        <div className="comments-list" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {comments.length > 0 ? comments.slice((currentCommentPage - 1) * 50, currentCommentPage * 50).map((c, idx) => {
            const absoluteIndex = (currentCommentPage - 1) * 50 + idx;
            // 🔢 レス番号の計算（全体の投稿順）
            const stableResNum = absoluteIndex + 1;
            const isMyComment = myCommentKeys[c.id] || (user && c.user_id === user.id);
            const isLabi = c.user_name?.includes('らび');
            
            // 2ch風の日付とID
            const d = new Date(c.created_at);
            const yyyy = d.getFullYear();
            const mm = String(d.getMonth() + 1).padStart(2, '0');
            const dd = String(d.getDate()).padStart(2, '0');
            const day = ['日','月','火','水','木','金','土'][d.getDay()];
            const hh = String(d.getHours()).padStart(2, '0');
            const min = String(d.getMinutes()).padStart(2, '0');
            const ss = String(d.getSeconds()).padStart(2, '0');
            const ms = String(d.getMilliseconds()).padStart(2, '0').substring(0, 2);
            
            // ID生成 (トリップがあればそれをベースに、なければUUIDをハッシュ化)
            const authorName = c.user_name || '名無しの広場民';
            const trip = authorName.includes('◆') ? authorName.split('◆')[1] : null;
            let generatedId = '';
            
            // 日付文字列 (YYYYMMDD) を使って、日替わりIDにする
            const dateSeed = `${yyyy}${mm}${dd}`;
            
            if (c.avatar_url && c.avatar_url.length > 5) {
              // avatar_url に格納された client_fp を使う
              const seed = c.avatar_url + dateSeed + c.survey_id;
              let hash = 0;
              for (let i = 0; i < seed.length; i++) {
                hash = Math.imul(31, hash) + seed.charCodeAt(i) | 0;
              }
              generatedId = Math.abs(hash).toString(16).substring(0, 8).toUpperCase().padStart(8, '0');
            } else if (String(c.id).includes('-')) { // UUIDの場合
              const uuidHash = String(c.id).split('-')[0];
              generatedId = uuidHash.toUpperCase().substring(0, 8);
            } else { // 古いbigintの場合
              generatedId = ((Number(c.id) || 1) * 7).toString(16).substring(0, 8).toUpperCase();
            }
            const chId = trip ? `ID:${trip}` : `ID:${generatedId}`;
            const cleanName = trip ? authorName.split('◆')[0] : authorName;

            return (
              <div key={c.id} style={{
                fontSize: '15px',
                color: '#1e293b',
                lineHeight: '1.55',
                background: '#ffffff',
                padding: '14px 16px',
                borderRadius: '16px',
                border: '1px solid #ede9fe',
                boxShadow: '0 2px 8px rgba(15, 23, 42, 0.03)'
              }}>
                <div style={{ marginBottom: '8px' }}>
                  <span onClick={() => setCommentContent(prev => prev + `>>${stableResNum} `)} style={{ cursor: 'pointer', color: 'blue', textDecoration: 'underline', marginRight: '4px' }}>{stableResNum}</span>
                  名前：<span style={{ color: 'green', fontWeight: 'bold' }}>
                    {isLabi ? '🐰 らびたん 🐰 (AI)' : cleanName}
                  </span>
                  ：{yyyy}/{mm}/{dd}({day}) {hh}:{min}:{ss}.{ms} {chId}
                  {isMyComment && <span style={{ marginLeft: '10px', fontSize: '0.8rem', color: '#888' }}>★あなたの書き込み</span>}
                </div>

                <div style={{ marginLeft: '2em', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                  {editingCommentId === c.id ? (
                    <div className="comment-edit-form">
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="comment-edit-textarea"
                        style={{ fontFamily: 'inherit' }}
                      />
                      <div className="comment-edit-actions">
                        <button className="comment-edit-save" onClick={handleUpdateComment} disabled={isActionLoading}>保存</button>
                        <button className="comment-edit-cancel" onClick={(e) => { e.preventDefault(); setEditingCommentId(null); setEditContent(''); }}>中止</button>
                      </div>
                    </div>
                  ) : (
                    renderCommentContent(c.content)
                  )}
                </div>

                <div style={{ marginLeft: '2em', marginTop: '6px', display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  {Object.entries(c.reactions || {}).filter(([_, count]) => count > 0).map(([emoji, count]) => {
                    const isReacted = myReactions[`${c.id}_${emoji}`];
                    return (
                      <button
                        key={emoji}
                        style={{
                          background: isReacted ? '#e0f0ff' : '#f0f0f0',
                          border: isReacted ? '1px solid #0066cc' : '1px solid transparent',
                          borderRadius: '12px',
                          cursor: 'pointer',
                          padding: '2px 8px',
                          fontSize: '0.85rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '4px',
                          opacity: isActionLoading ? 0.5 : 1
                        }}
                        disabled={isActionLoading}
                        onClick={() => handleReaction(c.id, emoji)}
                      >
                        <span>{emoji}</span> <span>{count}</span>
                      </button>
                    );
                  })}
                  
                  <div className="stamp-picker-container" style={{ position: 'relative' }}>
                    <button
                      style={{
                        border: 'none',
                        cursor: 'pointer',
                        padding: '2px 6px',
                        fontSize: '0.9rem',
                        opacity: 0.6,
                        borderRadius: '12px',
                        background: '#f0f0f0'
                      }}
                      onClick={() => setActiveStampPicker(activeStampPicker === c.id ? null : c.id)}
                      title="リアクションを追加"
                    >
                      ➕
                    </button>
                    {activeStampPicker === c.id && (
                      <div style={{
                        position: 'absolute',
                        top: '100%',
                        left: 0,
                        background: 'white',
                        border: '1px solid #ddd',
                        borderRadius: '8px',
                        padding: '8px',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                        display: 'flex',
                        gap: '4px',
                        zIndex: 10,
                        width: 'max-content',
                        flexWrap: 'wrap',
                        maxWidth: '200px',
                        marginTop: '4px'
                      }}>
                        {COMMENT_EMOJIS.map(emoji => (
                          <button
                            key={emoji}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              fontSize: '1.2rem',
                              padding: '4px',
                              borderRadius: '4px'
                            }}
                            onMouseOver={(e) => e.target.style.background = '#f0f0f0'}
                            onMouseOut={(e) => e.target.style.background = 'none'}
                            onClick={() => {
                              handleReaction(c.id, emoji);
                              setActiveStampPicker(null);
                            }}
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginLeft: 'auto', opacity: 0.6, fontSize: '0.85rem' }}
                    onClick={() => handleReportContent(c.id, 'comment')}
                    title="通報"
                  >
                    🚩 通報
                  </button>
                </div>

                <div style={{ marginLeft: '2em', marginTop: '4px' }}>
                  {isMyComment && !editingCommentId && c.content !== '[[DELETED]]' && (
                    <span style={{ fontSize: '0.85rem' }}>
                      <button onClick={() => startEditComment(c)} style={{ background: 'none', border: 'none', color: '#0066cc', cursor: 'pointer', textDecoration: 'underline', padding: '0 8px 0 0' }}>修正</button>
                      {confirmingDeleteId === c.id ? (
                        <>
                          <span style={{ color: '#cc0000', fontWeight: 'bold', padding: '0 8px' }}>本当に消す？</span>
                          <button onClick={() => { handleDeleteComment(c.id); setConfirmingDeleteId(null); }} style={{ background: '#cc0000', border: 'none', color: '#fff', cursor: 'pointer', padding: '2px 8px', borderRadius: '4px', marginRight: '4px' }}>はい</button>
                          <button onClick={() => setConfirmingDeleteId(null)} style={{ background: '#e0e0e0', border: 'none', color: '#333', cursor: 'pointer', padding: '2px 8px', borderRadius: '4px' }}>やめる</button>
                        </>
                      ) : (
                        <button onClick={() => setConfirmingDeleteId(c.id)} style={{ background: 'none', border: 'none', color: '#cc0000', cursor: 'pointer', textDecoration: 'underline', padding: '0' }}>削除</button>
                      )}
                    </span>
                  )}
                  {isAdmin && !isMyComment && c.content !== '[[DELETED]]' && (
                    <span style={{ fontSize: '0.85rem' }}>
                      <button onClick={() => handleDeleteComment(c.id)} style={{ background: 'none', border: 'none', color: '#cc0000', cursor: 'pointer', textDecoration: 'underline', padding: '0' }}>削除(管)</button>
                    </span>
                  )}
                </div>
              </div>
            );
          }) : (
            <div style={{ display: 'flex', justifyContent: 'center', margin: '28px 0 8px 0' }}>
              <div style={{
                background: '#ffffff',
                border: '2px dashed #d8b4fe',
                borderRadius: '20px',
                padding: '20px 26px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '14px',
                boxShadow: '0 4px 14px rgba(168, 85, 247, 0.08)',
                position: 'relative'
              }}>
                <img
                  src="/favicon-144x144.png"
                  alt="らびたん"
                  className="summary-rabi-avatar-circle"
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '50%',
                    border: '2.5px solid #f472b6',
                    objectFit: 'cover',
                    flexShrink: 0
                  }}
                />
                <div style={{ textAlign: 'left' }}>
                  <span style={{ display: 'block', color: '#64748b', fontSize: '0.92rem', fontWeight: 'bold', marginBottom: '4px' }}>まだ感想がないみたい…</span>
                  <span style={{ display: 'block', color: '#7c3aed', fontSize: '1.04rem', fontWeight: '900' }}>一番乗りで教えてね！🥕</span>
                </div>
                {/* 吹き出しのしっぽ */}
                <div style={{
                  position: 'absolute',
                  bottom: '-9px',
                  left: '46px',
                  width: '16px',
                  height: '16px',
                  background: '#ffffff',
                  borderBottom: '2px dashed #d8b4fe',
                  borderRight: '2px dashed #d8b4fe',
                  transform: 'rotate(45deg)'
                }}></div>
              </div>
            </div>
          )}
          {comments.length > 50 && (
            <Pagination current={currentCommentPage} total={Math.ceil(comments.length / 50)} onPageChange={setCurrentCommentPage} />
          )}
        </div>
      </div>

      {/* 🥕 広告/レコメンドエリア (楽天市場・記事連動アフィリエイト) */}
      <div style={{ marginTop: '16px', marginBottom: '0px' }}>
        <AdSenseBox
          slot="survey_detail_middle"
          affiliateType="rakuten"
          tags={currentSurvey.tags}
          title={titlePart}
          category={currentSurvey.category}
        />
      </div>

{/* 🔥 関連アンケートセクション (回遊性アップ！) */}
      {relatedSurveys && relatedSurveys.length > 0 && (
        <div className="related-surveys-section" style={{
          marginTop: '24px',
          padding: '28px 22px',
          background: 'linear-gradient(135deg, #ffffff 0%, #faf5ff 50%, #fdf2f8 100%)',
          borderRadius: '24px',
          border: '2px solid #e9d5ff',
          boxShadow: '0 8px 24px rgba(168, 85, 247, 0.08)'
        }}>
          <h3 style={{ fontSize: '1.35rem', fontWeight: '900', color: '#4c1d95', marginBottom: '20px', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <span>🔥</span> この話題、みんなはどう思ってる？
          </h3>
          <div className="related-scroll-container" style={{
            display: 'flex',
            overflowX: 'auto',
            gap: '18px',
            paddingTop: '8px',
            paddingBottom: '20px',
            paddingLeft: '4px',
            paddingRight: '4px',
            WebkitOverflowScrolling: 'touch',
            scrollSnapType: 'x proximity'
          }}>
            {relatedSurveys.map(s => {
              // サムネイル抽出
              let thumb = null;
              if (s.image_url) {
                const parts = s.image_url.split(',')[0].trim();
                if (parts.startsWith('yt:')) thumb = `https://img.youtube.com/vi/${parts.substring(3)}/mqdefault.jpg`;
                else if (!parts.startsWith('nico:')) thumb = parts;
              }

              return (
                <div key={s.id} className="related-card" onClick={() => navigateTo('details', s)} style={{
                  background: '#fff', borderRadius: '20px', overflow: 'hidden', cursor: 'pointer',
                  boxShadow: '0 5px 14px rgba(124, 58, 237, 0.08)', transition: 'all 0.25s ease',
                  borderWidth: '2px 2px 5px 2px',
                  borderStyle: 'solid',
                  borderColor: '#e9d5ff #e9d5ff #c084fc #e9d5ff',
                  minWidth: '280px',
                  flex: '0 0 280px',
                  display: 'flex',
                  flexDirection: 'column',
                  scrollSnapAlign: 'start',
                  userSelect: 'none',
                  WebkitTapHighlightColor: 'transparent'
                }} onMouseOver={e => {
                  e.currentTarget.style.transform = 'translateY(-4px)';
                  e.currentTarget.style.borderColor = '#a855f7';
                  e.currentTarget.style.borderBottomColor = '#7c3aed';
                  e.currentTarget.style.boxShadow = '0 12px 25px rgba(124, 58, 237, 0.16)';
                }} onMouseOut={e => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.borderColor = '#e9d5ff';
                  e.currentTarget.style.borderBottomColor = '#c084fc';
                  e.currentTarget.style.boxShadow = '0 5px 14px rgba(124, 58, 237, 0.08)';
                }}>
                  <div style={{ width: '100%', height: '140px', overflow: 'hidden', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f8fafc', flexShrink: 0 }}>
                    {!thumb || brokenImages.has(s.id) ? (
                      <CategoryEyecatch category={s.category} />
                    ) : (
                      <img
                        src={thumb}
                        alt={s.title}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          setBrokenImages(prev => new Set([...prev, s.id]));
                        }}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    )}
                    <div style={{
                      position: 'absolute',
                      top: '10px',
                      right: '10px',
                      background: 'linear-gradient(135deg, #7c3aed, #ec4899)',
                      padding: '3px 10px',
                      borderRadius: '999px',
                      fontSize: '0.72rem',
                      fontWeight: '900',
                      color: '#ffffff',
                      boxShadow: '0 2px 6px rgba(124, 58, 237, 0.3)',
                      zIndex: 2
                    }}>
                      {s.category}
                    </div>
                  </div>
                  <div style={{ padding: '15px' }}>
                    <div style={{ fontWeight: 'bold', fontSize: '0.95rem', lineHeight: '1.4', marginBottom: '10px', height: '2.8em', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                      {s.title}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', color: '#94a3b8' }}>
                      <span>🗳️ {s.total_votes || 0} 票</span>
                      <div style={{ display: 'flex', gap: '4px' }}>
                        {s.tags?.filter(t => !t.startsWith('_STAMP:')).slice(0, 2).map((t, i) => (
                          <span key={i} onClick={(e) => { e.stopPropagation(); setFilterTag(t); setActiveTab('all'); navigateTo('list'); }}
                            style={{ background: '#f8fafc', padding: '1px 6px', borderRadius: '6px', fontSize: '0.7rem', cursor: 'pointer' }}>#{t}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <style>{`
            .related-scroll-container::-webkit-scrollbar { height: 14px; }
            .related-scroll-container::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 10px; }
            .related-scroll-container::-webkit-scrollbar-thumb { 
              background: #cbd5e1; 
              border-radius: 10px; 
              border: 2px solid #f1f5f9;
              transition: all 0.3s;
            }
            .related-scroll-container::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
          `}</style>
        </div>
      )}


      {/* 🚀 前後のアンケートへのナビゲーション（存在感＆立体ボタン風にアップグレードらび！） */}
      {(adjacentSurveys.prev || adjacentSurveys.next) && (
        <div className="adjacent-nav-section" style={{ marginTop: '44px' }}>
          <div className="adjacent-nav-grid" style={{ 
            display: 'grid', 
            gridTemplateColumns: (adjacentSurveys.prev && adjacentSurveys.next) ? 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))' : '1fr', 
            gap: '16px' 
          }}>
            {(() => {
              const NAV_STYLES = {
                prev: {
                  borderColor: '#bae6fd #bae6fd #38bdf8 #bae6fd',
                  hoverBorder: '#0ea5e9',
                  hoverBottom: '#0284c7',
                  restBorder: '#bae6fd',
                  restBottom: '#38bdf8',
                  bg: 'linear-gradient(180deg, #ffffff 0%, #f0f9ff 100%)',
                  shadow: '0 6px 16px rgba(14, 165, 233, 0.10)',
                  hoverShadow: '0 10px 24px rgba(14, 165, 233, 0.20)',
                  pillBg: 'linear-gradient(135deg, #0ea5e9, #6366f1)',
                  thumbBorder: '#bae6fd'
                },
                next: {
                  borderColor: '#f5d0fe #f5d0fe #a855f7 #f5d0fe',
                  hoverBorder: '#c026d3',
                  hoverBottom: '#9333ea',
                  restBorder: '#f5d0fe',
                  restBottom: '#a855f7',
                  bg: 'linear-gradient(180deg, #ffffff 0%, #fdf4ff 100%)',
                  shadow: '0 6px 16px rgba(168, 85, 247, 0.12)',
                  hoverShadow: '0 10px 24px rgba(168, 85, 247, 0.22)',
                  pillBg: 'linear-gradient(135deg, #ec4899, #8b5cf6)',
                  thumbBorder: '#f5d0fe'
                }
              };

              return [
                { type: 'prev', label: '◀ 前のアンケート', data: adjacentSurveys.prev },
                { type: 'next', label: '次のアンケート ▶', data: adjacentSurveys.next }
              ].filter(nav => nav.data).map(nav => {
                const s = nav.data;
                const st = NAV_STYLES[nav.type];
                let thumb = null;
                if (s.image_url) {
                  const parts = s.image_url.split(',')[0].trim();
                  if (parts.startsWith('yt:')) thumb = `https://img.youtube.com/vi/${parts.substring(3)}/mqdefault.jpg`;
                  else if (parts.startsWith('nico:')) thumb = '/nico_fallback.jpg';
                  else thumb = parts;
                }

                return (
                  <div key={s.id} onClick={() => navigateTo('details', s)} style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    overflow: 'hidden',
                    background: st.bg,
                    padding: '15px 16px',
                    borderRadius: '20px',
                    borderWidth: '2px 2px 5px 2px',
                    borderStyle: 'solid',
                    borderColor: st.borderColor,
                    cursor: 'pointer',
                    transition: 'all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                    boxShadow: st.shadow,
                    flexDirection: nav.type === 'prev' ? 'row' : 'row-reverse',
                    textAlign: nav.type === 'prev' ? 'left' : 'right'
                  }} onMouseOver={e => {
                    e.currentTarget.style.borderColor = st.hoverBorder;
                    e.currentTarget.style.borderBottomColor = st.hoverBottom;
                    e.currentTarget.style.transform = 'translateY(-3px)';
                    e.currentTarget.style.boxShadow = st.hoverShadow;
                  }} onMouseOut={e => {
                    e.currentTarget.style.borderColor = st.restBorder;
                    e.currentTarget.style.borderBottomColor = st.restBottom;
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = st.shadow;
                  }}>
                    <div style={{
                      position: 'relative',
                      width: '80px',
                      height: '80px',
                      flexShrink: 0,
                      borderRadius: '14px',
                      overflow: 'hidden',
                      background: '#f8fafc',
                      border: `2px solid ${st.thumbBorder}`,
                      boxShadow: '0 3px 8px rgba(15, 23, 42, 0.08)'
                    }}>
                      {!thumb || brokenImages.has(s.id) ? (
                        <CategoryEyecatch category={s.category} />
                      ) : (
                        <img
                          src={thumb}
                          alt={s.title}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                            setBrokenImages(prev => new Set([...prev, s.id]));
                          }}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      )}
                    </div>
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', alignItems: nav.type === 'prev' ? 'flex-start' : 'flex-end' }}>
                      <span style={{
                        display: 'inline-block',
                        background: st.pillBg,
                        color: '#ffffff',
                        fontSize: '0.74rem',
                        fontWeight: '900',
                        padding: '3px 10px',
                        borderRadius: '999px',
                        marginBottom: '6px',
                        letterSpacing: '0.03em',
                        whiteSpace: 'nowrap',
                        boxShadow: '0 2px 6px rgba(15, 23, 42, 0.12)'
                      }}>
                        {nav.label}
                      </span>
                      <div style={{ fontWeight: '800', color: '#1e293b', fontSize: '0.96rem', lineHeight: '1.42', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', width: '100%' }}>
                        {s.title}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: '700', marginTop: '6px' }}>
                        📂 {s.category || 'アンケート'} ・ 🗳️ {s.total_votes || 0}票
                      </div>
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        </div>
      )}

      {/* 🐰 回遊率アップの要！次のおすすめ記事エリア */}
      {recommendedSurveys && recommendedSurveys.length > 0 && (
        <div style={{ marginTop: '50px' }}>
          <RecommendedSection surveys={recommendedSurveys.filter(s => s.id !== currentSurvey.id).slice(0, 6)} navigateTo={navigateTo} layout="grid" />
        </div>
      )}

      <div style={{ textAlign: 'center', marginTop: '44px' }}>
        <button
          type="button"
          className="back-to-list-link-btn"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); navigateTo('list', null, { restoreScroll: true }); }}
          style={{
            background: 'linear-gradient(180deg, #ffffff 0%, #faf5ff 100%)',
            borderWidth: '2px 2px 5px 2px',
            borderStyle: 'solid',
            borderColor: '#c4b5fd #c4b5fd #8b5cf6 #c4b5fd',
            color: '#5b21b6',
            padding: '13px 32px',
            borderRadius: '999px',
            fontWeight: '900',
            fontSize: '1.05rem',
            cursor: 'pointer',
            transition: 'all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
            boxShadow: '0 6px 18px rgba(124, 58, 237, 0.14)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '10px'
          }}
          onMouseOver={e => {
            e.currentTarget.style.background = 'linear-gradient(180deg, #faf5ff 0%, #ede9fe 100%)';
            e.currentTarget.style.borderColor = '#7c3aed';
            e.currentTarget.style.borderBottomColor = '#6d28d9';
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = '0 10px 22px rgba(124, 58, 237, 0.22)';
          }}
          onMouseOut={e => {
            e.currentTarget.style.background = 'linear-gradient(180deg, #ffffff 0%, #faf5ff 100%)';
            e.currentTarget.style.borderColor = '#c4b5fd';
            e.currentTarget.style.borderBottomColor = '#8b5cf6';
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = '0 6px 18px rgba(124, 58, 237, 0.14)';
          }}
        >
          <img
            src="/favicon-144x144.png"
            alt="らびたん"
            style={{ width: '28px', height: '28px', borderRadius: '50%', border: '2px solid #f472b6', objectFit: 'cover' }}
          />
          <span>← アンケート一覧（広場）に戻る</span>
        </button>
      </div>

      {/* 🗳️⚡ スクロール追従の左下ボタンコーナー（TOPへボタンの上） */}
      <div
        className="floating-detail-stack"
        style={{
          position: 'fixed',
          bottom: '78px',
          left: '24px',
          zIndex: 90,
          pointerEvents: 'none',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-start',
          gap: '8px'
        }}
      >
        {/* 🗳️ すぐ投票する / ⚡ 要約を見る（入れ替わりピル） */}
        <button
          type="button"
          className={`floating-jump-pill ${floatingJumpMode !== 'none' ? 'is-visible' : ''}`}
          onClick={() => {
            if (floatingJumpMode === 'summary') {
              const summaryTarget = document.getElementById('survey-summary-section');
              if (summaryTarget) summaryTarget.scrollIntoView({ behavior: 'smooth', block: 'start' });
            } else {
              const target = document.getElementById('survey-vote-section') || document.getElementById('survey-options-anchor');
              if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }}
          style={{
            pointerEvents: floatingJumpMode !== 'none' ? 'auto' : 'none',
            background: floatingJumpMode === 'summary' ? 'rgba(255, 251, 235, 0.92)' : 'rgba(250, 245, 255, 0.90)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            color: floatingJumpMode === 'summary' ? '#b45309' : '#6d28d9',
            border: floatingJumpMode === 'summary'
              ? '1.5px solid rgba(251, 191, 36, 0.85)'
              : '1.5px solid rgba(192, 132, 252, 0.85)',
            padding: '6px 13px',
            borderRadius: '999px',
            fontSize: '0.78rem',
            fontWeight: '800',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            boxShadow: floatingJumpMode === 'summary'
              ? '0 4px 14px rgba(245, 158, 11, 0.16)'
              : '0 4px 14px rgba(139, 92, 246, 0.16)',
            opacity: floatingJumpMode !== 'none' ? 1 : 0,
            transform: floatingJumpMode !== 'none' ? 'translateY(0)' : 'translateY(10px)',
            transition: 'opacity 0.25s ease, transform 0.25s ease, background 0.18s ease, box-shadow 0.18s ease',
            whiteSpace: 'nowrap'
          }}
          onMouseOver={e => {
            e.currentTarget.style.background = floatingJumpMode === 'summary' ? 'rgba(254, 243, 199, 0.98)' : 'rgba(243, 232, 255, 0.98)';
            e.currentTarget.style.boxShadow = floatingJumpMode === 'summary'
              ? '0 6px 18px rgba(245, 158, 11, 0.24)'
              : '0 6px 18px rgba(168, 85, 247, 0.24)';
          }}
          onMouseOut={e => {
            e.currentTarget.style.background = floatingJumpMode === 'summary' ? 'rgba(255, 251, 235, 0.92)' : 'rgba(250, 245, 255, 0.90)';
            e.currentTarget.style.boxShadow = floatingJumpMode === 'summary'
              ? '0 4px 14px rgba(245, 158, 11, 0.16)'
              : '0 4px 14px rgba(139, 92, 246, 0.16)';
          }}
        >
          <span
            style={{
              width: '7px',
              height: '7px',
              borderRadius: '50%',
              background: floatingJumpMode === 'summary' ? '#f59e0b' : '#ec4899',
              boxShadow: floatingJumpMode === 'summary'
                ? '0 0 0 0 rgba(245, 158, 11, 0.55)'
                : '0 0 0 0 rgba(236, 72, 153, 0.55)',
              animation: floatingJumpMode === 'summary' ? 'liveSummaryPulse 2s infinite' : 'liveVotePulse 2s infinite',
              flexShrink: 0
            }}
          />
          <span>
            {floatingJumpMode === 'summary'
              ? '⚡ 要約を見る ↑'
              : (votedOption || isTimeUp ? '📊 投票結果を見る ↓' : '🗳️ すぐ投票する ↓')}
          </span>
        </button>

        {/* 💻 PC専用：前の記事・次の記事ピル（スマホでは非表示にして記事を邪魔しない） */}
        {(adjacentSurveys.prev || adjacentSurveys.next) && (
          <div
            className="floating-pc-nav"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              opacity: showFloatingPresence ? 1 : 0,
              transform: showFloatingPresence ? 'translateY(0)' : 'translateY(10px)',
              transition: 'opacity 0.25s ease, transform 0.25s ease',
              pointerEvents: showFloatingPresence ? 'auto' : 'none'
            }}
          >
            {adjacentSurveys.prev && (
              <button
                type="button"
                title={adjacentSurveys.prev.title}
                onClick={() => navigateTo('details', adjacentSurveys.prev)}
                style={{
                  background: 'rgba(240, 249, 255, 0.90)',
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                  color: '#0369a1',
                  border: '1.5px solid rgba(125, 211, 252, 0.85)',
                  padding: '6px 12px',
                  borderRadius: '999px',
                  fontSize: '0.76rem',
                  fontWeight: '800',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(14, 165, 233, 0.14)',
                  transition: 'background 0.18s ease, box-shadow 0.18s ease',
                  whiteSpace: 'nowrap'
                }}
                onMouseOver={e => {
                  e.currentTarget.style.background = 'rgba(224, 242, 254, 0.98)';
                  e.currentTarget.style.boxShadow = '0 6px 18px rgba(14, 165, 233, 0.22)';
                }}
                onMouseOut={e => {
                  e.currentTarget.style.background = 'rgba(240, 249, 255, 0.90)';
                  e.currentTarget.style.boxShadow = '0 4px 14px rgba(14, 165, 233, 0.14)';
                }}
              >
                ◀ 前の記事
              </button>
            )}
            {adjacentSurveys.next && (
              <button
                type="button"
                title={adjacentSurveys.next.title}
                onClick={() => navigateTo('details', adjacentSurveys.next)}
                style={{
                  background: 'rgba(240, 249, 255, 0.90)',
                  backdropFilter: 'blur(8px)',
                  WebkitBackdropFilter: 'blur(8px)',
                  color: '#0369a1',
                  border: '1.5px solid rgba(125, 211, 252, 0.85)',
                  padding: '6px 12px',
                  borderRadius: '999px',
                  fontSize: '0.76rem',
                  fontWeight: '800',
                  cursor: 'pointer',
                  boxShadow: '0 4px 14px rgba(14, 165, 233, 0.14)',
                  transition: 'background 0.18s ease, box-shadow 0.18s ease',
                  whiteSpace: 'nowrap'
                }}
                onMouseOver={e => {
                  e.currentTarget.style.background = 'rgba(224, 242, 254, 0.98)';
                  e.currentTarget.style.boxShadow = '0 6px 18px rgba(14, 165, 233, 0.22)';
                }}
                onMouseOut={e => {
                  e.currentTarget.style.background = 'rgba(240, 249, 255, 0.90)';
                  e.currentTarget.style.boxShadow = '0 4px 14px rgba(14, 165, 233, 0.14)';
                }}
              >
                次の記事 ▶
              </button>
            )}
          </div>
        )}
      </div>

      {/* 👀 リアルタイム視聴人数ピル（右下・表示専用コーナー） */}
      <div
        aria-live="polite"
        className={`floating-presence-pill ${showFloatingPresence ? 'is-visible' : ''}`}
        style={{
          position: 'fixed',
          bottom: '18px',
          right: '16px',
          zIndex: 90,
          pointerEvents: 'none',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: '6px 12px',
          borderRadius: '999px',
          background: 'rgba(236, 253, 245, 0.88)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          border: '1.5px solid rgba(110, 231, 183, 0.85)',
          color: '#047857',
          fontSize: '0.78rem',
          fontWeight: '800',
          boxShadow: '0 4px 14px rgba(16, 185, 129, 0.14)',
          opacity: showFloatingPresence ? 0.92 : 0,
          transform: showFloatingPresence ? 'translateY(0)' : 'translateY(10px)',
          transition: 'opacity 0.25s ease, transform 0.25s ease',
          whiteSpace: 'nowrap'
        }}
      >
        <span
          style={{
            width: '7px',
            height: '7px',
            borderRadius: '50%',
            background: '#10b981',
            boxShadow: '0 0 0 0 rgba(16, 185, 129, 0.55)',
            animation: 'livePresencePulse 2s infinite',
            flexShrink: 0
          }}
        />
        <span>👀 {surveyOnlineCount}人チェック中</span>
      </div>
      <style>{`
        @keyframes livePresencePulse {
          0% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.55); opacity: 1; }
          70% { box-shadow: 0 0 0 6px rgba(16, 185, 129, 0); opacity: 0.85; }
          100% { box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); opacity: 1; }
        }
        @keyframes liveVotePulse {
          0% { box-shadow: 0 0 0 0 rgba(236, 72, 153, 0.55); opacity: 1; }
          70% { box-shadow: 0 0 0 6px rgba(236, 72, 153, 0); opacity: 0.85; }
          100% { box-shadow: 0 0 0 0 rgba(236, 72, 153, 0); opacity: 1; }
        }
        @keyframes liveSummaryPulse {
          0% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.55); opacity: 1; }
          70% { box-shadow: 0 0 0 6px rgba(245, 158, 11, 0); opacity: 0.85; }
          100% { box-shadow: 0 0 0 0 rgba(245, 158, 11, 0); opacity: 1; }
        }
        @media (max-width: 768px) {
          .floating-detail-stack,
          .floating-presence-pill,
          .watermark-logo {
            display: none !important;
          }
        }
      `}</style>

    </div>
  );
};

export default SurveyDetailView;