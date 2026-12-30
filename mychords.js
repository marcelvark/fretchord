import { chordTypes, pitchClass } from './chords.js';

const chordExtensions = new Set(Object.values(chordTypes).flat().map(({ extension }) => extension));

// Keep the original key so existing saved chords remain available.
export const MYCHORDS_STORAGE_KEY = 'fretchord.favourites.v1';

// Throws rather than returning an empty list, so unread chords are never overwritten.
// A SyntaxError means the stored value is damaged.
export function loadMychords(storage) {
	const serialized = storage.getItem(MYCHORDS_STORAGE_KEY);
	if (serialized === null) return [];

	const storedIds = JSON.parse(serialized);
	if (!Array.isArray(storedIds)) throw new SyntaxError('Stored My chords must be an array.');

	const ids = normalizeMychordsIds(storedIds);
	if (ids.length !== storedIds.length) {
		console.error('Stored My chords contain invalid or duplicate chord IDs.');
	}
	return ids;
}

export function saveMychords(storage, ids) {
	storage.setItem(MYCHORDS_STORAGE_KEY, JSON.stringify(ids));
}

export function chordId(chord) {
	return `${pitchClass(chord.root)}:${chord.type}`;
}

export function parseChordId(id) {
	if (typeof id !== 'string') return null;

	const separator = id.indexOf(':');
	if (separator < 1) return null;

	const rootPitchClass = Number(id.slice(0, separator));
	const type = id.slice(separator + 1);
	if (!Number.isInteger(rootPitchClass) || rootPitchClass < 0 || rootPitchClass > 11 ||
		!chordExtensions.has(type)) {
		return null;
	}

	return { rootPitchClass, type };
}

export function normalizeMychordsIds(ids) {
	if (!Array.isArray(ids)) return [];

	const normalized = [];
	for (const id of ids) {
		const parsedId = parseChordId(id);
		if (!parsedId) continue;

		const normalizedId = `${parsedId.rootPitchClass}:${parsedId.type}`;
		if (!normalized.includes(normalizedId)) normalized.push(normalizedId);
	}
	return normalized;
}

export function addChordToMychords(ids, chord) {
	const id = chordId(chord);
	return ids.includes(id) ? ids : [...ids, id];
}

export function removeChordFromMychords(ids, id) {
	return ids.filter(mychordsId => mychordsId !== id);
}

export function moveChordInMychords(ids, draggedId, targetId, afterTarget) {
	if (draggedId === targetId) return ids;

	const sourceIndex = ids.indexOf(draggedId);
	const targetIndex = ids.indexOf(targetId);
	if (sourceIndex === -1 || targetIndex === -1) return ids;

	const reordered = [...ids];
	reordered.splice(sourceIndex, 1);
	// Without an explicit side, move into the target's original position.
	const adjustedTargetIndex = reordered.indexOf(targetId) + Number(afterTarget ?? (sourceIndex < targetIndex));
	reordered.splice(adjustedTargetIndex, 0, draggedId);
	return reordered;
}
