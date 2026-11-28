/**
 * Pure Rendering-Engine & Kernel-Version Dispatcher (ES5 Compatible)
 * Routes strictly by engine family (Blink / Gecko / WebKit) and kernel version + capability checks,
 * never by browser brand names—covering both desktop and mobile browsers uniformly:
 *   - Blink >= 120   -> chrome-experimental.js
 *   - Gecko >= 121   -> firefox-experimental.js
 *   - WebKit >= 16.4 -> safari-experimental.js
 *   - Older kernels  -> legacy-kernel.js
 */
(function () {
	var root = document.documentElement;
	var ua = navigator.userAgent || '';

	function cssSupports(query) {
		if (typeof window.CSS !== 'undefined' && typeof window.CSS.supports === 'function') {
			try {
				return window.CSS.supports(query);
			} catch (err) {
				return false;
			}
		}
		return false;
	}

	function loadModernModule(src) {
		var s = document.createElement('script');
		if (window.location.protocol !== 'file:') {
			s.type = 'module';
		} else {
			s.defer = true;
		}
		s.src = src;
		s.onerror = function () {
			loadLegacyScript('./assets/js/legacy-kernel.js');
		};
		document.head.appendChild(s);
	}

	function loadLegacyScript(src) {
		var s = document.createElement('script');
		s.src = src;
		s.defer = true;
		document.head.appendChild(s);
	}

	/* Detect exact Blink / Chromium kernel major version (UA-CH Chromium brand first, then UA token) */
	function getBlinkMajorVersion() {
		var brands =
			navigator.userAgentData && navigator.userAgentData.brands
				? navigator.userAgentData.brands
				: [];
		for (var i = 0; i < brands.length; i++) {
			var b = brands[i];
			if (b && b.brand === 'Chromium' && b.version) {
				var parsed = parseInt(b.version, 10);
				if (!isNaN(parsed) && parsed > 0) return parsed;
			}
		}
		var m = ua.match(/Chrom(?:e|ium)\/(\d+)/);
		return m ? parseInt(m[1], 10) : 0;
	}

	/* Detect exact Gecko kernel major version (rv:X.Y or Firefox/X) */
	function getGeckoMajorVersion() {
		if (!cssSupports('-moz-appearance: none') && !(/Gecko\//i.test(ua) && !/like Gecko/i.test(ua))) {
			return 0;
		}
		var rv = ua.match(/\brv:(\d+)/);
		if (rv) return parseInt(rv[1], 10);
		var ff = ua.match(/Firefox\/(\d+)/);
		return ff ? parseInt(ff[1], 10) : 0;
	}

	/* Detect exact Apple WebKit / Safari version [major, minor] on macOS & iOS/iPadOS */
	function getWebKitVersion() {
		var isIOSWebKit = cssSupports('-webkit-touch-callout: none');
		var isMacWebKit =
			!isIOSWebKit &&
			/AppleWebKit\//i.test(ua) &&
			!/Chrom(?:e|ium)|Edge?\//i.test(ua) &&
			!(cssSupports('-moz-appearance: none'));

		if (!isIOSWebKit && !isMacWebKit) return null;

		var ver = ua.match(/\bVersion\/(\d+)(?:\.(\d+))?/);
		if (ver) {
			return [parseInt(ver[1], 10), ver[2] ? parseInt(ver[2], 10) : 0];
		}
		var ios = ua.match(/\bOS (\d+)[_.](\d+)?/);
		if (ios) {
			return [parseInt(ios[1], 10), ios[2] ? parseInt(ios[2], 10) : 0];
		}
		/* Fallback via raw AppleWebKit/605.1.15 + feature baseline check */
		if (cssSupports('selector(:has(*))') && typeof HTMLDialogElement !== 'undefined') {
			return [17, 0];
		}
		return [15, 0];
	}

	/* Baseline modern runtime capability gate required by all modern engine modules */
	var hasModernBaseline =
		typeof HTMLDialogElement !== 'undefined' &&
		typeof HTMLDialogElement.prototype.showModal === 'function' &&
		typeof Element !== 'undefined' &&
		typeof Element.prototype.getAnimations === 'function' &&
		cssSupports('selector(:has(*))');

	if (!hasModernBaseline) {
		root.setAttribute('data-kernel', 'legacy');
		loadLegacyScript('./assets/js/legacy-kernel.js');
		return;
	}

	/* 1. Apple WebKit (iOS/iPadOS & macOS Safari): Modern >= 16.4, Older < 16.4 */
	var wk = getWebKitVersion();
	if (wk) {
		var isModernWebKit = wk[0] > 16 || (wk[0] === 16 && wk[1] >= 4);
		if (isModernWebKit) {
			root.setAttribute('data-kernel', 'webkit-' + wk[0]);
			loadModernModule('./assets/js/safari-experimental.js');
		} else {
			root.setAttribute('data-kernel', 'legacy-webkit-' + wk[0]);
			loadLegacyScript('./assets/js/legacy-kernel.js');
		}
		return;
	}

	/* 2. Mozilla Gecko: Modern >= 121, Older < 121 (e.g. Firefox 115 ESR and below) */
	var geckoMajor = getGeckoMajorVersion();
	if (geckoMajor > 0) {
		if (geckoMajor >= 121) {
			root.setAttribute('data-kernel', 'gecko-' + geckoMajor);
			loadModernModule('./assets/js/firefox-experimental.js');
		} else {
			root.setAttribute('data-kernel', 'legacy-gecko-' + geckoMajor);
			loadLegacyScript('./assets/js/legacy-kernel.js');
		}
		return;
	}

	/* 3. Blink / Chromium: Modern >= 120, Older < 120 (covers older PC & mobile Blink kernels) */
	var blinkMajor = getBlinkMajorVersion();
	if (blinkMajor >= 120) {
		root.setAttribute('data-kernel', 'blink-' + blinkMajor);
		loadModernModule('./assets/js/chrome-experimental.js');
		return;
	}

	root.setAttribute('data-kernel', blinkMajor > 0 ? 'legacy-blink-' + blinkMajor : 'legacy');
	loadLegacyScript('./assets/js/legacy-kernel.js');
})();
