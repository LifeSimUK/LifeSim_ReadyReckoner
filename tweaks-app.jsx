// tweaks-app.jsx — the Ready Reckoner Tweaks panel.
// Renders ONLY the floating panel (the app itself is the vanilla page);
// every change is pushed to the page through window.RR.applyTweaks().

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "accent": "#0d82c4",
  "chrome": "#1c1e54",
  "font": "inter",
  "density": "regular",
  "radius": 16,
  "showCI": true,
  "maxComp": 4
}/*EDITMODE-END*/;

function TweaksApp() {
  const {
    useTweaks, TweaksPanel, TweakSection,
    TweakColor, TweakSelect, TweakRadio, TweakSlider, TweakToggle
  } = window;

  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);

  // Apply on mount and on every change.
  React.useEffect(() => {
    if (window.RR && window.RR.applyTweaks) window.RR.applyTweaks(t);
  }, [t]);

  return (
    <TweaksPanel title="Tweaks">
      <TweakSection label="Brand" />
      <TweakColor label="Accent" value={t.accent}
        options={["#0d82c4", "#286fbf", "#14559e", "#1f8a5b"]}
        onChange={(v) => setTweak('accent', v)} />
      <TweakColor label="Chrome" value={t.chrome}
        options={["#1c1e54", "#14233f", "#286fbf", "#0d253d"]}
        onChange={(v) => setTweak('chrome', v)} />

      <TweakSection label="Type" />
      <TweakSelect label="Typeface" value={t.font}
        options={[
          { value: 'inter',   label: 'Inter' },
          { value: 'system',  label: 'System UI' },
          { value: 'georgia', label: 'Georgia (serif)' }
        ]}
        onChange={(v) => setTweak('font', v)} />

      <TweakSection label="Layout" />
      <TweakRadio label="Density" value={t.density}
        options={['compact', 'regular', 'comfy']}
        onChange={(v) => setTweak('density', v)} />
      <TweakSlider label="Corner radius" value={t.radius} min={0} max={20} unit="px"
        onChange={(v) => setTweak('radius', v)} />

      <TweakSection label="Data" />
      <TweakToggle label="Show 95% CI" value={t.showCI}
        onChange={(v) => setTweak('showCI', v)} />
      <TweakSlider label="Max comparators" value={t.maxComp} min={2} max={6}
        onChange={(v) => setTweak('maxComp', v)} />
    </TweaksPanel>
  );
}

ReactDOM.createRoot(document.getElementById('tweaks-root')).render(<TweaksApp />);
