/**
 * Mozilla Firefox / Gecko Experimental & Leading Web APIs Module
 * Loaded dynamically when Firefox (or non-Chromium modern evergreen engine) is detected.
 */
(() => {
	const root = document.documentElement;
	const isGecko = Boolean(window.CSS?.supports?.('-moz-appearance: none'));
	root.classList.add(isGecko ? 'engine-gecko' : 'engine-modern');

	/* 1. Firefox Experimental / Gecko Idle Link Prefetching:
	      Prefetches blog link on hover/focus using Gecko's native <link rel="prefetch"> */
	const blogLink = document.querySelector('a[href^="https://blog.51chifun.de"]');
	let prefetched = false;
	const triggerGeckoPrefetch = () => {
		if (prefetched || !blogLink) return;
		prefetched = true;
		const run = () => {
			const link = document.createElement('link');
			link.rel = 'prefetch';
			link.href = blogLink.href;
			document.head.appendChild(link);
		};
		if ('requestIdleCallback' in window) {
			window.requestIdleCallback(run, { timeout: 1000 });
		} else {
			setTimeout(run, 100);
		}
	};
	blogLink?.addEventListener('pointerenter', triggerGeckoPrefetch, { once: true, passive: true });
	blogLink?.addEventListener('focus', triggerGeckoPrefetch, { once: true, passive: true });

	/* 2. WCAG 1.4.13 Compliant Hover, Keyboard & Android Touch Tooltips */
	const navItems = document.querySelectorAll('.nav-item');
	let touchTipTimer = null;

	const hideTouchTips = () => {
		if (touchTipTimer) {
			clearTimeout(touchTipTimer);
			touchTipTimer = null;
		}
		for (const item of navItems) {
			item.removeAttribute('data-tip-touch');
			item.setAttribute('data-tip-dismissed', '');
		}
	};

	for (const item of navItems) {
		const resetDismiss = () => item.removeAttribute('data-tip-dismissed');
		item.addEventListener('pointerleave', resetDismiss);
		item.addEventListener('focusout', resetDismiss);
		item.addEventListener(
			'touchstart',
			() => {
				if (touchTipTimer) clearTimeout(touchTipTimer);
				for (const other of navItems) {
					if (other !== item) {
						other.removeAttribute('data-tip-touch');
						other.setAttribute('data-tip-dismissed', '');
					}
				}
				item.removeAttribute('data-tip-dismissed');
				item.setAttribute('data-tip-touch', '');
				touchTipTimer = setTimeout(() => {
					item.removeAttribute('data-tip-touch');
				}, 1600);
			},
			{ passive: true },
		);
	}

	document.addEventListener(
		'touchstart',
		(event) => {
			const target = event.target instanceof Element ? event.target : null;
			if (!target || !target.closest('.nav-item')) {
				hideTouchTips();
			}
		},
		{ passive: true },
	);

	document.addEventListener('keydown', (event) => {
		const dialog = document.getElementById('about-modal');
		if (event.key !== 'Escape' || dialog?.hasAttribute('open')) return;
		for (const item of document.querySelectorAll('.nav-item:hover, .nav-item:focus-within')) {
			item.setAttribute('data-tip-dismissed', '');
		}
	});

	/* 3. Firefox Leading HTML APIs (<dialog closedby="any"> in Firefox 141+,
	      Invoker Commands commandfor/command in Firefox 144+) + Gecko WAAPI Exit Bridge
	      (bridges Firefox Bug 1882408 where allow-discrete does not hold display on exit) */
	const dialog = document.getElementById('about-modal');
	const card = dialog?.querySelector('.glass-card');
	const openBtn = document.getElementById('btn-about');
	const closeBtn = document.getElementById('modal-close-btn');

	if (!(dialog instanceof HTMLDialogElement) || !(card instanceof HTMLElement)) return;

	const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;
	const supportsInvokers = 'commandForElement' in HTMLButtonElement.prototype;

	if (supportsClosedBy) {
		dialog.setAttribute('closedby', 'any');
	}

	if (supportsInvokers && openBtn) {
		openBtn.setAttribute('commandfor', 'about-modal');
		openBtn.setAttribute('command', 'show-modal');
	}

	let isClosing = false;
	let pressedOutside = false;

	const isOutsideCard = (event) => {
		const rect = card.getBoundingClientRect();
		return (
			event.clientX < rect.left ||
			event.clientX > rect.right ||
			event.clientY < rect.top ||
			event.clientY > rect.bottom
		);
	};

	const syncVisibleOnOpen = () => {
		hideTouchTips();
		void card.offsetWidth;
		dialog.setAttribute('data-visible', '');
	};

	const openDialog = () => {
		if (dialog.open) return;
		isClosing = false;
		dialog.showModal();
		syncVisibleOnOpen();
	};

	const closeDialog = async () => {
		if (!dialog.open || isClosing) return;
		isClosing = true;
		dialog.removeAttribute('data-visible');

		const animations = dialog.getAnimations({ subtree: true });
		if (animations.length > 0) {
			await Promise.race([
				Promise.allSettled(animations.map((anim) => anim.finished)),
				new Promise((resolve) => setTimeout(resolve, 350)),
			]);
		}

		dialog.close();
		dialog.returnValue = '';
		isClosing = false;
	};

	if (supportsInvokers) {
		/* Native Invoker Command opens modal; sync data-visible right after command fires */
		dialog.addEventListener('command', (event) => {
			if (event.command === 'show-modal') {
				requestAnimationFrame(syncVisibleOnOpen);
			}
		});
		/* Fallback in case command event interface differs */
		openBtn?.addEventListener('click', () => {
			requestAnimationFrame(() => {
				if (dialog.open && !dialog.hasAttribute('data-visible') && !isClosing) {
					syncVisibleOnOpen();
				}
			});
		});
	} else {
		openBtn?.addEventListener('click', openDialog);
	}

	closeBtn?.addEventListener('click', (event) => {
		event.preventDefault();
		closeDialog();
	});

	/* Intercepts both Esc and Firefox 141+ native closedby="any" backdrop close requests */
	dialog.addEventListener('cancel', (event) => {
		if (event.cancelable) {
			event.preventDefault();
			closeDialog();
		} else {
			dialog.removeAttribute('data-visible');
		}
	});

	dialog.addEventListener('close', () => {
		dialog.removeAttribute('data-visible');
		dialog.returnValue = '';
		isClosing = false;
	});

	if (!supportsClosedBy) {
		dialog.addEventListener('pointerdown', (event) => {
			pressedOutside = event.target === dialog && isOutsideCard(event);
		});

		dialog.addEventListener('pointerup', (event) => {
			if (pressedOutside && event.target === dialog && isOutsideCard(event)) {
				closeDialog();
			}
			pressedOutside = false;
		});
	}
})();
