import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Loader2,
  LogIn,
  MessageSquare,
  Pencil,
  Send,
  Trash2,
} from 'lucide-react';
import type { MedicalAidPlan, PlanYear } from '../types/medicalAid';
import type { PlanComment } from '../types/social';
import { useAuth } from '../context/AuthContext';
import { useSocial } from '../context/SocialContext';
import {
  createPlanComment,
  deletePlanComment,
  fetchPlanComments,
  updatePlanComment,
} from '../lib/socialApi';
import {
  MAX_COMMENT_LENGTH,
  formatRelativeTime,
  validateCommentBody,
} from '../lib/socialLogic';
import { PlanVoteButtons } from './PlanVoteButtons';
import { UserAvatar } from './UserAvatar';

interface PlanCommentsSectionProps {
  plan: MedicalAidPlan;
  planYear: PlanYear;
}

export function PlanCommentsSection({
  plan,
  planYear,
}: PlanCommentsSectionProps) {
  const { user, profile, isConfigured, openAuthModal } = useAuth();
  const { getPlanStats, adjustCommentCount, voteError } = useSocial();

  const [comments, setComments] = useState<PlanComment[]>([]);
  const [loading, setLoading] = useState<boolean>(isConfigured);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [draft, setDraft] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const stats = getPlanStats(plan.id);
  const totalVotes = stats.likes + stats.dislikes;
  const approvalPercent =
    totalVotes > 0 ? Math.round((stats.likes / totalVotes) * 100) : null;

  const loadComments = useCallback(async () => {
    if (!isConfigured) {
      setComments([]);
      setLoading(false);
      setLoadError(null);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const list = await fetchPlanComments(plan.id);
      setComments(list);
    } catch (err: unknown) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load comments.',
      );
    } finally {
      setLoading(false);
    }
  }, [isConfigured, plan.id]);

  useEffect(() => {
    setDraft('');
    setSubmitError(null);
    setEditingId(null);
    setEditDraft('');
    setEditError(null);
    setConfirmDeleteId(null);
    void loadComments();
  }, [loadComments]);

  const handleSubmitComment = async () => {
    if (!user) {
      openAuthModal(
        `Sign in to comment on ${plan.schemeName} ${plan.name}.`,
        plan.id,
      );
      return;
    }

    const validation = validateCommentBody(draft);
    if (!validation.valid) {
      setSubmitError(validation.error ?? 'Invalid comment.');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const created = await createPlanComment(
        plan.id,
        user.id,
        validation.trimmed,
        planYear,
      );
      setComments((prev) => [created, ...prev]);
      setDraft('');
      adjustCommentCount(plan.id, 1);
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error ? err.message : 'Failed to post comment.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEdit = (comment: PlanComment) => {
    setEditingId(comment.id);
    setEditDraft(comment.body);
    setEditError(null);
    setConfirmDeleteId(null);
  };

  const handleSaveEdit = async (commentId: string) => {
    if (!user) return;
    const validation = validateCommentBody(editDraft);
    if (!validation.valid) {
      setEditError(validation.error ?? 'Invalid comment.');
      return;
    }

    setSavingEdit(true);
    setEditError(null);
    try {
      const updated = await updatePlanComment(
        commentId,
        user.id,
        validation.trimmed,
      );
      setComments((prev) =>
        prev.map((item) => (item.id === commentId ? updated : item)),
      );
      setEditingId(null);
      setEditDraft('');
    } catch (err: unknown) {
      setEditError(
        err instanceof Error ? err.message : 'Failed to update comment.',
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (!user) return;
    setDeletingId(commentId);
    try {
      await deletePlanComment(commentId, user.id);
      setComments((prev) => prev.filter((item) => item.id !== commentId));
      setConfirmDeleteId(null);
      adjustCommentCount(plan.id, -1);
    } catch (err: unknown) {
      setLoadError(
        err instanceof Error ? err.message : 'Failed to delete comment.',
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="font-display text-sm font-extrabold text-slate-900 dark:text-slate-50">
            Community Feedback ({comments.length > 0 ? comments.length : stats.commentsCount})
          </h3>
        </div>
      </div>

      {/* Community Rating Card */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/50">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-50">
              Member Sentiment
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {totalVotes > 0
                ? `${approvalPercent}% positive across ${totalVotes} vote${totalVotes === 1 ? '' : 's'}`
                : 'No votes yet — be the first to rate this plan'}
            </div>
          </div>

          <PlanVoteButtons planId={plan.id} planName={plan.name} size="md" />
        </div>

        {totalVotes > 0 && approvalPercent !== null && (
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-rose-200 dark:bg-rose-900/70">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all"
              style={{ width: `${approvalPercent}%` }}
            />
          </div>
        )}

        {voteError && (
          <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-rose-700 dark:text-rose-400">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{voteError}</span>
          </div>
        )}
      </div>

      {/* Composer */}
      {!isConfigured ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 text-xs text-amber-950 dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-200">
          <p className="font-bold">Community database not connected</p>
          <p className="mt-1 leading-relaxed text-amber-900 dark:text-amber-200/90">
            Configure <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] dark:bg-amber-900/60 dark:text-amber-100">VITE_SUPABASE_URL</code> and{' '}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] dark:bg-amber-900/60 dark:text-amber-100">VITE_SUPABASE_ANON_KEY</code> in{' '}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px] dark:bg-amber-900/60 dark:text-amber-100">.env.local</code> to enable likes, dislikes, and comments.
          </p>
        </div>
      ) : user ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs dark:border-slate-800 dark:bg-slate-800/40">
          <div className="mb-2 flex items-center gap-2">
            <UserAvatar
              name={profile?.displayName ?? 'You'}
              avatarUrl={profile?.avatarUrl ?? null}
              size="xs"
            />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
              {profile?.displayName ?? 'Community Member'}
            </span>
            <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              {planYear}
            </span>
          </div>

          <textarea
            rows={3}
            maxLength={MAX_COMMENT_LENGTH}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (submitError) setSubmitError(null);
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                void handleSubmitComment();
              }
            }}
            placeholder={`Share your experience with ${plan.schemeName} ${plan.name} (claims, hospital network, day-to-day cover)...`}
            className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none sm:text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
          />

          {submitError && (
            <div className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-rose-700 dark:text-rose-400">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
              {draft.trim().length}/{MAX_COMMENT_LENGTH}
            </span>
            <button
              type="button"
              disabled={submitting || draft.trim().length === 0}
              onClick={() => void handleSubmitComment()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-emerald-500"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>{submitting ? 'Posting...' : 'Post Comment'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
          <div>
            <div className="text-xs font-bold text-slate-900 dark:text-slate-50">
              Have experience with {plan.name}?
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Sign in with Google or Facebook to share a comment or review.
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              openAuthModal(
                `Sign in to share your experience on ${plan.schemeName} ${plan.name}.`,
                plan.id,
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>Sign in to comment</span>
          </button>
        </div>
      )}

      {/* Comments List */}
      {isConfigured && (
        <div className="space-y-2.5">
          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-6 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-600 dark:text-emerald-400" />
              <span>Loading comments...</span>
            </div>
          ) : loadError ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200">
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void loadComments()}
                className="rounded-lg bg-rose-900 px-2.5 py-1 font-semibold text-white hover:bg-rose-800 dark:bg-rose-600 dark:hover:bg-rose-500"
              >
                Retry
              </button>
            </div>
          ) : comments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/30 dark:text-slate-400">
              No comments yet for {plan.schemeName} {plan.name}. Share how claims, network hospitals, or day-to-day benefits worked for you.
            </div>
          ) : (
            comments.map((comment) => {
              const isOwner = user?.id === comment.userId;
              const isEditing = editingId === comment.id;
              const isConfirmingDelete = confirmDeleteId === comment.id;
              const wasEdited =
                comment.updatedAt &&
                new Date(comment.updatedAt).getTime() -
                  new Date(comment.createdAt).getTime() >
                  2000;

              return (
                <div
                  key={comment.id}
                  className="rounded-xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <UserAvatar
                        name={comment.authorName}
                        avatarUrl={comment.authorAvatarUrl}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="truncate text-xs font-bold text-slate-900 dark:text-slate-50">
                            {comment.authorName}
                          </span>
                          {comment.planYear && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.2 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                              {comment.planYear}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 dark:text-slate-500">
                          {formatRelativeTime(comment.createdAt)}
                          {wasEdited ? ' · edited' : ''}
                        </div>
                      </div>
                    </div>

                    {isOwner && !isEditing && (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(comment)}
                          aria-label="Edit comment"
                          className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 sm:p-1 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={deletingId === comment.id}
                              onClick={() => void handleDeleteComment(comment.id)}
                              className="rounded-lg bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                            >
                              {deletingId === comment.id ? '...' : 'Delete'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(comment.id)}
                            aria-label="Delete comment"
                            className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 sm:p-1 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="mt-2.5 space-y-2">
                      <textarea
                        rows={3}
                        maxLength={MAX_COMMENT_LENGTH}
                        value={editDraft}
                        onChange={(e) => {
                          setEditDraft(e.target.value);
                          if (editError) setEditError(null);
                        }}
                        className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base leading-relaxed text-slate-900 focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20 focus:outline-none sm:text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:bg-slate-900"
                      />
                      {editError && (
                        <div className="text-[11px] font-medium text-rose-700 dark:text-rose-400">
                          {editError}
                        </div>
                      )}
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(null);
                            setEditError(null);
                          }}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={savingEdit}
                          onClick={() => void handleSaveEdit(comment.id)}
                          className="rounded-lg bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50 dark:hover:bg-emerald-500"
                        >
                          {savingEdit ? 'Saving...' : 'Save'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {comment.body}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
