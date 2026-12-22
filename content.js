(() => {
  const TARGET_MAX_FPS = 30;
  const QUALITY_BY_HEIGHT = [
    { maxCssHeight: 360, code: "medium" },
    { maxCssHeight: 540, code: "large" },
    { maxCssHeight: 900, code: "hd720" },
    { maxCssHeight: Infinity, code: "hd1080" }
  ];

  let settings = { enabled: true, preset: "balanced" };
  let lastQuality = null;
  let resizeTimer = null;
  let activeVideo = null;
  let frameCallbackId = null;
  let lastPresentedTime = 0;

  function getPlayer() {
    return document.getElementById("movie_player");
  }

  function qualityLabel(code) {
    const labels = {
      small: "144p",
      medium: "360p",
      large: "480p",
      hd720: "720p",
      hd1080: "1080p",
      hd1440: "1440p",
      hd2160: "4K",
      hd4320: "8K",
      highres: "2160p+",
      auto: "auto"
    };
    return labels[code] || code || "unknown";
  }

  function getPresetCode(viewportHeight) {
    if (settings.preset === "saver") return "medium";
    if (settings.preset === "1080") return "hd1080";
    if (settings.preset === "2160") return "hd2160";
    if (settings.preset === "4320") return "hd4320";
    if (settings.preset === "highest") return "highres";
    return QUALITY_BY_HEIGHT.find((tier) => viewportHeight <= tier.maxCssHeight)?.code || "hd720";
  }

  function choosePresetQuality(available, targetCode) {
    const rank = {
      small: 144,
      medium: 360,
      large: 480,
      hd720: 720,
      hd1080: 1080,
      hd1440: 1440,
      hd2160: 2160,
      hd4320: 4320,
      highres: 4321
    };

    if (settings.preset === "highest") {
      if (available.includes("highres")) return "highres";
      return [...available].sort((a, b) => (rank[b] || 0) - (rank[a] || 0))[0] || "hd1080";
    }

    if (settings.preset === "saver") {
      return [...available]
        .filter((code) => (rank[code] || 0) <= 360)
        .sort((a, b) => (rank[b] || 0) - (rank[a] || 0))[0] || "medium";
    }

    if (settings.preset === "2160") {
      return [...available]
        .filter((code) => (rank[code] || 0) <= 2160)
        .sort((a, b) => (rank[b] || 0) - (rank[a] || 0))[0] || "hd1080";
    }

    if (settings.preset === "4320") {
      return [...available]
        .filter((code) => (rank[code] || 0) <= 4320)
        .sort((a, b) => (rank[b] || 0) - (rank[a] || 0))[0] || "hd1080";
    }

    if (settings.preset === "1080") {
      return [...available]
        .filter((code) => (rank[code] || 0) <= 1080)
        .sort((a, b) => (rank[b] || 0) - (rank[a] || 0))[0] || "large";
    }

    const targetRank = rank[targetCode] || 0;
    return available.includes(targetCode)
      ? targetCode
      : ([...available]
          .filter((code) => (rank[code] || 0) <= targetRank)
          .sort((a, b) => (rank[b] || 0) - (rank[a] || 0))[0] || targetCode);
  }

  function reportStatus(target, apiCall) {
    const player = getPlayer();
    let playerQuality = "API blocked - best-effort only";

    if (player && typeof player.getPlaybackQuality === "function") {
      try {
        const reported = player.getPlaybackQuality();
        playerQuality = reported ? qualityLabel(reported) : "unknown";
      } catch (_error) {
        playerQuality = "API blocked - best-effort only";
      }
    }

    let available = [];
    if (player && typeof player.getAvailableQualityLevels === "function") {
      try {
        available = player.getAvailableQualityLevels() || [];
      } catch (_error) {
        playerQuality = "API blocked - best-effort only";
      }
    }

    window.dispatchEvent(new CustomEvent("GOOD_ENOUGH_STATUS", {
      detail: {
        target: target ? `Requested: ${qualityLabel(target)}` : "Disabled",
        player: available.length
          ? `${playerQuality} / available: ${available.map(qualityLabel).join(", ")}`
          : playerQuality,
        apiCall: apiCall,
        updatedAt: Date.now()
      }
    }));
  }

  function applyResolutionForViewport() {
    if (!settings.enabled) return;

    const player = getPlayer();
    const video = document.querySelector("video.html5-main-video");
    if (!player || !video) {
      reportStatus(null, "Player unavailable");
      return;
    }

    const rect = video.getBoundingClientRect();
    if (rect.height < 120) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const effectiveHeight = rect.height * dpr;
    const targetCode = getPresetCode(effectiveHeight);

    if (targetCode === lastQuality) {
      reportStatus(targetCode, "No new call - target unchanged");
      return;
    }

    let available = [];
    if (typeof player.getAvailableQualityLevels === "function") {
      try {
        available = player.getAvailableQualityLevels() || [];
      } catch (_error) {
        available = [];
      }
    }

    const chosen = choosePresetQuality(available.length ? available : [targetCode], targetCode);
    const calls = [];

    if (typeof player.setPlaybackQualityRange === "function") {
      try {
        player.setPlaybackQualityRange(chosen, chosen);
        calls.push(`range(${qualityLabel(chosen)})`);
      } catch (_error) {
        calls.push("range blocked");
      }
    }

    if (typeof player.setPlaybackQuality === "function") {
      try {
        player.setPlaybackQuality(chosen);
        calls.push(`quality(${qualityLabel(chosen)})`);
      } catch (_error) {
        calls.push("quality blocked");
      }
    }

    lastQuality = chosen;
    setTimeout(() => {
      reportStatus(chosen, calls.join(" + ") || "API unavailable");
    }, 900);
  }

  function scheduleQualityCheck() {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(applyResolutionForViewport, 400);
  }

  function stopFrameMonitor() {
    clearTimeout(resizeTimer);
    if (frameCallbackId && activeVideo?.cancelVideoFrameCallback) {
      activeVideo.cancelVideoFrameCallback(frameCallbackId);
    }
    frameCallbackId = null;
    activeVideo = null;
  }

  function attachFrameMonitor() {
    if (!settings.enabled) return;

    const video = document.querySelector("video.html5-main-video");
    if (!video || video === activeVideo) return;
    activeVideo = video;
    lastPresentedTime = 0;

    if (typeof video.requestVideoFrameCallback !== "function" || TARGET_MAX_FPS <= 0) return;

    const minIntervalMs = 1000 / TARGET_MAX_FPS;
    const onFrame = (_now, metadata) => {
      if (!settings.enabled || video !== activeVideo) return;
      const mediaTimeMs = (metadata?.mediaTime || 0) * 1000;
      if (lastPresentedTime && mediaTimeMs - lastPresentedTime < minIntervalMs * 0.75) {
        // YouTube still controls actual decoding and bandwidth.
      }
      lastPresentedTime = mediaTimeMs;
      frameCallbackId = video.requestVideoFrameCallback(onFrame);
    };

    frameCallbackId = video.requestVideoFrameCallback(onFrame);
  }

  window.addEventListener("GOOD_ENOUGH_SETTINGS", (event) => {
    settings = event.detail || { enabled: true, preset: "balanced" };
    lastQuality = null;

    if (settings.enabled) {
      scheduleQualityCheck();
      attachFrameMonitor();
    } else {
      stopFrameMonitor();
      reportStatus(null, "Quality overrides paused");
    }
  });

  window.addEventListener("resize", scheduleQualityCheck);
  document.addEventListener("fullscreenchange", () => {
    lastQuality = null;
    scheduleQualityCheck();
  });
  window.addEventListener("yt-navigate-finish", () => {
    lastQuality = null;
    activeVideo = null;
    scheduleQualityCheck();
    attachFrameMonitor();
  });

  const observer = new MutationObserver(() => {
    scheduleQualityCheck();
    attachFrameMonitor();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });

  scheduleQualityCheck();
  attachFrameMonitor();
})();
