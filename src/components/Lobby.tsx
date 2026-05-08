import { FormEvent, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DISPLAY_NAME_STORAGE_KEY } from '../lib/jitsi';

const ROOM_PREFIX = 'futures-team-room';

function buildRoomName() {
  const now = new Date();
  const timestamp = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(
    now.getUTCDate()
  ).padStart(2, '0')}${String(now.getUTCHours()).padStart(2, '0')}${String(now.getUTCMinutes()).padStart(2, '0')}`;
  const random = Math.random().toString(36).slice(2, 6);
  return `${ROOM_PREFIX}-${timestamp}-${random}`.toLowerCase();
}

function Lobby() {
  const navigate = useNavigate();

  const savedName = useMemo(() => {
    if (typeof window === 'undefined') {
      return '';
    }
    return localStorage.getItem(DISPLAY_NAME_STORAGE_KEY) ?? '';
  }, []);

  const [displayName, setDisplayName] = useState(savedName);
  const [error, setError] = useState<string | null>(null);

  const handleCreateMeeting = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalizedName = displayName.trim();
    if (!normalizedName) {
      setError('Please enter your display name to create the meeting.');
      return;
    }

    localStorage.setItem(DISPLAY_NAME_STORAGE_KEY, normalizedName);
    setError(null);

    const roomName = buildRoomName();
    navigate(`/room/${encodeURIComponent(roomName)}?name=${encodeURIComponent(normalizedName)}&host=1`);
  };

  return (
    <main className="relative min-h-[100dvh] overflow-x-hidden bg-base-950 text-slate-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(43,127,255,0.35),transparent_38%),radial-gradient(circle_at_82%_16%,rgba(67,216,255,0.22),transparent_40%),radial-gradient(circle_at_50%_105%,rgba(242,210,27,0.15),transparent_45%),linear-gradient(180deg,#060913_0%,#080f1f_55%,#060913_100%)]" />

      <section className="relative mx-auto flex min-h-[100dvh] w-full max-w-md flex-col justify-center px-4 py-8 sm:px-6 md:max-w-5xl md:py-12">
        <div className="grid items-center gap-8 md:grid-cols-[1fr_1.15fr]">
          <div className="hidden md:block">
            <img
              src="/brand.png"
              alt="@futures brand"
              className="w-full max-w-xl rounded-[2rem] border border-white/10 bg-black/10 p-3 shadow-glass"
            />
          </div>

          <div className="rounded-panel border border-white/15 bg-white/10 p-5 shadow-glow backdrop-blur-xl sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <img
                src="/brand-icon.png"
                alt="Futures icon"
                className="h-12 w-12 rounded-full border border-white/20 object-cover"
              />
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Futures Room</h1>
                <p className="text-xs text-slate-300 sm:text-sm">
                  Private creator meetings for the @futures team
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateMeeting} className="space-y-4" noValidate>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-200">Your display name</span>
                <input
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="Enter your name"
                  className="h-12 w-full rounded-xl border border-white/15 bg-slate-950/75 px-4 text-base text-slate-100 outline-none transition focus:border-electric-cyan focus:ring-2 focus:ring-electric-cyan/30"
                  autoComplete="name"
                />
              </label>

              {error ? (
                <p role="alert" className="rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-sm text-rose-100">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                className="h-12 w-full rounded-xl bg-gradient-to-r from-electric-blue via-blue-500 to-electric-cyan px-4 text-base font-semibold text-white shadow-lg shadow-blue-900/50 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan/60"
              >
                Create Meeting
              </button>
            </form>

            <div className="mt-4 space-y-2 text-xs text-slate-300">
              <p>Only the host creates the room. Teammates join via your invite link.</p>
              <p>Best for 5–20 people. No signup required.</p>
              <div className="flex flex-wrap gap-2">
                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1">Encrypted transport</span>
                <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1">No account needed</span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Lobby;
