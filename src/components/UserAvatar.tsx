import { useState } from 'react';
import { getInitials } from '../lib/socialLogic';

interface UserAvatarProps {
  name: string;
  avatarUrl: string | null;
  size?: 'xs' | 'sm' | 'md';
}

const SIZE_CLASSES: Record<NonNullable<UserAvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-7 w-7 text-[11px]',
  md: 'h-9 w-9 text-xs',
};

export function UserAvatar({
  name,
  avatarUrl,
  size = 'sm',
}: UserAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const sizeClass = SIZE_CLASSES[size];

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} shrink-0 rounded-full border border-slate-200 object-cover bg-slate-100 dark:border-slate-700 dark:bg-slate-800`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-full border border-emerald-200 bg-emerald-100 font-bold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/70 dark:text-emerald-300`}
    >
      {getInitials(name)}
    </span>
  );
}
