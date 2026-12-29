const STORAGE_KEY = 'fretchord.help-dialogs.v1';

const toolbarDialogs = {
	explore: 'explorerDialog',
	mychords: 'myChordsDialog',
	keys: 'keyScaleDialog',
	scales: 'keyScaleDialog',
	'comparison-keys': 'comparisonDialog',
	'comparison-scales': 'comparisonDialog',
	chordfinder: 'finderDialog',
	tunings: 'tuningDialog'
};

export function helpDialogForToolbar(toolbar) {
	return Object.prototype.hasOwnProperty.call(toolbarDialogs, toolbar) ? toolbarDialogs[toolbar] : undefined;
}

export function loadDismissedHelpDialogs(storage) {
	const saved = storage.getItem(STORAGE_KEY);
	if (saved === null) return new Set();
	const dismissed = JSON.parse(saved);
	if (!Array.isArray(dismissed) || !dismissed.every(id => typeof id === 'string')) {
		throw new TypeError('Stored help dialog dismissals must be an array of strings.');
	}
	return new Set(dismissed);
}

export function saveDismissedHelpDialogs(storage, dismissed) {
	storage.setItem(STORAGE_KEY, JSON.stringify([...dismissed]));
}

export function dismissAllHelpDialogs(storage) {
	saveDismissedHelpDialogs(storage, new Set(Object.values(toolbarDialogs)));
}

export function resetDismissedHelpDialogs(storage) {
	storage.removeItem(STORAGE_KEY);
}
