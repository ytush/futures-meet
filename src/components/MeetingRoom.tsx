import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  DISPLAY_NAME_STORAGE_KEY,
  JitsiExternalApiInstance,
  USE_JITSI_IFRAME_EMBED,
  loadJitsiScript
} from '../lib/jitsi';

type MeetingStatus = 'loading-script' | 'loading-room' | 'ready' | 'error';

function safeDecode(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function MeetingRoom() {
  const navigate = useNavigate();
  const { roomName: encodedRoomName } = useParams<{ roomName: string }>();
  const [searchParams] = useSearchParams();

  const rawName = searchParams.get('name') ?? '';
  const queryDisplayName = safeDecode(rawName).trim();
  const isHostSession = searchParams.get('host') === '1';
  const savedDisplayName =
    typeof window === 'undefined' ? '' : (localStorage.getItem(DISPLAY_NAME_STORAGE_KEY) ?? '').trim();
  const displayName = isHostSession ? queryDisplayName || savedDisplayName : queryDisplayName;
  const roomName = safeDecode(encodedRoomName ?? '').trim();
  const [nameInput, setNameInput] = useState(
    () => (localStorage.getItem(DISPLAY_NAME_STORAGE_KEY) ?? '').trim()
  );
  const [nameError, setNameError] = useState<string | null>(null);
  const effectiveDisplayName = displayName || nameInput.trim();

  const [status, setStatus] = useState<MeetingStatus>('loading-script');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const hostRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<JitsiExternalApiInstance | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const appShareUrl = useMemo(() => {
    const url = new URL(window.location.href);
    url.searchParams.set('name', displayName);
    url.searchParams.delete('host');
    return url.toString();
  }, [displayName]);

  const guestEntryUrl = useMemo(() => {
    const url = new URL(window.location.href);
    url.pathname = `/room/${encodeURIComponent(roomName)}`;
    url.search = '';
    url.hash = '';
    return url.toString();
  }, [roomName]);

  const hostMeetingUrl = useMemo(() => {
    const hostHash = new URLSearchParams({
      'config.prejoinPageEnabled': 'false',
      'config.prejoinConfig.enabled': 'false',
      'config.startWithAudioMuted': 'true',
      'config.startWithVideoMuted': 'true',
      'config.requireDisplayName': 'false',
      'config.minParticipants': '1',
      'config.disableDeepLinking': 'true',
      'config.doNotFlipLocalVideo': 'true',
      'config.disableLocalVideoFlip': 'true',
      'userInfo.displayName': JSON.stringify(effectiveDisplayName)
    });

    return `https://meet.jit.si/${encodeURIComponent(roomName)}#${hostHash.toString()}`;
  }, [effectiveDisplayName, roomName]);

  const guestMeetingUrl = useMemo(() => {
    const guestHash = new URLSearchParams({
      'config.prejoinPageEnabled': 'false',
      'config.prejoinConfig.enabled': 'false',
      'config.startWithAudioMuted': 'true',
      'config.startWithVideoMuted': 'true',
      'config.requireDisplayName': 'false',
      'config.disableDeepLinking': 'true',
      'config.doNotFlipLocalVideo': 'true',
      'config.disableLocalVideoFlip': 'true',
      'userInfo.displayName': JSON.stringify(effectiveDisplayName),
      'config.disableInviteFunctions': 'true',
      'config.disableRemoteMute': 'true',
      'config.securityUi.hideLobbyButton': 'true',
      'config.remoteVideoMenu.disableKick': 'true',
      'config.remoteVideoMenu.disableGrantModerator': 'true',
      'config.participantsPane.hideMuteAllButton': 'true',
      'config.participantsPane.hideMoreActionsButton': 'true',
      'config.breakoutRooms.hideMuteAllButton': 'true',
      'config.breakoutRooms.hideJoinRoomButton': 'true',
      'config.participantMenuButtonsWithNotifyClick': JSON.stringify([
        { key: 'allow-video', preventExecution: true },
        { key: 'ask-unmute', preventExecution: true },
        { key: 'grant-moderator', preventExecution: true },
        { key: 'mute-others', preventExecution: true },
        { key: 'mute-others-video', preventExecution: true },
        { key: 'mute-video', preventExecution: true },
        { key: 'send-participant-to-room', preventExecution: true }
      ]),
      'config.toolbarButtons': JSON.stringify([
        'microphone',
        'camera',
        'chat',
        'tileview',
        'raisehand',
        'hangup',
        'fullscreen'
      ])
    });

    return `https://meet.jit.si/${encodeURIComponent(roomName)}#${guestHash.toString()}`;
  }, [effectiveDisplayName, roomName]);

  const activeMeetingUrl = isHostSession ? hostMeetingUrl : guestMeetingUrl;

  useEffect(() => {
    if (!roomName) {
      navigate('/', {
        replace: true,
        state: { message: 'Meeting room is invalid.' }
      });
      return;
    }

    if (!queryDisplayName && displayName) {
      navigate(`/room/${encodeURIComponent(roomName)}?name=${encodeURIComponent(displayName)}${isHostSession ? '&host=1' : ''}`, {
        replace: true
      });
      return;
    }

    if (!displayName) {
      return;
    }

    if (!USE_JITSI_IFRAME_EMBED) {
      localStorage.setItem(DISPLAY_NAME_STORAGE_KEY, displayName);
      if (!isHostSession) {
        window.location.assign(guestMeetingUrl);
        return;
      }
      setStatus('ready');
      return;
    }

    localStorage.setItem(DISPLAY_NAME_STORAGE_KEY, displayName);

    let cancelled = false;

    const setupMeeting = async () => {
      try {
        setStatus('loading-script');
        await loadJitsiScript();

        if (cancelled) {
          return;
        }

        const parentNode = hostRef.current;
        const JitsiApi = window.JitsiMeetExternalAPI;

        if (!parentNode || !JitsiApi) {
          throw new Error('Meeting container failed to initialize.');
        }

        parentNode.innerHTML = '';
        setStatus('loading-room');

        apiRef.current = new JitsiApi('meet.jit.si', {
          roomName,
          parentNode,
          width: '100%',
          height: '100%',
          userInfo: { displayName },
          configOverwrite: {
            startWithAudioMuted: true,
            startWithVideoMuted: true,
            prejoinPageEnabled: false,
            prejoinConfig: {
              enabled: false,
              hideDisplayName: true
            },
            requireDisplayName: false,
            minParticipants: 1,
            disableDeepLinking: true
          },
          interfaceConfigOverwrite: {
            APP_NAME: 'Futures Room',
            SHOW_JITSI_WATERMARK: false,
            SHOW_WATERMARK_FOR_GUESTS: false
          }
        });

        setStatus('ready');
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Something went wrong while loading the meeting.'
          );
          setStatus('error');
        }
      }
    };

    setupMeeting();

    return () => {
      cancelled = true;
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
      if (apiRef.current) {
        apiRef.current.dispose();
        apiRef.current = null;
      }
    };
  }, [activeMeetingUrl, displayName, guestMeetingUrl, isHostSession, navigate, queryDisplayName, roomName]);

  const copyInviteLink = async () => {
    const inviteUrl = USE_JITSI_IFRAME_EMBED ? appShareUrl : guestEntryUrl;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(inviteUrl);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = inviteUrl;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        const success = document.execCommand('copy');
        document.body.removeChild(textArea);
        if (!success) {
          throw new Error('Copy command failed.');
        }
      }

      setCopied(true);
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
      window.prompt('Copy this meeting link:', inviteUrl);
    }
  };

  const leaveMeeting = () => {
    navigate('/', { replace: true });
  };

  const joinFromLink = () => {
    const nextName = nameInput.trim();
    if (!nextName) {
      setNameError('Please enter your display name to join.');
      return;
    }

    setNameError(null);
    localStorage.setItem(DISPLAY_NAME_STORAGE_KEY, nextName);
    navigate(`/room/${encodeURIComponent(roomName)}?name=${encodeURIComponent(nextName)}`, { replace: true });
  };

  return (
    <main className="relative flex h-[100dvh] flex-col overflow-hidden bg-base-950 text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_90%_12%,rgba(43,127,255,0.3),transparent_30%),radial-gradient(circle_at_10%_100%,rgba(67,216,255,0.18),transparent_40%),linear-gradient(180deg,#05080f_0%,#070d1b_100%)]" />

      <header className="relative z-20 border-b border-white/15 bg-black/55 px-3 py-2 backdrop-blur-md sm:px-5">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2">
          <div className="min-w-0 flex flex-1 items-center gap-2.5">
            <img
              src="/brand-icon.png"
              alt="Futures logo"
              className="h-8 w-8 shrink-0 rounded-full border border-white/20 object-cover"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-wide text-white">Futures Room</p>
              <p className="truncate text-xs text-slate-300">Room: {roomName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={copyInviteLink}
              className="h-11 shrink-0 rounded-lg border border-white/20 bg-white/10 px-3 text-sm font-medium text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan/70"
            >
              {copied ? 'Copied' : 'Copy Guest Invite'}
            </button>
            {!USE_JITSI_IFRAME_EMBED && (
              <a
                href={hostMeetingUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 shrink-0 items-center rounded-lg border border-white/20 bg-white/10 px-3 text-sm font-medium text-white transition hover:bg-white/15"
              >
                Open Host Meeting
              </a>
            )}
            <button
              onClick={leaveMeeting}
              className="h-11 shrink-0 rounded-lg bg-rose-600 px-3 text-sm font-semibold text-white transition hover:bg-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/80"
            >
              Leave
            </button>
          </div>
        </div>
      </header>

      <section className="relative z-10 min-h-0 flex-1 w-full">
        {!displayName && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-base-950/95 p-4">
            <div className="w-full max-w-sm rounded-panel border border-white/15 bg-white/10 p-5 shadow-glow backdrop-blur-xl">
              <div className="mb-4 flex items-center gap-3">
                <img
                  src="/brand-icon.png"
                  alt="Futures logo"
                  className="h-10 w-10 rounded-full border border-white/20 object-cover"
                />
                <div>
                  <p className="text-base font-semibold text-white">Join Futures Room</p>
                  <p className="truncate text-xs text-slate-300">Room: {roomName}</p>
                </div>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-200">Display name</span>
                <input
                  value={nameInput}
                  onChange={(event) => setNameInput(event.target.value)}
                  className="h-12 w-full rounded-xl border border-white/15 bg-slate-950/75 px-4 text-base text-slate-100 outline-none transition focus:border-electric-cyan focus:ring-2 focus:ring-electric-cyan/30"
                  placeholder="Enter your name"
                  autoComplete="name"
                />
              </label>

              {nameError ? (
                <p role="alert" className="mt-3 rounded-lg border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-sm text-rose-100">
                  {nameError}
                </p>
              ) : null}

              <button
                type="button"
                onClick={joinFromLink}
                className="mt-4 h-12 w-full rounded-xl bg-gradient-to-r from-electric-blue via-blue-500 to-electric-cyan px-4 text-base font-semibold text-white shadow-lg shadow-blue-900/50 transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-electric-cyan/60"
              >
                Join Meeting
              </button>
            </div>
          </div>
        )}

        {(status === 'loading-script' || status === 'loading-room') && USE_JITSI_IFRAME_EMBED && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-base-950/85 px-6 text-center">
            <div>
              <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-2 border-white/30 border-t-electric-cyan" />
              <p className="text-sm text-slate-200">
                {status === 'loading-script' ? 'Loading secure meeting engine...' : 'Joining room...'}
              </p>
            </div>
          </div>
        )}

        {status === 'error' && USE_JITSI_IFRAME_EMBED && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-base-950/95 p-6">
            <div className="w-full max-w-md rounded-panel border border-rose-400/30 bg-rose-950/35 p-5 text-center">
              <h2 className="text-base font-semibold text-rose-100">Meeting failed to load</h2>
              <p className="mt-2 text-sm text-rose-100/90">{errorMessage ?? 'Unable to load Jitsi iframe.'}</p>
              <a
                href={`https://meet.jit.si/${encodeURIComponent(roomName)}`}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex h-11 items-center justify-center rounded-lg border border-white/20 bg-white/10 px-4 text-sm font-semibold text-white"
              >
                Open Direct Jitsi Room
              </a>
            </div>
          </div>
        )}

        {USE_JITSI_IFRAME_EMBED ? (
          <div ref={hostRef} className="h-full w-full" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-base-950/80 p-6 text-center">
            <div className="max-w-md rounded-panel border border-white/15 bg-white/10 p-5">
              <p className="text-sm text-slate-100">Host control mode is active.</p>
              <p className="mt-2 text-xs text-slate-300">
                Use <span className="font-semibold text-white">Open Host Meeting</span> for yourself and{' '}
                <span className="font-semibold text-white">Copy Guest Invite</span> for participants.
              </p>
              <a
                href={activeMeetingUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex h-11 items-center justify-center rounded-lg border border-white/20 bg-white/10 px-4 text-sm font-semibold text-white"
              >
                Open Meeting Link
              </a>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

export default MeetingRoom;
