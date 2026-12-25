// The simulator's settings (the owner, 2 Nov): the sound, the keys and how the gears change, and the rest. The same
// panel opens from the first screen and, while driving, from the settings button; the drive pauses while it is open.
import { useEffect, useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { X } from '@/components/ui/icons';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useLanguage } from '@/hooks/useLanguage';
import type { TranslationKey } from '@/lib/translations';
import { cn } from '@/lib/utils';
import { ACTIONS, type Action, bindable, type GearPref, keyLabel, type TouchPref, useDriver, useKeyNames, useKeys, useSettingsPanel } from '../input';
import type { Tier, TierPref } from '../quality';
import { useVolume, type VoicePref } from './sound';
import type { InnerVoicePreference } from '../voices/engine';

export interface SettingsProps {
  quality: TierPref; detected: Tier; touch: TouchPref; voice: VoicePref; gears: GearPref;
  funVoices?: boolean; innerVoice?: InnerVoicePreference;
  onQuality(p: TierPref): void; onTouch(p: TouchPref): void; onVoice(p: VoicePref): void; onGears(p: GearPref): void;
  onFunVoices?(enabled: boolean): void; onInnerVoice?(voice: InnerVoicePreference): void;
}

export function SimSettings({ settings }: { settings: SettingsProps }) {
  const { t } = useLanguage();
  const names = useKeyNames();
  const v = useVolume();
  const onOff: ['on' | 'off', string][] = [['on', t('sim.settings.on')], ['off', t('sim.settings.off')]];
  return (
    <Tabs defaultValue="sound" className="space-y-3">
      <TabsList>
        <TabsTrigger value="sound">{t('sim.settings.sound')}</TabsTrigger>
        <TabsTrigger value="controls">{t('sim.settings.controls')}</TabsTrigger>
        <TabsTrigger value="other">{t('sim.settings.other')}</TabsTrigger>
      </TabsList>
      <TabsContent value="sound" className="space-y-3">
        <Volume label={t('sim.settings.master')} value={v.master} onChange={(x) => v.setVolume({ master: x })} />
        <Volume label={t('sim.settings.effects')} value={v.effects} onChange={(x) => v.setVolume({ effects: x })} />
        <Volume label={t('sim.settings.ambience')} value={v.ambience} onChange={(x) => v.setVolume({ ambience: x })} />
        <Volume label={t('sim.settings.voiceVolume')} value={v.voice} onChange={(x) => v.setVolume({ voice: x })} />
        <Choice label={t('sim.settings.voice')} value={settings.voice} options={onOff} onChange={settings.onVoice} />
        {settings.onFunVoices && (
          <div className="space-y-2 border-t border-border/60 pt-3">
            <Choice
              label={t('sim.settings.funVoices')}
              value={settings.funVoices === false ? 'off' : 'on'}
              options={onOff}
              onChange={(v) => settings.onFunVoices?.(v === 'on')}
            />
            <p className="text-xs text-muted-foreground">{t('sim.settings.funVoicesNote')}</p>
            {settings.onInnerVoice && settings.funVoices !== false && (
              <Choice
                label={t('sim.settings.innerVoice')}
                value={settings.innerVoice ?? 'male'}
                options={[['male', t('sim.settings.innerMale')], ['female', t('sim.settings.innerFemale')]]}
                onChange={settings.onInnerVoice}
              />
            )}
          </div>
        )}
      </TabsContent>
      <TabsContent value="controls" className="space-y-3">
        <Choice
          label={t('sim.settings.gears')}
          value={settings.gears}
          options={[['off', t('sim.settings.gearsAuto', names)], ['on', t('sim.settings.gearsReal', names)]]}
          onChange={settings.onGears}
        />
        <Keys />
      </TabsContent>
      <TabsContent value="other" className="space-y-3">
        <Choice
          label={t('sim.settings.quality')}
          value={settings.quality}
          options={[
            ['auto', t('sim.settings.auto', { what: t(settings.detected === 'low' ? 'sim.settings.low' : 'sim.settings.medium') })],
            ['low', t('sim.settings.low')],
            ['medium', t('sim.settings.medium')],
          ]}
          onChange={settings.onQuality}
        />
        <Choice
          label={t('sim.settings.touch')}
          value={settings.touch}
          options={[['auto', t('sim.settings.touchAuto')], ['on', t('sim.settings.on')], ['off', t('sim.settings.off')]]}
          onChange={settings.onTouch}
        />
      </TabsContent>
    </Tabs>
  );
}

