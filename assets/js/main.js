const dialog = document.getElementById('about-modal');
const card = dialog?.querySelector('.glass-card');
const cardBody = dialog?.querySelector('.glass-card-body');
const openBtn = document.getElementById('btn-about');
const closeBtn = document.getElementById('modal-close-btn');
const navItems = document.querySelectorAll('.nav-item');

/* Enable instant :active feedback on mobile touch screens */
document.addEventListener('touchstart', () => {}, { passive: true });

/* 1. Hover, Keyboard & Mobile Touch Tooltips */
let touchTipTimer = null;

const hideTouchTips = () => {
	if (touchTipTimer) {
		clearTimeout(touchTipTimer);
		touchTipTimer = null;
	}
	for (const item of navItems) {
		item.removeAttribute('data-tip-touch');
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
				if (other !== item) other.removeAttribute('data-tip-touch');
			}
			item.removeAttribute('data-tip-dismissed');
			item.setAttribute('data-tip-touch', '');
			touchTipTimer = setTimeout(() => {
				item.removeAttribute('data-tip-touch');
			}, 1500);
		},
		{ passive: true },
	);
}

document.addEventListener(
	'touchstart',
	(event) => {
		if (!(event.target instanceof Element) || !event.target.closest('.nav-item')) {
			hideTouchTips();
		}
	},
	{ passive: true },
);

document.addEventListener('keydown', (event) => {
	if (event.key !== 'Escape' || dialog?.open) return;
	hideTouchTips();
	for (const item of document.querySelectorAll('.nav-item:hover, .nav-item:focus-within')) {
		item.setAttribute('data-tip-dismissed', '');
	}
});

/* 2. Native <dialog> Modal with Web Animations API Transitions */
if (dialog instanceof HTMLDialogElement && card instanceof HTMLElement) {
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
		hideTouchTips();
		isClosing = false;
		dialog.showModal();
		void card.offsetWidth;
		dialog.setAttribute('data-visible', '');
	};

	const closeDialog = async () => {
		if (!dialog.open || isClosing) return;
		isClosing = true;
		dialog.removeAttribute('data-visible');

		const animations = dialog.getAnimations({ subtree: true });
		if (animations.length > 0) {
			await Promise.race([
				Promise.allSettled(animations.map((anim) => anim.finished)),
				new Promise((resolve) => setTimeout(resolve, 320)),
			]);
		}

		dialog.close();
		dialog.returnValue = '';
		isClosing = false;
	};

	openBtn?.addEventListener('click', openDialog);
	closeBtn?.addEventListener('click', closeDialog);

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

	dialog.addEventListener('pointerdown', (event) => {
		pressedOutside = event.target === dialog && isOutsideCard(event);
	});

	dialog.addEventListener('pointerup', (event) => {
		if (pressedOutside && event.target === dialog && isOutsideCard(event)) {
			closeDialog();
		}
		pressedOutside = false;
	});

	dialog.addEventListener(
		'touchmove',
		(event) => {
			if (
				cardBody instanceof HTMLElement &&
				event.target instanceof Node &&
				cardBody.contains(event.target) &&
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
}
