const dialog = document.getElementById('about-modal');
const card = dialog?.querySelector('.glass-card');
const cardBody = dialog?.querySelector('.glass-card-body');
const themeMeta = document.querySelector('meta[name="theme-color"]');
const navItems = document.querySelectorAll('.nav-item');

const setBarTint = (dimmed) => themeMeta?.setAttribute('content', dimmed ? '#256580' : '#348cb2');

/* 1. Tooltips (Hover / Keyboard / Mobile Touch) */
let tipTimer = null;

const clearTouchTips = () => {
	clearTimeout(tipTimer);
	tipTimer = null;
	for (const item of navItems) item.removeAttribute('data-tip-touch');
};

for (const item of navItems) {
	const reset = () => item.removeAttribute('data-tip-dismissed');
	item.addEventListener('pointerleave', reset);
	item.addEventListener('focusout', reset);
	item.addEventListener(
		'touchstart',
		() => {
			clearTouchTips();
			reset();
			item.setAttribute('data-tip-touch', '');
			tipTimer = setTimeout(() => item.removeAttribute('data-tip-touch'), 1500);
		},
		{ passive: true },
	);
}

document.addEventListener(
	'touchstart',
	(e) => {
		if (!(e.target instanceof Element && e.target.closest('.nav-item'))) clearTouchTips();
	},
	{ passive: true },
);

document.addEventListener('keydown', (e) => {
	if (e.key !== 'Escape' || dialog?.open) return;
	clearTouchTips();
	for (const item of document.querySelectorAll('.nav-item:hover, .nav-item:focus-within')) {
		item.setAttribute('data-tip-dismissed', '');
	}
});

/* 2. About Modal Dialog */
if (dialog instanceof HTMLDialogElement && card instanceof HTMLElement) {
	let closing = false;
	let pressedOutside = false;

	const isOutside = (e) => {
		const r = card.getBoundingClientRect();
		return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
	};

	const openDialog = () => {
		if (dialog.open) return;
		clearTouchTips();
		closing = false;
		dialog.showModal();
		void card.offsetWidth;
		dialog.setAttribute('data-visible', '');
		setBarTint(true);
	};

	const closeDialog = async () => {
		if (!dialog.open || closing) return;
		closing = true;
		dialog.removeAttribute('data-visible');
		setBarTint(false);

		const anims = dialog.getAnimations({ subtree: true });
		if (anims.length) {
			await Promise.race([
				Promise.allSettled(anims.map((a) => a.finished)),
				new Promise((r) => setTimeout(r, 320)),
			]);
		}

		dialog.close();
		dialog.returnValue = '';
		closing = false;
	};

	document.getElementById('btn-about')?.addEventListener('click', openDialog);
	document.getElementById('modal-close-btn')?.addEventListener('click', closeDialog);

	dialog.addEventListener('cancel', (e) => {
		if (e.cancelable) {
			e.preventDefault();
			closeDialog();
		} else {
			dialog.removeAttribute('data-visible');
			setBarTint(false);
		}
	});

	dialog.addEventListener('close', () => {
		dialog.removeAttribute('data-visible');
		dialog.returnValue = '';
		setBarTint(false);
		closing = false;
	});

	dialog.addEventListener('pointerdown', (e) => {
		pressedOutside = e.target === dialog && isOutside(e);
	});

	dialog.addEventListener('pointerup', (e) => {
		if (pressedOutside && e.target === dialog && isOutside(e)) closeDialog();
		pressedOutside = false;
	});

	dialog.addEventListener(
		'touchmove',
		(e) => {
			if (
				cardBody instanceof HTMLElement &&
				e.target instanceof Node &&
				cardBody.contains(e.target) &&
				cardBody.scrollHeight > cardBody.clientHeight
			) {
				return;
			}
			if (e.cancelable) e.preventDefault();
		},
		{ passive: false },
	);
}
