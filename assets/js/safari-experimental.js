/**
 * Apple Safari / WebKit (macOS, iOS, iPadOS) Experimental & Platform Module
 * Loaded dynamically when Apple Safari / WebKit is detected.
 */
(() => {
	const root = document.documentElement;
	root.classList.add('engine-webkit');

	/* 1. iOS / iPadOS Safari: Enable instant CSS :active feedback on touch taps */
	document.addEventListener('touchstart', () => {}, { passive: true });

	/* 2. Safari Unified Tab Bar / iOS Status Bar Dynamic Theme-Color Sync */
	const SKY_COLOR = '#348cb2';
	const DIMMED_SKY_COLOR = '#256580';
	let themeMeta = document.querySelector('meta[name="theme-color"]');
	if (!themeMeta) {
		themeMeta = document.createElement('meta');
		themeMeta.name = 'theme-color';
		themeMeta.content = SKY_COLOR;
		document.head.appendChild(themeMeta);
	}

	const setSafariBarTint = (dimmed) => {
		themeMeta.setAttribute('content', dimmed ? DIMMED_SKY_COLOR : SKY_COLOR);
	};

	/* 3. WCAG 1.4.13 Escape Dismissal for macOS Safari Hover / Keyboard Tooltips */
	for (const item of document.querySelectorAll('.nav-item')) {
		const resetDismiss = () => item.removeAttribute('data-tip-dismissed');
		item.addEventListener('pointerleave', resetDismiss);
		item.addEventListener('focusout', resetDismiss);
	}

	document.addEventListener('keydown', (event) => {
		const dialog = document.getElementById('about-modal');
		if (event.key !== 'Escape' || dialog?.hasAttribute('open')) return;
		for (const item of document.querySelectorAll('.nav-item:hover, .nav-item:focus-within')) {
			item.setAttribute('data-tip-dismissed', '');
		}
	});

	/* 4. Safari Modal Controller:
	      - Supports Safari 26.2+ native Invoker Commands (commandfor/command)
	      - Bridges Safari's missing CSS `overlay` property via getAnimations() on exit
	      - Prevents iOS Safari rubber-band scroll bleed on ::backdrop while keeping .glass-card-body scrollable */
	const dialog = document.getElementById('about-modal');
	const card = dialog?.querySelector('.glass-card');
	const cardBody = dialog?.querySelector('.glass-card-body');
	const openBtn = document.getElementById('btn-about');
	const closeBtn = document.getElementById('modal-close-btn');

	if (!(dialog instanceof HTMLDialogElement) || !(card instanceof HTMLElement)) return;

	const supportsInvokers =
		typeof HTMLButtonElement !== 'undefined' && 'commandForElement' in HTMLButtonElement.prototype;
	const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;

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

	const isTouchDevice = window.matchMedia?.('(pointer: coarse), (hover: none)').matches ?? false;

	const syncVisibleOnOpen = () => {
		if (!isTouchDevice) {
			void card.offsetWidth;
		}
		dialog.setAttribute('data-visible', '');
		setSafariBarTint(true);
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
		setSafariBarTint(false);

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
		dialog.addEventListener('command', (event) => {
			if (event.command === 'show-modal') {
				requestAnimationFrame(syncVisibleOnOpen);
			}
		});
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

	dialog.addEventListener('cancel', (event) => {
		if (event.cancelable) {
			event.preventDefault();
			closeDialog();
		} else {
			dialog.removeAttribute('data-visible');
			setSafariBarTint(false);
		}
	});

	dialog.addEventListener('close', () => {
		dialog.removeAttribute('data-visible');
		dialog.returnValue = '';
		setSafariBarTint(false);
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

	/* Guard against iOS Safari rubber-band scroll chaining over non-scrollable backdrop */
	dialog.addEventListener(
		'touchmove',
		(event) => {
			const target = event.target instanceof Node ? event.target : null;
			if (
				cardBody instanceof HTMLElement &&
				target &&
				cardBody.contains(target) &&
				cardBody.scrollHeight > cardBody.clientHeight
			) {
				return;
			}
			if (event.cancelable) {
				event.preventDefault();
			}
		},
		{ passive: false },
	);
})();
