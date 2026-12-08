import { MessageSquare, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useSocial } from '../context/SocialContext';

interface PlanVoteButtonsProps {
  planId: string;
  planName?: string;
  size?: 'sm' | 'md';
  showCommentButton?: boolean;
  onOpenComments?: () => void;
}

export function PlanVoteButtons({
  planId,
  planName,
  size = 'sm',
  showCommentButton = false,
  onOpenComments,
}: PlanVoteButtonsProps) {
  const { getPlanStats, userVotes, toggleVote } = useSocial();
  const stats = getPlanStats(planId);
  const currentVote = userVotes[planId] ?? null;

  const isSmall = size === 'sm';
  const btnPadding = isSmall
    ? 'px-2 py-1.5 sm:py-1 text-[11px]'
    : 'px-3 py-1.5 text-xs';
  const iconClass = isSmall ? 'h-3 w-3' : 'h-3.5 w-3.5';
  const labelPrefix = planName ? `${planName}: ` : '';

  return (
    <div
      className="inline-flex flex-wrap items-center gap-1.5"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        aria-pressed={currentVote === 1}
        aria-label={`${labelPrefix}Like plan (${stats.likes})`}
        onClick={(e) => {
          e.stopPropagation();
          void toggleVote(planId, 1);
        }}
        className={`inline-flex items-center gap-1 rounded-lg border font-semibold tabular-nums transition ${btnPadding} ${
          currentVote === 1
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
            : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-200 hover:bg-emerald-50/50 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/50 dark:hover:text-emerald-300'
        }`}
      >
        <ThumbsUp className={iconClass} />
        <span>{stats.likes}</span>
      </button>

      <button
        type="button"
        aria-pressed={currentVote === -1}
        aria-label={`${labelPrefix}Dislike plan (${stats.dislikes})`}
        onClick={(e) => {
          e.stopPropagation();
          void toggleVote(planId, -1);
        }}
        className={`inline-flex items-center gap-1 rounded-lg border font-semibold tabular-nums transition ${btnPadding} ${
          currentVote === -1
            ? 'border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
            : 'border-slate-200 bg-white text-slate-600 hover:border-rose-200 hover:bg-rose-50/50 hover:text-rose-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-rose-700 dark:hover:bg-rose-950/50 dark:hover:text-rose-300'
        }`}
      >
        <ThumbsDown className={iconClass} />
        <span>{stats.dislikes}</span>
      </button>

      {showCommentButton && onOpenComments && (
        <button
          type="button"
          aria-label={`${labelPrefix}View comments (${stats.commentsCount})`}
          onClick={(e) => {
            e.stopPropagation();
            onOpenComments();
          }}
          className={`inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white font-semibold tabular-nums text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-100 ${btnPadding}`}
        >
          <MessageSquare className={iconClass} />
          <span>{stats.commentsCount}</span>
        </button>
      )}
    </div>
  );
}