/** While driving: the settings, over the paused drive.
 *  3-part non-overflowing flex layout (pinned header, internally scrolling body, sticky Resume/Close footer)
 *  on a calm high-contrast surface so controls never overflow the border or lose Close/Resume (F05). */
export function SettingsDialog({ settings }: { settings: SettingsProps }) {
  const { t } = useLanguage();
  const open = useSettingsPanel((s) => s.open);
  const close = () => useSettingsPanel.getState().hide();
  const resume = () => {
    useSettingsPanel.getState().hide();
    useDriver.getState().set({ paused: false });
  };
  return (
    <Dialog open={open} onOpenChange={(o) => (o ? useSettingsPanel.getState().show() : close())}>
      {/* above the simulator's own layer (z-70); overlay sits at z-80 and dialog at z-90 */}
      <DialogContent
        surface="sim"
        hideClose
        overlayClassName="z-[80]"
        className="z-[90] flex max-h-[min(90dvh,720px)] w-[calc(100%-1.5rem)] max-w-lg flex-col overflow-hidden p-0"
        aria-describedby={undefined}
      >
        <header className="shrink-0 flex items-center justify-between gap-3 border-b border-border/80 px-4 py-3 sm:px-6 sm:py-4">
          <DialogTitle className="font-heading text-lg font-extrabold text-card-foreground">
            {t('sim.settings.title')}
          </DialogTitle>
          <DialogClose
            aria-label={t('common.close')}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-foreground/30 bg-card text-foreground shadow-xs transition-colors hover:border-foreground/50 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-white/30 dark:bg-white/[0.08] dark:text-white dark:hover:border-white/45 dark:hover:bg-white/[0.16]"
          >
            <X size={18} weight="bold" aria-hidden />
          </DialogClose>
        </header>

        <div data-sim-settings-body className="scroll-stable min-h-0 flex-1 overflow-y-auto px-4 py-3.5 sm:px-6 sm:py-4">
          <SimSettings settings={settings} />
        </div>

        <footer className="shrink-0 flex flex-wrap items-center justify-end gap-2.5 border-t border-border/80 bg-card/98 px-4 py-3 sm:px-6 sm:py-3.5">
          <Button
            type="button"
            variant="outline"
            className="border-foreground/30 bg-card text-foreground shadow-xs hover:border-foreground/50 hover:bg-muted dark:border-white/30 dark:bg-white/[0.08] dark:text-white dark:hover:border-white/45 dark:hover:bg-white/[0.16]"
            onClick={close}
          >
            {t('common.close')}
          </Button>
          <Button type="button" variant="brand" onClick={resume}>
            {t('sim.hud.resume')}
          </Button>
        </footer>
      </DialogContent>
    </Dialog>
  );
}

function Volume({ label, value, onChange }: { label: string; value: number; onChange(v: number): void }) {
  const id = useId();
  const pct = Math.round(value * 100);
  return (
    <div className="grid grid-cols-[minmax(7rem,1fr)_2fr_3rem] items-center gap-3">
      <label htmlFor={id} className="type-label text-sm">{label}</label>
      <input id={id} type="range" min={0} max={100} step={5} value={pct} onChange={(e) => onChange(Number(e.target.value) / 100)} className="min-h-11 w-full cursor-pointer accent-brand-ink dark:accent-brand" />
      <span className="type-label text-right text-sm tabular-nums">{pct}%</span>
    </div>
  );
}

