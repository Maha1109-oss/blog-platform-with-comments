import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { HANDLE_PATTERN, LIMITS, type UserProfile } from '../../shared/types.ts';

interface ProfileModalProps {
  open: boolean;
  profile: UserProfile | null;
  onSave: (data: { displayName: string; handle: string; bio: string; photoURL: string }) => Promise<void>;
  onClose: () => void;
}

export function ProfileModal({ open, profile, onSave, onClose }: ProfileModalProps) {
  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [bio, setBio] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (profile && open) {
      setDisplayName(profile.displayName);
      setHandle(profile.handle);
      setBio(profile.bio);
      setError('');
    }
  }, [profile, open]);

  if (!open || !profile) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const cleanName = displayName.trim();
    const cleanHandle = handle.trim().toLowerCase();
    const cleanBio = bio.trim();

    if (cleanName.length < LIMITS.DISPLAY_NAME_MIN || cleanName.length > LIMITS.DISPLAY_NAME_MAX) {
      setError(`Display name must be between 1 and ${LIMITS.DISPLAY_NAME_MAX} characters.`);
      return;
    }
    if (!HANDLE_PATTERN.test(cleanHandle) || cleanHandle.length < LIMITS.HANDLE_MIN) {
      setError('Handle must be 2–32 characters using lowercase letters, numbers, or underscores.');
      return;
    }
    if (cleanBio.length > LIMITS.BIO_MAX) {
      setError(`Biography must be under ${LIMITS.BIO_MAX} characters.`);
      return;
    }

    setSaving(true);
    try {
      await onSave({
        displayName: cleanName,
        handle: cleanHandle,
        bio: cleanBio,
        photoURL: profile?.photoURL || '',
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/40 px-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="bg-white border border-[#E4DDD2] max-w-lg w-full p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="profile-modal-title" className="font-serif text-2xl font-medium text-[#1C1917]">
              Author profile
            </h2>
            <p className="mt-1 text-sm text-[#5F5A52]">
              Your public byline appears alongside essays and reader comments.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="p-1.5 text-[#787166] hover:text-[#1C1917] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-[#1C1917] mb-1.5">
              Display name
            </label>
            <input
              id="prof-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={LIMITS.DISPLAY_NAME_MAX}
              required
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#CEC5B6] text-[#1C1917] focus:outline-none focus:border-[#1E3A8A]"
            />
          </div>

          <div>
            <label htmlFor="prof-handle" className="block text-sm font-medium text-[#1C1917] mb-1.5">
              Handle
            </label>
            <div className="flex items-center border border-[#CEC5B6] bg-[#FBF9F5] focus-within:border-[#1E3A8A]">
              <span className="pl-3.5 text-sm font-mono text-[#787166]">@</span>
              <input
                id="prof-handle"
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value.toLowerCase())}
                maxLength={LIMITS.HANDLE_MAX}
                required
                className="w-full px-2 py-2.5 text-sm font-mono bg-transparent text-[#1C1917] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="prof-bio" className="block text-sm font-medium text-[#1C1917]">
                Short biography
              </label>
              <span className="text-xs font-mono tabular-nums text-[#787166]">
                {bio.length}/{LIMITS.BIO_MAX}
              </span>
            </div>
            <textarea
              id="prof-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={LIMITS.BIO_MAX}
              placeholder="What do you write and think about?"
              className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#CEC5B6] text-[#1C1917] focus:outline-none focus:border-[#1E3A8A] resize-none"
            />
          </div>

          {profile.email && (
            <div className="pt-2 border-t border-[#E4DDD2] flex items-center justify-between text-xs text-[#787166]">
              <span>Private account email (only visible to you)</span>
              <span className="font-mono text-[#5F5A52]">{profile.email}</span>
            </div>
          )}

          {error && <p className="text-sm text-[#7F1D1D]">{error}</p>}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#1C1917] border border-[#CEC5B6] hover:border-[#1C1917] transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172E6E] transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
