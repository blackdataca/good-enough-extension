(() => {
  const enabled = document.getElementById("enabled");
  const preset = document.getElementById("preset");
  const presetDescription = document.getElementById("preset-description");
  let saveTimer = null;

  const presetDescriptions = {
    saver: "Data Saver prioritizes lower bitrates over crispness. Ideal for podcasts, interviews, and split-screen tabs where dense detail is unnecessary.",
    balanced: "Balanced uses the actual <video> box size and HiDPI scaling, avoiding 1080p data in small windows while keeping larger views crisp.",
    "1080": "Cap 1080p sets a 1080p ceiling—not a strict floor—to prevent higher-resolution playback on laptops while allowing small embeds to stay lower.",
    "2160": "Cap 4K limits playback to 4K or below. YouTube may choose lower quality based on the video source and your connection.",
    "4320": "Cap 8K limits playback to 8K or below, where 8K formats are available. YouTube may still serve a lower resolution.",
    highest: "Highest Quality requests the highest format YouTube offers for the video, while YouTube's available formats remain the final limit."
  };

  function updatePresetDescription() {
    presetDescription.textContent = presetDescriptions[preset.value];
  }

  updatePresetDescription();

  chrome.storage.local.get("goodEnoughSettings", (result) => {
    const settings = result.goodEnoughSettings || { enabled: true, preset: "balanced" };
    enabled.checked = settings.enabled;
    preset.value = settings.preset;
    updatePresetDescription();
  });

  function saveSettings() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      chrome.storage.local.set({
        goodEnoughSettings: {
          enabled: enabled.checked,
          preset: preset.value
        }
      });
    }, 80);
  }

  enabled.addEventListener("change", saveSettings);
  preset.addEventListener("change", () => {
    updatePresetDescription();
    saveSettings();
  });
})();
