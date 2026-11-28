/**
 * Legacy Browser Fallback Module (ES5 Compatible)
 * Loaded only when an older browser (missing native <dialog>.showModal,
 * Web Animations getAnimations, CSS :has(), or ES Modules) is detected.
 */
(function () {
	if (window.__HOME_LEGACY_LOADED__) return;
	window.__HOME_LEGACY_LOADED__ = true;

	var root = document.documentElement;
	root.className += (root.className ? ' ' : '') + 'engine-legacy';

	var wrapper = document.getElementById('wrapper');
	var dialog = document.getElementById('about-modal');
	var card = dialog ? dialog.querySelector('.glass-card') : null;
	var openBtn = document.getElementById('btn-about');
	var closeBtn = document.getElementById('modal-close-btn');

	/* 1. Legacy Tooltip Escape & Focus Support */
	var navItems = document.querySelectorAll('.nav-item');
	for (var i = 0; i < navItems.length; i++) {
		(function (item) {
			var reset = function () {
				item.removeAttribute('data-tip-dismissed');
			};
			item.addEventListener('mouseleave', reset, false);
			item.addEventListener('focusout', reset, false);
		})(navItems[i]);
	}

	document.addEventListener(
		'keydown',
		function (e) {
			var isEsc = e.key === 'Escape' || e.key === 'Esc' || e.keyCode === 27;
			if (!isEsc) return;

			if (dialog && dialog.hasAttribute('open')) {
				if (!hasNativeModal) {
					e.preventDefault();
					closeDialog();
				}
				return;
			}

			for (var j = 0; j < navItems.length; j++) {
				navItems[j].setAttribute('data-tip-dismissed', '');
			}
		},
		false
	);

	if (!dialog || !card) return;

	var hasNativeModal = typeof dialog.showModal === 'function';
	var isClosing = false;
	var lastFocused = null;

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
		if (hasNativeModal || !dialog.hasAttribute('open')) return;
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

	function openDialog(e) {
		if (e) e.preventDefault();
		if (dialog.hasAttribute('open')) return;
		isClosing = false;
		lastFocused = document.activeElement;

		if (hasNativeModal) {
			dialog.showModal();
		} else {
			dialog.setAttribute('open', '');
			dialog.setAttribute('role', 'dialog');
			dialog.setAttribute('aria-modal', 'true');
			if (wrapper) {
				wrapper.setAttribute('aria-hidden', 'true');
				try {
					wrapper.inert = true;
				} catch (err) {}
			}
			if (closeBtn) closeBtn.focus();
		}

		void card.offsetWidth;
		dialog.setAttribute('data-visible', '');
	}

	function finishClose() {
		if (hasNativeModal) {
			try {
				dialog.close();
				dialog.returnValue = '';
			} catch (err) {
				dialog.removeAttribute('open');
			}
		} else {
			dialog.removeAttribute('open');
			if (wrapper) {
				wrapper.removeAttribute('aria-hidden');
				try {
					wrapper.inert = false;
				} catch (err) {}
			}
			if (lastFocused && typeof lastFocused.focus === 'function') {
				lastFocused.focus();
			} else if (openBtn) {
				openBtn.focus();
			}
		}
		isClosing = false;
	}

	function closeDialog(e) {
		if (e) e.preventDefault();
		if (!dialog.hasAttribute('open') || isClosing) return;
		isClosing = true;
		dialog.removeAttribute('data-visible');
		setTimeout(finishClose, 280);
	}

	if (openBtn) openBtn.addEventListener('click', openDialog, false);
	if (closeBtn) closeBtn.addEventListener('click', closeDialog, false);
	document.addEventListener('keydown', trapFocus, false);

	dialog.addEventListener(
		'cancel',
		function (e) {
			if (e.cancelable) {
				e.preventDefault();
				closeDialog();
			} else {
				dialog.removeAttribute('data-visible');
			}
		},
		false
	);

	dialog.addEventListener(
		'click',
		function (e) {
			var rect = card.getBoundingClientRect();
			var outside =
				e.clientX < rect.left ||
				e.clientX > rect.right ||
				e.clientY < rect.top ||
				e.clientY > rect.bottom;
			if (outside) {
				closeDialog();
			}
		},
		false
	);
})();
