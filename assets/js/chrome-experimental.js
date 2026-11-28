/**
 * Google Chrome / Chromium Experimental & Leading Web APIs Module
 * Loaded dynamically only when a modern Chromium-based browser is detected.
 */
(() => {
	const root = document.documentElement;
	root.classList.add('engine-chromium');

	/* 1. Chrome Experimental: OS-level accessibility text-scale opt-in (<meta name="text-scale">) */
	if (!document.querySelector('meta[name="text-scale"]')) {
		const meta = document.createElement('meta');
		meta.name = 'text-scale';
		meta.content = 'scale';
		document.head.appendChild(meta);
	}

	/* 2. Chrome Experimental: Speculation Rules API for instant next-page navigation */
	const injectSpeculationRules = () => {
		if (
			typeof HTMLScriptElement !== 'undefined' &&
			typeof HTMLScriptElement.supports === 'function' &&
			HTMLScriptElement.supports('speculationrules') &&
			!document.querySelector('script[type="speculationrules"]')
		) {
			const specScript = document.createElement('script');
			specScript.type = 'speculationrules';
			specScript.textContent = JSON.stringify({
				tag: 'home-blog-prefetch',
				prefetch: [
					{
						source: 'list',
						urls: ['https://blog.51chifun.de/'],
						eagerness: 'moderate',
					},
				],
			});
			document.head.appendChild(specScript);
		}
	};

	if ('scheduler' in window && typeof window.scheduler?.yield === 'function') {
		window.scheduler.yield().then(injectSpeculationRules);
	} else {
		setTimeout(injectSpeculationRules, 0);
	}

	/* 3. Chrome Experimental: Interest Invokers (interestfor + popover="hint") + CSS Anchor Positioning
	      Upgrades tooltips on desktop fine-pointer Chromium where native hover interest is supported */
	const isFineHover = Boolean(window.matchMedia?.('(hover: hover) and (pointer: fine)').matches);
	const supportsNativeInterest =
		isFineHover &&
		typeof HTMLButtonElement !== 'undefined' &&
		'interestForElement' in HTMLButtonElement.prototype &&
		window.CSS?.supports?.('position-area: block-start');

	let hideTouchTips = () => {};

	if (supportsNativeInterest) {
		const probe = document.createElement('div');
		probe.popover = 'hint';
		if (probe.popover === 'hint') {
			root.classList.add('chrome-native-interest');
			const items = document.querySelectorAll('.nav-item');
			items.forEach((item, idx) => {
				const trigger = item.querySelector('.nav-action');
				const tip = item.querySelector('.nav-tooltip');
				if (!trigger || !tip) return;
				const tipId = tip.id || `tip-auto-${idx}`;
				tip.id = tipId;
				tip.setAttribute('popover', 'hint');
				trigger.setAttribute('interestfor', tipId);
			});
		}
	} else {
		const navItems = document.querySelectorAll('.nav-item');
		let touchTipTimer = null;

		hideTouchTips = () => {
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
	}

	/* 4. Chrome Experimental: Declarative Invoker Commands (commandfor/command),
	      Native <dialog closedby="any"> Light-Dismiss & Top-Layer Discrete overlay Transitions */
	const dialog = document.getElementById('about-modal');
	const card = dialog?.querySelector('.glass-card');
	const openBtn = document.getElementById('btn-about');
	const closeBtn = document.getElementById('modal-close-btn');

	if (!(dialog instanceof HTMLDialogElement) || !(card instanceof HTMLElement)) return;

	const probeDiscrete = () => {
		if (!window.CSS?.supports?.('overlay', 'auto') || !window.CSS?.supports?.('transition-behavior', 'allow-discrete')) {
			return false;
		}
		const el = document.createElement('div');
		el.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
		document.body.appendChild(el);
		getComputedStyle(el).display;
		el.style.display = 'none';
		const ok = getComputedStyle(el).display === 'block';
		el.remove();
		return ok;
	};

	const supportsDiscreteOverlay = probeDiscrete();
	const supportsInvokers = 'commandForElement' in HTMLButtonElement.prototype;
	const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;

	if (supportsDiscreteOverlay) {
		root.classList.add('chrome-discrete-overlay');
	}

	if (supportsClosedBy) {
		dialog.setAttribute('closedby', 'any');
	}

	if (supportsInvokers && openBtn && closeBtn) {
		openBtn.setAttribute('commandfor', 'about-modal');
		openBtn.setAttribute('command', 'show-modal');
		closeBtn.setAttribute('commandfor', 'about-modal');
		closeBtn.setAttribute('command', 'close');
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

	const openDialog = () => {
		if (dialog.open) return;
		isClosing = false;
		dialog.showModal();
		if (!supportsDiscreteOverlay) {
			void card.offsetWidth;
			dialog.setAttribute('data-visible', '');
		}
	};

	const closeDialog = async () => {
		if (!dialog.open || isClosing) return;
		if (supportsDiscreteOverlay) {
			dialog.close();
			dialog.returnValue = '';
			return;
		}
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

	openBtn?.addEventListener('click', () => {
		hideTouchTips();
	});

	if (!supportsInvokers) {
		openBtn?.addEventListener('click', openDialog);
		closeBtn?.addEventListener('click', closeDialog);
	} else if (!supportsDiscreteOverlay) {
		openBtn?.addEventListener('click', () => {
			requestAnimationFrame(() => {
				if (dialog.open) dialog.setAttribute('data-visible', '');
			});
		});
		closeBtn?.addEventListener('click', (event) => {
			event.preventDefault();
			closeDialog();
		});
	}

	dialog.addEventListener('cancel', (event) => {
		if (!supportsDiscreteOverlay && event.cancelable) {
			event.preventDefault();
			closeDialog();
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
