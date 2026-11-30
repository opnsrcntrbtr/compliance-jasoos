// The "Ask the guide" box. Loaded only when the on-device model is ready, so it stays out of the first download.
import { maybeAndroid } from '../audio/speech';
import { AI_NOTE, NanoGuide, type GuideReply } from '../ai/guide-nano';
import { GUIDE_NAME, type CaseSnapshot, type GuideScreen } from '../learning/guide';
import { h } from './dom';

export interface AskContext {
  screen: GuideScreen;
  snapshot: () => CaseSnapshot | null;
  /** Kept by the caller so one model session lasts as long as the guide does. */
  session: { current: NanoGuide | null };
  show: (reply: GuideReply, note: string | null) => void;
}

/** Adds the box to `host`. Returns a function that stops any question still running. */
export function mountAsk(host: HTMLElement, ctx: AskContext): () => void {
  const ua = navigator as Navigator & { userAgentData?: { platform?: string; mobile?: boolean } };
  // The model is a desktop Chrome feature.
  if (ua.userAgentData?.mobile || maybeAndroid({ userAgent: ua.userAgent, uaPlatform: ua.userAgentData?.platform, maxTouchPoints: ua.maxTouchPoints })) return () => {};
  let live = true;
  const input = h('input', { type: 'text', id: 'guide-q', maxlength: 200, autocomplete: 'off' });
  const send = h('button', { class: 'btn small', type: 'submit' }, 'Ask');
  const wait = h('p', { class: 'guide-thinking', hidden: true }, 'Thinking…');
  const form = h('form', { class: 'guide-ask' },
    h('label', { for: 'guide-q' }, `Ask ${GUIDE_NAME} about how to play (AI, on this device)`),
    h('div', { class: 'guide-ask-row' }, input, send), wait);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q || send.disabled) return;
    send.disabled = true; wait.hidden = false;
    ctx.session.current ??= new NanoGuide(ctx.screen);
    const reply = await ctx.session.current.ask(q, ctx.snapshot());
    if (live) ctx.show(reply, reply.ai ? AI_NOTE : null); // a late answer is dropped if the bubble has moved on
  });
  // Clicking into the box shows a question is coming: start the model while it is typed.
  input.addEventListener('focus', () => { (ctx.session.current ??= new NanoGuide(ctx.screen)).warm(); }, { once: true });
  host.append(form);
  return () => { live = false; ctx.session.current?.cancel(); };
}
