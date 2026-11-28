/**
 * Legacy Engine Kernel Fallback Module (ES5 Compatible)
 * Loaded whenever the rendering engine kernel version is below the modern baseline:
 *   - Blink / Chromium < 120 (e.g. Win7/Win10 older Chrome/Edge/CEF/PC browsers & older mobile kernels)
 *   - Gecko < 121 (e.g. Firefox 115 ESR / 102 ESR / 91 ESR / 78 ESR)
 *   - WebKit < 16.4 (e.g. macOS Catalina/Big Sur/Monterey Safari 13-15, iOS 12-15)
 *   - Pre-Baseline engines lacking native <dialog>.showModal, WAAPI getAnimations, or CSS :has()
 */
(function () {
	if (window.__HOME_LEGACY_KERNEL_ACTIVE__) return;
	window.__HOME_LEGACY_KERNEL_ACTIVE__ = true;

	var root = document.documentElement;
	if (root.classList) {
		root.classList.add('kernel-legacy');
	} else {
		root.className += (root.className ? ' ' : '') + 'kernel-legacy';
	}

	/* Enable instant :active feedback on older touch kernels */
	try {
		document.addEventListener('touchstart', function () {}, { passive: true });
	} catch (err) {
		document.addEventListener('touchstart', function () {}, false);
	}

	var wrapper = document.getElementById('wrapper');
	var dialog = document.getElementById('about-modal');
	var card = dialog ? dialog.querySelector('.glass-card') : null;
	var cardBody = dialog ? dialog.querySelector('.glass-card-body') : null;
	var openBtn = document.getElementById('btn-about');
	var closeBtn = document.getElementById('modal-close-btn');

	/* 1. Desktop, Keyboard & Non-iOS Mobile Touch Tooltip Support */
	var navItems = document.querySelectorAll('.nav-item');
	var touchTipTimer = null;

	function hideTouchTips() {
		if (touchTipTimer) {
			clearTimeout(touchTipTimer);
			touchTipTimer = null;
		}
		for (var m = 0; m < navItems.length; m++) {
			navItems[m].removeAttribute('data-tip-touch');
			navItems[m].setAttribute('data-tip-dismissed', '');
		}
	}

	for (var i = 0; i < navItems.length; i++) {
		(function (item) {
			var resetDismiss = function () {
				item.removeAttribute('data-tip-dismissed');
			};
			item.addEventListener('mouseleave', resetDismiss, false);
			item.addEventListener(
				'focusin',
				function () {
					item.setAttribute('data-tip-focus', '');
				},
				false
			);
			item.addEventListener(
				'focusout',
				function () {
					item.removeAttribute('data-tip-focus');
					resetDismiss();
				},
				false
			);
			item.addEventListener(
				'touchstart',
				function () {
					if (touchTipTimer) clearTimeout(touchTipTimer);
					for (var n = 0; n < navItems.length; n++) {
						if (navItems[n] !== item) {
							navItems[n].removeAttribute('data-tip-touch');
							navItems[n].setAttribute('data-tip-dismissed', '');
						}
					}
					item.removeAttribute('data-tip-dismissed');
					item.setAttribute('data-tip-touch', '');
					touchTipTimer = setTimeout(function () {
						item.removeAttribute('data-tip-touch');
					}, 1600);
				},
				false
			);
		})(navItems[i]);
	}

	document.addEventListener(
		'touchstart',
		function (e) {
			var t = e.target;
			var insideNav = false;
			while (t && t !== document) {
				if (t.classList && t.classList.contains('nav-item')) {
					insideNav = true;
					break;
				}
				t = t.parentNode;
			}
			if (!insideNav) hideTouchTips();
		},
		false
	);

	if (!dialog || !card) return;

	var isClosing = false;
	var pressedOutside = false;
	var lastFocused = null;
	var closeTimer = null;

	function isOutsideCard(coords) {
		var rect = card.getBoundingClientRect();
		return (
			coords.clientX < rect.left ||
			coords.clientX > rect.right ||
			coords.clientY < rect.top ||
			coords.clientY > rect.bottom
		);
	}

	function getFocusableElements(container) {
		var nodes = container.querySelectorAll(
			'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
		);
		var list = [];
		for (var k = 0; k < nodes.length; k++) {
			list.push(nodes[k]);
		}
		return list;
	}

	function trapFocus(e) {
		if (!dialog.hasAttribute('open')) return;
		if (e.key !== 'Tab' && e.keyCode !== 9) return;
		var focusables = getFocusableElements(dialog);
		if (!focusables.length) return;
		var first = focusables[0];
		var last = focusables[focusables.length - 1];
		if (e.shiftKey && document.activeElement === first) {
			e.preventDefault();
			last.focus();
		} else if (!e.shiftKey && document.activeElement === last) {
			e.preventDefault();
			first.focus();
		}
	}

	/* Uses Flexbox viewport overlay mode instead of buggy old-kernel showModal() top-layer,
	   working identically on older desktop browsers (mouse/keyboard) and older mobile kernels */
	function openDialog(e) {
		if (e) e.preventDefault();
		if (dialog.hasAttribute('open')) return;
		if (closeTimer) {
			clearTimeout(closeTimer);
			closeTimer = null;
		}
		isClosing = false;
		lastFocused = document.activeElement;

		hideTouchTips();
		if (root.classList) root.classList.add('modal-open');
		dialog.setAttribute('open', '');
		dialog.setAttribute('role', 'dialog');
		dialog.setAttribute('aria-modal', 'true');

		if (wrapper) {
			wrapper.setAttribute('aria-hidden', 'true');
			try {
				wrapper.inert = true;
			} catch (err) {}
		}

		void card.offsetWidth;
		dialog.setAttribute('data-visible', '');

		if (closeBtn && typeof closeBtn.focus === 'function') {
			try {
				closeBtn.focus({ preventScroll: true });
			} catch (err) {
				closeBtn.focus();
			}
		}
	}

	function finishClose() {
		closeTimer = null;
		dialog.removeAttribute('open');
		dialog.removeAttribute('role');
		dialog.removeAttribute('aria-modal');
		if (root.classList) root.classList.remove('modal-open');

		if (wrapper) {
			wrapper.removeAttribute('aria-hidden');
			try {
				wrapper.inert = false;
			} catch (err) {}
		}

		if (lastFocused && typeof lastFocused.focus === 'function') {
			try {
				lastFocused.focus({ preventScroll: true });
			} catch (err) {
				lastFocused.focus();
			}
		}
		isClosing = false;
	}

	function closeDialog(e) {
		if (e) e.preventDefault();
		if (!dialog.hasAttribute('open') || isClosing) return;
		isClosing = true;
		dialog.removeAttribute('data-visible');
		closeTimer = setTimeout(finishClose, 260);
	}

	if (openBtn) openBtn.addEventListener('click', openDialog, false);
	if (closeBtn) closeBtn.addEventListener('click', closeDialog, false);
	document.addEventListener('keydown', trapFocus, false);

	document.addEventListener(
		'keydown',
		function (e) {
			var isEsc = e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27;
			if (!isEsc) return;
			if (dialog.hasAttribute('open')) {
				closeDialog(e);
				return;
			}
			for (var j = 0; j < navItems.length; j++) {
				navItems[j].setAttribute('data-tip-dismissed', '');
			}
		},
		false
	);

	/* Require both press and release outside .glass-card so PC text-selection drags never close the modal */
	dialog.addEventListener(
		'mousedown',
		function (e) {
			pressedOutside = e.target === dialog && isOutsideCard(e);
		},
		false
	);

	dialog.addEventListener(
		'mouseup',
		function (e) {
			if (pressedOutside && e.target === dialog && isOutsideCard(e)) {
				closeDialog(e);
			}
			pressedOutside = false;
		},
		false
	);

	try {
		dialog.addEventListener(
			'touchstart',
			function (e) {
				var touch = e.touches && e.touches[0];
				pressedOutside = Boolean(touch && e.target === dialog && isOutsideCard(touch));
			},
			{ passive: true }
		);

		dialog.addEventListener(
			'touchmove',
			function (e) {
				var target = e.target;
				if (
					cardBody &&
					target &&
					cardBody.contains(target) &&
					cardBody.scrollHeight > cardBody.clientHeight
				) {
					return;
				}
				if (e.cancelable) {
					e.preventDefault();
				}
			},
			{ passive: false }
		);
	} catch (err) {}

	dialog.addEventListener(
		'touchend',
		function (e) {
			var touch = e.changedTouches && e.changedTouches[0];
			if (pressedOutside && touch && e.target === dialog && isOutsideCard(touch)) {
				closeDialog(e);
			}
			pressedOutside = false;
		},
		false
	);
})();