/**
 * Each action and its key: press the key's button, then the new key (Esc keeps the old one). The new key is taken as
 * it comes up, so the press never reaches the button again, the drive or the dialog.
 */
function Keys() {
  const { t, language } = useLanguage();
  const ms = language === 'ms';
  const keys = useKeys((s) => s.keys);
  const [taking, setTaking] = useState<Action | null>(null);
  useEffect(() => {
    if (!taking) return;
    const hold = (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); };
    const take = (e: KeyboardEvent) => {
      hold(e);
      if (e.code === 'Escape') setTaking(null);
      else if (bindable(e.code)) {
        useKeys.getState().bind(taking, e.code);
        setTaking(null);
      }
    };
    window.addEventListener('keydown', hold, true);
    window.addEventListener('keyup', take, true);
    return () => {
      window.removeEventListener('keydown', hold, true);
      window.removeEventListener('keyup', take, true);
    };
  }, [taking]);
  return (
    <div className="space-y-2.5">
      <p className="type-label-strong text-sm">{t('sim.settings.keys')}</p>
      <div className="space-y-1.5">
        {ACTIONS.map((a) => {
          const name = t(`sim.key.${a}` as TranslationKey);
          return (
            <div key={a} className="flex items-center justify-between gap-3">
              <span className="type-label text-sm">{name}</span>
              <button
                type="button"
                aria-label={`${name}: ${keyLabel(keys[a])}`}
                aria-pressed={taking === a}
                onClick={() => setTaking(a)}
                className={cn(
                  'tap-sm inline-flex min-h-11 min-w-[4.5rem] items-center justify-center rounded-lg border px-3 py-2 font-mono text-sm font-bold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  taking === a
                    ? 'border-brand-ink bg-brand/20 text-foreground ring-2 ring-brand-ink/40 dark:border-brand dark:bg-brand/25 dark:text-white dark:ring-brand/40'
                    : 'border-foreground/35 border-b-[3px] border-b-foreground/45 bg-[#F4F3EE] text-[#10100E] shadow-xs hover:border-foreground/55 hover:bg-[#EAE8E0] active:translate-y-[1px] active:border-b dark:border-white/30 dark:border-b-[3px] dark:border-b-black/80 dark:bg-[#2C2B28] dark:text-[#F6F6F3] dark:shadow-[inset_0_1px_0_rgb(255_255_255/0.16)] dark:hover:border-white/45 dark:hover:bg-[#363531]',
                )}
              >
                {taking === a ? t('sim.settings.pressKey') : keyLabel(keys[a])}
              </button>
            </div>
          );
        })}
      </div>
      {/* Short bullet steps instead of a paragraph (F13) */}
      <ol className="list-decimal space-y-1 pl-4 text-xs text-muted-foreground">
        <li>{ms ? 'Ketik butang kekunci, kemudian tekan kekunci baharu (Esc batal).' : 'Tap a key button, then press the new key (Esc cancels).'}</li>
        <li>{ms ? 'Kekunci anak panah sentiasa mengawal pecutan dan stereng.' : 'Arrow keys always drive and steer.'}</li>
        <li>{ms ? 'Esc sentiasa menjeda simulator.' : 'Esc always pauses the simulator.'}</li>
      </ol>
      <Button
        variant="outline"
        className="border-foreground/30 bg-card text-foreground shadow-xs hover:border-foreground/50 hover:bg-muted dark:border-white/30 dark:bg-white/[0.08] dark:text-white dark:hover:border-white/45 dark:hover:bg-white/[0.16]"
        onClick={() => { setTaking(null); useKeys.getState().reset(); }}
      >
        {t('sim.settings.resetKeys')}
      </Button>
    </div>
  );
}

function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange(v: T): void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap items-center gap-2">
      <span className="type-label text-sm">{label}</span>
      {options.map(([v, text]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={cn('tile tap-sm min-h-11 px-3 py-2 text-sm font-medium', value === v ? 'tile-selected' : 'tile-open')}>
          {text}
        </button>
      ))}
    </div>
  );
}
