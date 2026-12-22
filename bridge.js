(() => {
  const SETTINGS_KEY = "goodEnoughSettings";
  function dispatchSettings(settings) {
    window.dispatchEvent(new CustomEvent("GOOD_ENOUGH_SETTINGS", {
      detail: settings || { enabled: true, preset: "balanced" }
    }));
  }

  chrome.storage.local.get(SETTINGS_KEY, (result) => {
    dispatchSettings(result[SETTINGS_KEY]);
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName === "local" && changes[SETTINGS_KEY]) {
      dispatchSettings(changes[SETTINGS_KEY].newValue);
    }
  });

})();
